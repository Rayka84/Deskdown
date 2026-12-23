//! One background thread that observes the desktop and tells each wallpaper window what it needs.

use crate::{
    app::Shared,
    desktop,
    icons::{Icon, Reader, Snapshot},
    monitors::{self, Monitor},
    power,
};
use serde::Serialize;
use std::{
    sync::atomic::Ordering,
    thread,
    time::{Duration, Instant},
};
use tauri::{AppHandle, Emitter, Manager};
use windows::Win32::{
    Foundation::POINT,
    System::Com::{CoInitializeEx, COINIT_APARTMENTTHREADED},
    UI::{
        Input::KeyboardAndMouse::{GetAsyncKeyState, VK_LBUTTON},
        WindowsAndMessaging::GetCursorPos,
    },
};

const TICK: Duration = Duration::from_millis(33);
const ICONS_EVERY: Duration = Duration::from_millis(500);
const HEALTH_EVERY: Duration = Duration::from_millis(1000);

/// What a wallpaper window receives. Coordinates are relative to its own display.
#[derive(Clone, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct IconsPayload {
    pub width: i32,
    pub height: i32,
    pub scale: f32,
    pub cell_w: i32,
    pub cell_h: i32,
    pub icons: Vec<Icon>,
}

pub fn icons_for(m: &Monitor, s: &Snapshot) -> IconsPayload {
    IconsPayload {
        width: m.width(),
        height: m.height(),
        scale: m.dpi as f32 / 96.0,
        cell_w: s.cell_w,
        cell_h: s.cell_h,
        icons: s
            .icons
            .iter()
            .filter(|i| m.contains(i.x + i.w / 2, i.y + i.h / 2))
            .map(|i| Icon { x: i.x - m.rect.left, y: i.y - m.rect.top, ..i.clone() })
            .collect(),
    }
}

#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct RunState {
    pub paused: bool,
    pub reason: &'static str,
    /// Render slowly to save battery.
    pub slow: bool,
}

pub fn spawn(app: AppHandle) {
    thread::Builder::new()
        .name("deskdown-watch".into())
        .spawn(move || run(app))
        .expect("cannot start watcher thread");
}

fn run(app: AppHandle) {
    unsafe {
        let _ = CoInitializeEx(None, COINIT_APARTMENTTHREADED);
    }
    let shared = app.state::<Shared>();
    let mut reader = Reader::new();
    let mut layers = desktop::probe();
    let (mut next_icons, mut next_health) = (Instant::now(), Instant::now());
    let mut states: Vec<Option<RunState>> = vec![];
    let mut last_cursor = POINT { x: i32::MIN, y: 0 };
    let mut was_down = false;
    let mut generation = shared.generation();

    while !shared.quitting.load(Ordering::Relaxed) {
        thread::sleep(TICK);
        let now = Instant::now();
        let settings = shared.settings.lock().unwrap().clone();
        let displays = shared.monitors.lock().unwrap().clone();

        // New windows know nothing yet, so report every state again.
        if generation != shared.generation() {
            generation = shared.generation();
            states.clear();
            next_health = now;
        }

        if now >= next_health {
            next_health = now + HEALTH_EVERY;

            if monitors::list() != displays {
                app.run_on_main_thread({
                    let app = app.clone();
                    move || crate::app::rebuild_walls(&app)
                })
                .ok();
                continue;
            }

            let detached = shared.walls.lock().unwrap().iter().any(|h| !desktop::is_attached(h.get()));
            if detached {
                // Explorer restarted. Its new desktop may take a moment to exist.
                layers = desktop::probe();
                if layers.is_some() {
                    app.run_on_main_thread({
                        let app = app.clone();
                        move || crate::app::rebuild_walls(&app)
                    })
                    .ok();
                    continue;
                }
            }

            let locked = power::is_locked();
            let battery = power::on_battery();
            let covered = power::covered(&displays, settings.pause_fullscreen, settings.pause_maximized);
            states.resize(displays.len(), None);
            for (i, hidden) in covered.into_iter().enumerate() {
                let reason = if settings.paused {
                    "user"
                } else if locked {
                    "locked"
                } else if hidden {
                    "covered"
                } else if battery && settings.battery == "pause" {
                    "battery"
                } else {
                    ""
                };
                let state = RunState {
                    paused: !reason.is_empty(),
                    reason,
                    slow: battery && settings.battery == "slow",
                };
                if states[i].as_ref() != Some(&state) {
                    let _ = app.emit_to(shared.label(i), "run-state", &state);
                    *shared.run_state(i) = Some(state.clone());
                    states[i] = Some(state);
                }
            }
        }

        let visible = |i: usize| states.get(i).and_then(|s| s.as_ref()).is_some_and(|s| !s.paused);
        if !(0..displays.len()).any(visible) {
            continue;
        }

        if now >= next_icons {
            next_icons = now + ICONS_EVERY;
            if layers.is_none() {
                layers = desktop::probe();
            }
            if let Some(snapshot) = layers.and_then(|l| reader.poll(l.list_view)) {
                crate::report!("icons: {} on a {}x{} grid", snapshot.icons.len(), snapshot.cell_w, snapshot.cell_h);
                for (i, m) in displays.iter().enumerate() {
                    let _ = app.emit_to(shared.label(i), "icons", icons_for(m, &snapshot));
                }
                *shared.icons.lock().unwrap() = snapshot;
            }
        }

        if settings.interactive {
            let mut p = POINT::default();
            if unsafe { GetCursorPos(&mut p) }.is_err() {
                continue;
            }
            let down = unsafe { GetAsyncKeyState(VK_LBUTTON.0 as i32) } as u16 & 0x8000 != 0;
            let clicked = down && !was_down && desktop::is_desktop_at(p);
            was_down = down;
            if (p.x, p.y) == (last_cursor.x, last_cursor.y) && !clicked {
                continue;
            }
            last_cursor = p;
            for (i, m) in displays.iter().enumerate().filter(|(i, m)| visible(*i) && m.contains(p.x, p.y)) {
                let u = (p.x - m.rect.left) as f32 / m.width() as f32;
                let v = (p.y - m.rect.top) as f32 / m.height() as f32;
                let _ = app.emit_to(shared.label(i), "cursor", (u, v, clicked));
            }
        }
    }
}
