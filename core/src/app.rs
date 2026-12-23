//! Wires everything together: windows, settings, commands.

use crate::{
    desktop,
    icons::Snapshot,
    monitors::{self, Monitor},
    settings::Settings,
    tray,
    watch::{self, icons_for, IconsPayload, RunState},
};
use serde::Serialize;
use std::{
    path::PathBuf,
    sync::{
        atomic::{AtomicBool, AtomicU32, Ordering},
        Mutex, MutexGuard,
    },
};
use tauri::{AppHandle, Emitter, Manager, State, WebviewUrl, WebviewWindow, WebviewWindowBuilder};
use tauri_plugin_autostart::ManagerExt;
use windows::Win32::Foundation::HWND;

/// Without the occlusion flag Chromium decides that a window below the icons is hidden and
/// stops drawing. All WebView2 windows of a process must use the same arguments.
const BROWSER_ARGS: &str = "--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection,CalculateNativeWinOcclusion \
     --disable-background-timer-throttling --disable-backgrounding-occluded-windows";

/// A window handle that may be stored in shared state. Only used for queries that are
/// thread-safe on the Win32 side (`IsWindow`, `GetAncestor`).
#[derive(Clone, Copy)]
pub struct Handle(isize);
impl Handle {
    pub fn get(self) -> HWND {
        HWND(self.0 as *mut _)
    }
}

pub struct Shared {
    pub settings: Mutex<Settings>,
    pub monitors: Mutex<Vec<Monitor>>,
    pub icons: Mutex<Snapshot>,
    pub walls: Mutex<Vec<Handle>>,
    pub run_states: Mutex<Vec<Option<RunState>>>,
    pub quitting: AtomicBool,
    /// Window labels are only freed once the event loop has processed a close, so every
    /// rebuild uses fresh ones.
    generation: AtomicU32,
    path: PathBuf,
}

impl Shared {
    /// Changes with every rebuild of the wallpaper windows.
    pub fn generation(&self) -> u32 {
        self.generation.load(Ordering::Relaxed)
    }

    pub fn label(&self, i: usize) -> String {
        format!("wall-{}-{i}", self.generation.load(Ordering::Relaxed))
    }

    pub fn run_state(&self, i: usize) -> impl std::ops::DerefMut<Target = Option<RunState>> + '_ {
        struct Slot<'a>(MutexGuard<'a, Vec<Option<RunState>>>, usize);
        impl std::ops::Deref for Slot<'_> {
            type Target = Option<RunState>;
            fn deref(&self) -> &Self::Target {
                &self.0[self.1]
            }
        }
        impl std::ops::DerefMut for Slot<'_> {
            fn deref_mut(&mut self) -> &mut Self::Target {
                &mut self.0[self.1]
            }
        }
        let mut g = self.run_states.lock().unwrap();
        if g.len() <= i {
            g.resize(i + 1, None);
        }
        Slot(g, i)
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Boot {
    settings: Settings,
    /// Device name of the display this window covers; empty for the settings window.
    device: String,
    displays: Vec<String>,
    icons: Option<IconsPayload>,
    run_state: Option<RunState>,
}

/// First call of every page. Later changes arrive as events.
#[tauri::command]
fn boot(window: WebviewWindow, shared: State<Shared>) -> Boot {
    let monitors = shared.monitors.lock().unwrap().clone();
    let index = window
        .label()
        .strip_prefix("wall-")
        .and_then(|l| l.rsplit('-').next())
        .and_then(|n| n.parse::<usize>().ok());
    let monitor = index.and_then(|i| monitors.get(i));
    Boot {
        settings: shared.settings.lock().unwrap().clone(),
        device: monitor.map(|m| m.device.clone()).unwrap_or_default(),
        displays: monitors.iter().map(|m| m.device.clone()).collect(),
        icons: monitor.map(|m| icons_for(m, &shared.icons.lock().unwrap())),
        run_state: index.and_then(|i| shared.run_state(i).clone()),
    }
}

// Async so the tray menu rebuild (which hops to the main thread) cannot dead-lock.
#[tauri::command]
async fn save_settings(app: AppHandle, settings: Settings) -> Result<(), String> {
    update(&app, |s| *s = settings);
    Ok(())
}

/// The only way settings change: sanitize, store, apply, tell everybody.
pub fn update(app: &AppHandle, change: impl FnOnce(&mut Settings)) {
    let shared = app.state::<Shared>();
    let (before, after) = {
        let mut s = shared.settings.lock().unwrap();
        let before = s.clone();
        change(&mut s);
        *s = s.clone().sanitized();
        (before, s.clone())
    };
    if before == after {
        return;
    }
    if let Err(e) = after.save(&shared.path) {
        crate::report!("settings not saved: {e}");
    }
    if before.autostart != after.autostart {
        let auto = app.autolaunch();
        let result = if after.autostart { auto.enable() } else { auto.disable() };
        if let Err(e) = result {
            crate::report!("autostart not changed: {e}");
        }
    }
    let _ = app.emit("settings", &after);
    tray::refresh(app);
}

