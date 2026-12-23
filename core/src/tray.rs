//! Tray icon: the whole app is usable from here without opening the settings window.

use crate::{
    app::{self, Shared},
    settings::SCENES,
};
use tauri::{
    menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem, Submenu},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager,
};

const ID: &str = "deskdown";

fn menu(app: &AppHandle) -> tauri::Result<Menu<tauri::Wry>> {
    let s = app.state::<Shared>().settings.lock().unwrap().clone();
    let scenes = Submenu::new(app, "محیط", true)?;
    for (id, name) in SCENES {
        scenes.append(&CheckMenuItem::with_id(app, format!("scene:{id}"), name, true, s.scene == id, None::<&str>)?)?;
    }
    let time = Submenu::new(app, "زمان", true)?;
    for (id, name) in [("auto", "همگام با ساعت"), ("day", "روز"), ("night", "شب")] {
        time.append(&CheckMenuItem::with_id(app, format!("mode:{id}"), name, true, s.mode == id, None::<&str>)?)?;
    }
    Menu::with_items(
        app,
        &[
            &scenes,
            &time,
            &CheckMenuItem::with_id(app, "pause", "توقف حرکت", true, s.paused, None::<&str>)?,
            &PredefinedMenuItem::separator(app)?,
            &MenuItem::with_id(app, "settings", "تنظیمات", true, None::<&str>)?,
            &MenuItem::with_id(app, "quit", "خروج", true, None::<&str>)?,
        ],
    )
}

pub fn create(app: &AppHandle) -> tauri::Result<()> {
    TrayIconBuilder::with_id(ID)
        .icon(app.default_window_icon().cloned().expect("bundled icon"))
        .tooltip("Deskdown")
        .menu(&menu(app)?)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, e| {
            let id = e.id().as_ref();
            if let Some(scene) = id.strip_prefix("scene:") {
                app::update(app, |s| {
                    s.scene = scene.into();
                    s.per_monitor.clear();
                });
            } else if let Some(mode) = id.strip_prefix("mode:") {
                app::update(app, |s| s.mode = mode.into());
            } else {
                match id {
                    "pause" => app::update(app, |s| s.paused = !s.paused),
                    "settings" => app::open_settings(app),
                    "quit" => app::quit(app),
                    _ => {}
                }
            }
        })
        .on_tray_icon_event(|tray, e| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = e {
                app::open_settings(tray.app_handle());
            }
        })
        .build(app)?;
    Ok(())
}

/// Rebuild the menu so its check marks match the settings.
pub fn refresh(app: &AppHandle) {
    if let (Some(tray), Ok(m)) = (app.tray_by_id(ID), menu(app)) {
        let _ = tray.set_menu(Some(m));
    }
}
