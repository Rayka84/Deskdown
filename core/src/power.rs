//! Reasons to stop rendering: locked session, covered display, battery.

use crate::{desktop::class_of, monitors::Monitor};
use windows::{
    core::BOOL,
    Win32::{
        Foundation::{HANDLE, HWND, LPARAM, RECT},
        Graphics::Dwm::{DwmGetWindowAttribute, DWMWA_CLOAKED, DWMWA_EXTENDED_FRAME_BOUNDS},
        System::{
            Power::{GetSystemPowerStatus, SYSTEM_POWER_STATUS},
            StationsAndDesktops::{
                CloseDesktop, GetUserObjectInformationW, OpenInputDesktop, DESKTOP_CONTROL_FLAGS,
                DESKTOP_READOBJECTS, UOI_NAME,
            },
        },
        UI::WindowsAndMessaging::*,
    },
};

/// The lock screen and UAC prompts switch the input desktop away from "Default".
pub fn is_locked() -> bool {
    unsafe {
        let Ok(desk) = OpenInputDesktop(DESKTOP_CONTROL_FLAGS(0), false, DESKTOP_READOBJECTS) else {
            return true;
        };
        let mut name = [0u16; 64];
        let ok = GetUserObjectInformationW(
            HANDLE(desk.0), UOI_NAME, Some(name.as_mut_ptr().cast()), size_of_val(&name) as u32, None,
        );
        let _ = CloseDesktop(desk);
        ok.is_ok() && !String::from_utf16_lossy(&name).trim_end_matches('\0').eq_ignore_ascii_case("default")
    }
}

pub fn on_battery() -> bool {
    let mut s = SYSTEM_POWER_STATUS::default();
    unsafe { GetSystemPowerStatus(&mut s) }.is_ok() && s.ACLineStatus == 0
}

#[derive(Clone, Copy, Default)]
struct Cover {
    fullscreen: bool,
    maximized: bool,
}

/// For every monitor: is a full-screen or a maximized window hiding it? Each kind can be ignored.
pub fn covered(monitors: &[Monitor], count_fullscreen: bool, count_maximized: bool) -> Vec<bool> {
    struct Ctx<'a> {
        monitors: &'a [Monitor],
        cover: Vec<Cover>,
    }

    unsafe extern "system" fn each(hwnd: HWND, lp: LPARAM) -> BOOL {
        unsafe {
            let ctx = &mut *(lp.0 as *mut Ctx);
            if !IsWindowVisible(hwnd).as_bool() || IsIconic(hwnd).as_bool() {
                return true.into();
            }
            // Click-through overlays (GPU overlays, screen dimmers) do not hide the desktop.
            let ex = GetWindowLongPtrW(hwnd, GWL_EXSTYLE) as u32;
            if ex & (WS_EX_TRANSPARENT.0 | WS_EX_NOACTIVATE.0 | WS_EX_TOOLWINDOW.0) != 0 {
                return true.into();
            }
            // Suspended UWP apps stay "visible" but cloaked.
            let mut cloaked = 0u32;
            let _ = DwmGetWindowAttribute(hwnd, DWMWA_CLOAKED, (&mut cloaked as *mut u32).cast(), 4);
            if cloaked != 0 {
                return true.into();
            }
            if matches!(class_of(hwnd).as_deref(), Some("Progman" | "WorkerW" | "Shell_TrayWnd" | "Shell_SecondaryTrayWnd")) {
                return true.into();
            }
            let mut r = RECT::default();
            let framed = DwmGetWindowAttribute(
                hwnd, DWMWA_EXTENDED_FRAME_BOUNDS, (&mut r as *mut RECT).cast(), size_of::<RECT>() as u32,
            );
            if framed.is_err() && GetWindowRect(hwnd, &mut r).is_err() {
                return true.into();
            }
            for (m, c) in ctx.monitors.iter().zip(ctx.cover.iter_mut()) {
                let spans = |a: &RECT| r.left <= a.left && r.top <= a.top && r.right >= a.right && r.bottom >= a.bottom;
                // Borderless games may be "zoomed" too; only a title bar makes it a normal window.
                let titled = GetWindowLongPtrW(hwnd, GWL_STYLE) as u32 & WS_CAPTION.0 == WS_CAPTION.0;
                let maximized = IsZoomed(hwnd).as_bool() && titled;
                c.maximized |= maximized && spans(&m.work);
                c.fullscreen |= !maximized && spans(&m.rect);
            }
            true.into()
        }
    }

    let mut ctx = Ctx { monitors, cover: vec![Cover::default(); monitors.len()] };
    unsafe {
        let _ = EnumWindows(Some(each), LPARAM(&mut ctx as *mut _ as isize));
    }
    ctx.cover.iter().map(|c| (count_fullscreen && c.fullscreen) || (count_maximized && c.maximized)).collect()
}
