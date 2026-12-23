//! Finds Explorer's desktop windows and puts our window between the wallpaper and the icons.
//!
//! Two layouts exist, and they are not interchangeable:
//!
//! * classic (Windows 10, 11 up to 23H2): `SHELLDLL_DefView` sits in a top-level `WorkerW`, and
//!   the next top-level `WorkerW` is an empty layer behind it. We become a child of that one.
//! * raised (Windows 11 24H2+): `SHELLDLL_DefView` and `WorkerW` are both children of `Progman`,
//!   which has `WS_EX_NOREDIRECTIONBITMAP`. We become a layered child of `Progman`, z-ordered
//!   directly below the DefView.
//!
//! Never parent into `SHELLDLL_DefView` itself: that puts us above or among the icons.

use windows::{
    core::{w, BOOL, PCWSTR},
    Win32::{
        Foundation::{COLORREF, HWND, LPARAM, POINT, RECT, WPARAM},
        Graphics::Gdi::ScreenToClient,
        UI::WindowsAndMessaging::*,
    },
};

#[derive(Clone, Copy, Debug)]
pub struct Layers {
    pub progman: HWND,
    pub def_view: HWND,
    pub list_view: HWND,
    pub worker: Option<HWND>,
    pub raised: bool,
}

fn child(parent: HWND, class: PCWSTR) -> Option<HWND> {
    unsafe { FindWindowExW(Some(parent), None, class, PCWSTR::null()) }.ok().filter(|h| !h.is_invalid())
}

/// Locate the desktop windows, asking Explorer to create the wallpaper layer if needed.
pub fn probe() -> Option<Layers> {
    unsafe {
        let progman = FindWindowW(w!("Progman"), PCWSTR::null()).ok()?;
        // Undocumented, used by Explorer for its own wallpaper cross-fade. Safe to send repeatedly.
        for (wp, lp) in [(0xD, 0x1), (0, 0)] {
            let _ = SendMessageTimeoutW(progman, 0x052C, WPARAM(wp), LPARAM(lp), SMTO_NORMAL, 1000, None);
        }

        let raised_style =
            GetWindowLongPtrW(progman, GWL_EXSTYLE) as u32 & WS_EX_NOREDIRECTIONBITMAP.0 != 0;

        if let Some(def_view) = child(progman, w!("SHELLDLL_DefView")) {
            let worker = child(progman, w!("WorkerW"));
            return Some(Layers {
                progman,
                def_view,
                list_view: child(def_view, w!("SysListView32"))?,
                worker,
                raised: raised_style || worker.is_some(),
            });
        }

        // Classic layout: find the top-level window that holds the DefView.
        struct Found {
            host: HWND,
            def_view: HWND,
        }
        unsafe extern "system" fn each(hwnd: HWND, lp: LPARAM) -> BOOL {
            if let Some(v) = child(hwnd, w!("SHELLDLL_DefView")) {
                let f = unsafe { &mut *(lp.0 as *mut Found) };
                f.host = hwnd;
                f.def_view = v;
                return false.into();
            }
            true.into()
        }
        let mut f = Found { host: HWND::default(), def_view: HWND::default() };
        let _ = EnumWindows(Some(each), LPARAM(&mut f as *mut _ as isize));
        if f.def_view.is_invalid() {
            return None;
        }
        Some(Layers {
            progman,
            def_view: f.def_view,
            list_view: child(f.def_view, w!("SysListView32"))?,
            worker: FindWindowExW(None, Some(f.host), w!("WorkerW"), PCWSTR::null()).ok(),
            raised: false,
        })
    }
}

