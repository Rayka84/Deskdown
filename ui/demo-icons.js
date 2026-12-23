// A stand-in for the Windows desktop so scenes can be seen and tested in any browser.
const g = (a, b, body) => `<svg viewBox="0 0 48 48"><defs><linearGradient id="${a.slice(1)}${b.slice(1)}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>${body.replaceAll("@", `url(#${a.slice(1)}${b.slice(1)})`)}</svg>`;
const folder = (mark = "") => g("#ffd667", "#eba423", `<path d="M4 11a3 3 0 0 1 3-3h11l5 5h18a3 3 0 0 1 3 3v3H4z" fill="#c9861a"/><path d="M4 17h40v20a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="@"/>${mark}`);
const doc = (a, b, letter) => g(a, b, `<path d="M11 4h19l9 9v28a3 3 0 0 1-3 3H11a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z" fill="#fff"/><path d="M30 4l9 9h-9z" fill="#c9d1dc"/><path d="M14 19h18M14 24h18M14 29h12" stroke="#b9c3d0" stroke-width="2"/><rect x="3" y="26" width="19" height="17" rx="3" fill="@"/><text x="12.5" y="39" font-size="13" font-weight="700" fill="#fff" text-anchor="middle" font-family="Segoe UI,Arial">${letter}</text>`);
export const DEMO = [
  ["این رایانه", g("#5ec1f5", "#1c74c4", `<rect x="3" y="8" width="42" height="27" rx="3" fill="#2f3b4a"/><rect x="6" y="11" width="36" height="21" rx="1" fill="@"/><path d="M19 35h10l2 6H17z" fill="#8896a6"/><rect x="13" y="40" width="22" height="3" rx="1.5" fill="#aab6c4"/>`)],
  ["سطل بازیافت", g("#e8f2f8", "#a9c2d4", `<path d="M10 13h28l-4 29a3 3 0 0 1-3 2H17a3 3 0 0 1-3-2z" fill="@"/><ellipse cx="24" cy="13" rx="14" ry="4" fill="#7d98ab"/><path d="M19 27l5-7 5 7M18 30l4 7M30 30l-4 7" stroke="#2f7fc0" stroke-width="2.6" fill="none"/>`)],
  ["پروژه‌ها", folder()],
  ["عکس‌های سفر محلات", folder(`<path d="M14 33l7-9 5 6 3-3 6 6z" fill="#fff" opacity=".85"/>`)],
  ["گزارش پایانی.docx", doc("#3f8ae0", "#1a55a5", "W")],
  ["بودجه ۱۴۰۵.xlsx", doc("#2fa869", "#146b3c", "X")],
  ["Browser", g("#48c6f0", "#1b63c9", `<circle cx="24" cy="24" r="19" fill="@"/><path d="M7 21c8-13 28-11 33 2 1 9-7 11-11 8-5-3-1-9-7-10-7-1-12 6-9 15C6 33 5 27 7 21z" fill="#d5f6ea" opacity=".85"/>`)],
  ["Code", g("#4a4f7a", "#23264a", `<rect x="5" y="5" width="38" height="38" rx="9" fill="@"/><path d="M19 16l-8 8 8 8M29 16l8 8-8 8" stroke="#7de3ff" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`)],
  ["موسیقی", g("#ff8f7a", "#d63a6b", `<rect x="5" y="5" width="38" height="38" rx="19" fill="@"/><path d="M20 32V16l13-3v16" stroke="#fff" stroke-width="3" fill="none"/><circle cx="17" cy="32" r="4" fill="#fff"/><circle cx="30" cy="29" r="4" fill="#fff"/>`)],
  ["بازی", g("#9b7bf0", "#5a35bd", `<rect x="3" y="13" width="42" height="24" rx="12" fill="@"/><path d="M12 25h8M16 21v8" stroke="#fff" stroke-width="3"/><circle cx="33" cy="22" r="2.6" fill="#ffd667"/><circle cx="37" cy="28" r="2.6" fill="#7de3ff"/>`)],
  ["یادداشت.txt", doc("#8b98a8", "#5b6877", "T")],
  ["دانلودها", folder(`<path d="M24 21v11M18 27l6 6 6-6" stroke="#fff" stroke-width="3" fill="none"/>`)],
];
/** Default layout: the first columns from the left, plus a few icons placed by hand. */
export const LAYOUT = [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [4, 2], [5, 2]];
