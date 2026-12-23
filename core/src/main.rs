#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod settings;

#[cfg(windows)]
mod app;
#[cfg(windows)]
mod desktop;
#[cfg(windows)]
mod icons;
#[cfg(windows)]
mod monitors;
#[cfg(windows)]
mod power;
#[cfg(windows)]
mod report;
#[cfg(windows)]
mod tray;
#[cfg(windows)]
mod watch;

#[cfg(windows)]
fn main() {
    app::run();
}

#[cfg(not(windows))]
fn main() {
    let _ = settings::Settings::default();
    eprintln!("Deskdown attaches to the Windows desktop. Build it for a Windows target.");
}
