/** Tiny element builder: el("button", {onclick, "aria-pressed": true}, child, "text") */
export function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k in e && !k.startsWith("aria")) e[k] = v;
    else if (v != null) e.setAttribute(k, v);
  }
  e.append(...kids.filter((k) => k != null));
  return e;
}
export const fa = (n) => String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d]);
export const clockText = (h) => { const m = Math.round(h * 60) % 1440; return fa(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`); };
/** Buttons of which one is active. */
export function segmented(label, options, value, onChange) {
  const box = el("div", { className: "seg", role: "group", "aria-label": label });
  const set = (v) => box.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === String(v)));
  for (const [v, text] of options) {
    const b = el("button", { type: "button", onclick: () => { set(v); onChange(v); } }, text);
    b.dataset.v = v;
    box.append(b);
  }
  set(value);
  box.set = set;
  return box;
}
export function gallery(scenes, thumbs, onPick) {
  const cards = scenes.map((s) => el("button", { type: "button", className: "card", title: s.note, "aria-pressed": false, onclick: () => onPick(s) },
    el("img", { src: thumbs[s.id], alt: "", draggable: false }), el("span", {}, s.name)));
  return { cards, select: (id) => cards.forEach((c, i) => c.setAttribute("aria-pressed", scenes[i].id === id)) };
}