/// Make `hwnd` a click-through child of the desktop covering `rect` (physical screen pixels).
/// Returns false when Explorer offers no usable layer; the window is then kept at the bottom
/// of the z-order instead, which hides the icons' layer but never crashes.
pub fn attach(hwnd: HWND, rect: RECT) -> bool {
    unsafe {
        let ex = GetWindowLongPtrW(hwnd, GWL_EXSTYLE) as u32;
        let ex = (ex & !WS_EX_APPWINDOW.0)
            | WS_EX_NOACTIVATE.0
            | WS_EX_TOOLWINDOW.0
            | WS_EX_TRANSPARENT.0
            | WS_EX_LAYERED.0;
        SetWindowLongPtrW(hwnd, GWL_EXSTYLE, ex as isize);
        let _ = SetLayeredWindowAttributes(hwnd, COLORREF(0), 255, LWA_ALPHA);

        let layers = probe();
        crate::report!("desktop: {layers:?}");
        let parent = layers.and_then(|l| if l.raised { Some(l.progman) } else { l.worker });
        let (w, h) = (rect.right - rect.left, rect.bottom - rect.top);

        let Some(parent) = parent else {
            let _ = SetWindowPos(
                hwnd, Some(HWND_BOTTOM), rect.left, rect.top, w, h, SWP_NOACTIVATE | SWP_SHOWWINDOW,
            );
            return false;
        };

        let style = GetWindowLongPtrW(hwnd, GWL_STYLE) as u32;
        let style = (style & !(WS_POPUP.0 | WS_CAPTION.0 | WS_THICKFRAME.0 | WS_SYSMENU.0))
            | WS_CHILD.0
            | WS_CLIPSIBLINGS.0;
        SetWindowLongPtrW(hwnd, GWL_STYLE, style as isize);
        if let Err(e) = SetParent(hwnd, Some(parent)) {
            crate::report!("SetParent failed: {e}");
            return false;
        }

        let mut p = POINT { x: rect.left, y: rect.top };
        let _ = ScreenToClient(parent, &mut p);
        let after = match layers {
            Some(l) if l.raised => l.def_view,
            _ => HWND_TOP,
        };
        let _ = SetWindowPos(
            hwnd, Some(after), p.x, p.y, w, h, SWP_NOACTIVATE | SWP_FRAMECHANGED | SWP_SHOWWINDOW,
        );
        if let Some(Layers { raised: true, worker: Some(worker), .. }) = layers {
            let _ = SetWindowPos(
                worker, Some(hwnd), 0, 0, 0, 0, SWP_NOACTIVATE | SWP_NOMOVE | SWP_NOSIZE,
            );
        }
        true
    }
}

/// True while `hwnd` still lives in the desktop. Goes false when Explorer restarts.
pub fn is_attached(hwnd: HWND) -> bool {
    unsafe {
        IsWindow(Some(hwnd)).as_bool()
            && GetAncestor(hwnd, GA_PARENT) != GetDesktopWindow()
            && IsWindow(Some(GetAncestor(hwnd, GA_PARENT))).as_bool()
    }
}

/// Is the desktop itself (not some app) under this screen point?
pub fn is_desktop_at(p: POINT) -> bool {
    unsafe { class_of(GetAncestor(WindowFromPoint(p), GA_ROOT)) }.is_some_and(|c| c == "Progman" || c == "WorkerW")
}

pub fn class_of(hwnd: HWND) -> Option<String> {
    let mut buf = [0u16; 128];
    let n = unsafe { GetClassNameW(hwnd, &mut buf) };
    (n > 0).then(|| String::from_utf16_lossy(&buf[..n as usize]))
}

/// Ask Explorer to repaint the user's own wallpaper after we leave.
pub fn restore_wallpaper() {
    unsafe {
        let mut path = [0u16; 1024];
        if SystemParametersInfoW(
            SPI_GETDESKWALLPAPER, path.len() as u32, Some(path.as_mut_ptr().cast()), Default::default(),
        )
        .is_ok()
        {
            let _ = SystemParametersInfoW(
                SPI_SETDESKWALLPAPER, 0, Some(path.as_mut_ptr().cast()), SPIF_SENDCHANGE,
            );
        }
    }
}

/// Error box for problems that keep the app from starting at all.
pub fn complain(text: PCWSTR) {
    unsafe {
        MessageBoxW(None, text, w!("Deskdown"), MB_OK | MB_ICONERROR | MB_RTLREADING | MB_RIGHT);
    }
}