/// One wallpaper window per display. Main thread only.
pub fn rebuild_walls(app: &AppHandle) {
    let shared = app.state::<Shared>();
    let displays = monitors::list();
    // Emptied first: the watcher must not mistake windows being replaced for lost ones.
    shared.walls.lock().unwrap().clear();
    for (label, w) in app.webview_windows() {
        if label.starts_with("wall-") {
            let _ = w.destroy();
        }
    }
    shared.generation.fetch_add(1, Ordering::Relaxed);
    *shared.monitors.lock().unwrap() = displays.clone();
    shared.run_states.lock().unwrap().clear();

    let mut walls = vec![];
    for (i, m) in displays.iter().enumerate() {
        let scale = m.dpi as f64 / 96.0;
        let built = WebviewWindowBuilder::new(app, shared.label(i), WebviewUrl::App("wallpaper.html".into()))
            .title("Deskdown Wallpaper")
            .decorations(false)
            .shadow(false)
            .resizable(false)
            .skip_taskbar(true)
            .focused(false)
            .focusable(false)
            .visible(false)
            .additional_browser_args(BROWSER_ARGS)
            .position(m.rect.left as f64 / scale, m.rect.top as f64 / scale)
            .inner_size(m.width() as f64 / scale, m.height() as f64 / scale)
            .build();
        match built.and_then(|w| w.hwnd()) {
            Ok(h) => {
                let hwnd = HWND(h.0);
                if !desktop::attach(hwnd, m.rect) {
                    crate::report!("{}: no desktop layer, staying at the bottom of the z-order", m.device);
                }
                walls.push(Handle(hwnd.0 as isize));
            }
            Err(e) => crate::report!("{}: wallpaper window failed: {e}", m.device),
        }
    }
    *shared.walls.lock().unwrap() = walls;
}

pub fn open_settings(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("settings") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
        return;
    }
    // Building a window inside a menu callback dead-locks on Windows; hand it to a thread.
    let app = app.clone();
    std::thread::spawn(move || {
        let _ = WebviewWindowBuilder::new(&app, "settings", WebviewUrl::App("settings.html".into()))
            .title("Deskdown")
            .inner_size(980.0, 700.0)
            .min_inner_size(640.0, 520.0)
            .additional_browser_args(BROWSER_ARGS)
            .center()
            .build();
    });
}

pub fn quit(app: &AppHandle) {
    app.state::<Shared>().quitting.store(true, Ordering::Relaxed);
    for (label, w) in app.webview_windows() {
        if label.starts_with("wall-") {
            let _ = w.destroy();
        }
    }
    desktop::restore_wallpaper();
    app.exit(0);
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| open_settings(app)))
        .plugin(tauri_plugin_autostart::init(tauri_plugin_autostart::MacosLauncher::LaunchAgent, None))
        .invoke_handler(tauri::generate_handler![boot, save_settings])
        .setup(|app| {
            let path = app.path().app_config_dir()?.join("settings.json");
            let first_run = !path.exists();
            crate::report::start(&path.with_file_name("deskdown.log"));
            match tauri::webview_version() {
                Ok(v) => crate::report!("Deskdown {}, WebView2 {v}", env!("CARGO_PKG_VERSION")),
                Err(e) => {
                    crate::report!("WebView2 is missing: {e}");
                    desktop::complain(windows::core::w!(
                        "Deskdown به Microsoft Edge WebView2 Runtime نیاز دارد که روی این رایانه پیدا نشد.\n\nآن را از سایت مایکروسافت نصب کنید و Deskdown را دوباره اجرا کنید."
                    ));
                    std::process::exit(1);
                }
            }
            app.manage(Shared {
                settings: Mutex::new(Settings::load(&path)),
                monitors: Mutex::default(),
                icons: Mutex::default(),
                walls: Mutex::default(),
                run_states: Mutex::default(),
                quitting: AtomicBool::new(false),
                generation: AtomicU32::new(0),
                path,
            });
            let handle = app.handle();
            rebuild_walls(handle);
            tray::create(handle)?;
            watch::spawn(handle.clone());
            if first_run {
                open_settings(handle);
            }
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("Deskdown could not start")
        .run(|_, event| {
            // Closing the settings window must not end the app; only the tray's Quit does.
            if let tauri::RunEvent::ExitRequested { api, code: None, .. } = event {
                api.prevent_exit();
            }
        });
}
