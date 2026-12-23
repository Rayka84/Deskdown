//! A small log next to settings.json. A windowed program has no console, so this is the only
//! way to see on a user's machine which desktop layout was found and what failed.

use std::{
    fs::File,
    io::Write,
    path::Path,
    sync::{Mutex, OnceLock},
    time::Instant,
};

static LOG: OnceLock<(Mutex<File>, Instant)> = OnceLock::new();

/// Starts a fresh file; the previous run's log is not kept.
pub fn start(path: &Path) {
    if let Some(dir) = path.parent() {
        let _ = std::fs::create_dir_all(dir);
    }
    if let Ok(f) = File::create(path) {
        let _ = LOG.set((Mutex::new(f), Instant::now()));
    }
}

pub fn line(text: std::fmt::Arguments) {
    if let Some((f, t0)) = LOG.get() {
        let _ = writeln!(f.lock().unwrap(), "{:9.2}s  {text}", t0.elapsed().as_secs_f32());
    }
}

#[macro_export]
macro_rules! report {
    ($($a:tt)*) => { $crate::report::line(format_args!($($a)*)) };
}
