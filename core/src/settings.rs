//! User settings, stored as JSON in the app config directory.
#![cfg_attr(not(windows), allow(dead_code))]

use serde::{Deserialize, Serialize};
use std::{collections::BTreeMap, fs, path::Path};

/// Scene ids and their Persian names. Order = order in the tray menu.
/// Keep in sync with `scenes/index.js` (checked by `npm test`).
pub const SCENES: [(&str, &str); 12] = [
    ("lava", "سرزمین گدازه"),
    ("skycity", "شهر شناور در آسمان"),
    ("ocean", "اعماق اقیانوس"),
    ("ice", "سرزمین یخ و شفق"),
    ("desert", "صحرای باستانی"),
    ("cyberpunk", "شهر سایبرپانک بارانی"),
    ("japan", "باغ ژاپنی"),
    ("space", "خرابه‌های فضایی"),
    ("village", "دهکده جادوگران"),
    ("crystal", "معدن کریستال"),
    ("mahallat", "شهر محلات"),
    ("bookshelf", "قفسه کتاب"),
];

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Settings {
    pub scene: String,
    /// Optional scene override per display, keyed by device name (`\\.\DISPLAY1`).
    pub per_monitor: BTreeMap<String, String>,
    /// "auto" follows the clock, "day" / "night" are fixed.
    pub mode: String,
    pub sunrise: f32,
    pub sunset: f32,
    pub intensity: f32,
    pub fps: u32,
    /// Background render scale, 0.35..1.
    pub quality: f32,
    /// Minutes between automatic scene changes, 0 = off.
    pub rotate_minutes: u32,
    pub interactive: bool,
    pub autostart: bool,
    pub pause_fullscreen: bool,
    pub pause_maximized: bool,
    /// "pause" | "slow" | "ignore"
    pub battery: String,
    pub debug: bool,
    pub paused: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            scene: "lava".into(),
            per_monitor: BTreeMap::new(),
            mode: "auto".into(),
            sunrise: 6.5,
            sunset: 18.0,
            intensity: 0.8,
            fps: 30,
            quality: 0.75,
            rotate_minutes: 0,
            interactive: true,
            autostart: false,
            pause_fullscreen: true,
            pause_maximized: true,
            battery: "slow".into(),
            debug: false,
            paused: false,
        }
    }
}

impl Settings {
    /// Force every field into its valid range; settings.json can be edited by hand.
    pub fn sanitized(mut self) -> Self {
        let known = |id: &str| SCENES.iter().any(|(s, _)| *s == id);
        let num = |v: f32, lo: f32, hi: f32, or: f32| if v.is_finite() { v.clamp(lo, hi) } else { or };
        if !known(&self.scene) {
            self.scene = "lava".into();
        }
        self.per_monitor.retain(|_, s| known(s));
        if !["auto", "day", "night"].contains(&self.mode.as_str()) {
            self.mode = "auto".into();
        }
        if !["pause", "slow", "ignore"].contains(&self.battery.as_str()) {
            self.battery = "slow".into();
        }
        self.sunrise = num(self.sunrise, 3.0, 11.0, 6.5);
        self.sunset = num(self.sunset, 13.0, 23.0, 18.0);
        self.intensity = num(self.intensity, 0.0, 1.0, 0.8);
        self.quality = num(self.quality, 0.35, 1.0, 0.75);
        self.fps = self.fps.clamp(10, 144);
        self.rotate_minutes = self.rotate_minutes.min(24 * 60);
        self
    }

    pub fn load(path: &Path) -> Self {
        fs::read_to_string(path)
            .ok()
            .and_then(|t| serde_json::from_str::<Settings>(&t).ok())
            .unwrap_or_default()
            .sanitized()
    }

    /// Write to a temp file first so a crash cannot leave half a settings file.
    pub fn save(&self, path: &Path) -> std::io::Result<()> {
        if let Some(dir) = path.parent() {
            fs::create_dir_all(dir)?;
        }
        let tmp = path.with_extension("json.tmp");
        fs::write(&tmp, serde_json::to_vec_pretty(self)?)?;
        fs::rename(tmp, path)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hand_edited_file_is_repaired() {
        let s: Settings =
            serde_json::from_str(r#"{"scene":"nope","fps":9000,"intensity":-3,"battery":"x"}"#).unwrap();
        let s = s.sanitized();
        assert_eq!(s.scene, "lava");
        assert_eq!(s.fps, 144);
        assert_eq!(s.intensity, 0.0);
        assert_eq!(s.battery, "slow");
        assert_eq!(s.mode, "auto");
    }

    #[test]
    fn round_trip() {
        let p = std::env::temp_dir().join("deskdown-test/settings.json");
        let mut s = Settings { scene: "mahallat".into(), ..Default::default() };
        s.per_monitor.insert(r"\\.\DISPLAY2".into(), "bookshelf".into());
        s.save(&p).unwrap();
        let r = Settings::load(&p);
        assert_eq!(r, s);
    }
}
