//! Reads desktop icon positions through the shell's own `IFolderView2`.
//!
//! This is the documented route: no reading of Explorer's memory, works across DPI settings,
//! and keeps working when the list view implementation changes.

use serde::Serialize;
use windows::{
    core::Interface,
    Win32::{
        Foundation::{HWND, POINT},
        Graphics::Gdi::ClientToScreen,
        System::{
            Com::{CoCreateInstance, CoTaskMemFree, IServiceProvider, CLSCTX_ALL},
            Variant::VARIANT,
        },
        UI::{
            HiDpi::GetDpiForWindow,
            Shell::{
                IFolderView2, IShellBrowser, IShellItem, IShellWindows, SID_STopLevelBrowser, ShellWindows,
                CSIDL_DESKTOP, FOLDERVIEWMODE, SIGDN, SIGDN_DESKTOPABSOLUTEPARSING, SIGDN_NORMALDISPLAY,
                SVGIO_ALLVIEW, SWC_DESKTOP, SWFO_NEEDDISPATCH,
            },
            WindowsAndMessaging::IsWindowVisible,
        },
    },
};

/// One icon. `x, y` is the top-left of the picture itself (not of its grid cell).
#[derive(Clone, Debug, PartialEq, Serialize)]
pub struct Icon {
    pub id: String,
    pub name: String,
    pub x: i32,
    pub y: i32,
    pub w: i32,
    pub h: i32,
}

/// All icons in physical screen pixels, plus the size of one grid cell.
#[derive(Clone, Debug, Default, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Snapshot {
    pub icons: Vec<Icon>,
    pub cell_w: i32,
    pub cell_h: i32,
}

/// Holds the COM connection to the desktop's folder view. Not `Send`: create it on the thread
/// that polls it, after `CoInitializeEx`.
pub struct Reader {
    view: Option<IFolderView2>,
    last_raw: Vec<(i32, i32)>,
    last: Snapshot,
    complained: bool,
}

impl Reader {
    pub fn new() -> Self {
        Self { view: None, last_raw: vec![], last: Snapshot::default(), complained: false }
    }

    /// Read the desktop. `None` means nothing changed since the last call.
    pub fn poll(&mut self, list_view: HWND) -> Option<Snapshot> {
        // "Show desktop icons" is off: there is nothing to build platforms for.
        if !unsafe { IsWindowVisible(list_view) }.as_bool() {
            self.last_raw.clear();
            return self.store(Snapshot::default());
        }
        match self.read(list_view) {
            Ok(Some(s)) => self.store(s),
            Ok(None) => None,
            Err(e) => {
                if self.view.is_some() || !self.complained {
                    self.complained = true;
                    crate::report!("icons: {e}");
                }
                // Explorer restarted or is busy. Reconnect on the next poll.
                self.view = None;
                self.last_raw.clear();
                None
            }
        }
    }

    fn store(&mut self, s: Snapshot) -> Option<Snapshot> {
        (s != self.last).then(|| {
            self.last = s.clone();
            s
        })
    }

    fn read(&mut self, list_view: HWND) -> windows::core::Result<Option<Snapshot>> {
        if self.view.is_none() {
            self.view = Some(connect()?);
        }
        let view = self.view.as_ref().unwrap();
        unsafe {
            let count = view.ItemCount(SVGIO_ALLVIEW)?;
            let mut raw = Vec::with_capacity(count as usize + 1);
            for i in 0..count {
                let pidl = view.Item(i)?;
                let pos = view.GetItemPosition(pidl);
                CoTaskMemFree(Some(pidl.cast()));
                let p = pos?;
                raw.push((p.x, p.y));
            }
            let mut spacing = POINT::default();
            view.GetSpacing(&mut spacing)?;
            raw.push((spacing.x, spacing.y));

            // Positions are cheap, names are not. Only ask for names when something moved.
            if raw == self.last_raw {
                return Ok(None);
            }

            let (mut mode, mut size) = (FOLDERVIEWMODE::default(), 48i32);
            view.GetViewModeAndIconSize(&mut mode, &mut size)?;
            let dpi = GetDpiForWindow(list_view).max(96) as i32;
            let px = (size * dpi / 96).min(spacing.x.max(16)); // logical -> physical

            let mut origin = POINT::default();
            let _ = ClientToScreen(list_view, &mut origin);

            let mut icons = Vec::with_capacity(count as usize);
            for (i, (x, y)) in raw.iter().take(count as usize).enumerate() {
                let item: IShellItem = view.GetItem(i as i32)?;
                let name = display_name(&item, SIGDN_NORMALDISPLAY).unwrap_or_default();
                let id = display_name(&item, SIGDN_DESKTOPABSOLUTEPARSING).unwrap_or_else(|| name.clone());
                icons.push(Icon { id, name, x: origin.x + x, y: origin.y + y, w: px, h: px });
            }
            self.last_raw = raw;
            Ok(Some(Snapshot { icons, cell_w: spacing.x, cell_h: spacing.y }))
        }
    }
}

fn connect() -> windows::core::Result<IFolderView2> {
    unsafe {
        let shell: IShellWindows = CoCreateInstance(&ShellWindows, None, CLSCTX_ALL)?;
        let mut hwnd = 0i32;
        let dispatch = shell.FindWindowSW(
            &VARIANT::from(CSIDL_DESKTOP as i32),
            &VARIANT::default(),
            SWC_DESKTOP,
            &mut hwnd,
            SWFO_NEEDDISPATCH,
        )?;
        let provider: IServiceProvider = dispatch.cast()?;
        let browser: IShellBrowser = provider.QueryService(&SID_STopLevelBrowser)?;
        browser.QueryActiveShellView()?.cast()
    }
}

fn display_name(item: &IShellItem, kind: SIGDN) -> Option<String> {
    unsafe {
        let p = item.GetDisplayName(kind).ok()?;
        let s = p.to_string().ok();
        CoTaskMemFree(Some(p.0.cast()));
        s
    }
}
