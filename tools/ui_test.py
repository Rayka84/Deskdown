"""Clicks through the demo and the settings page in a real browser and saves screenshots."""
import pathlib, sys
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/deskdown-ui"); out.mkdir(parents=True, exist_ok=True)
ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]
with sync_playwright() as p:
    b = p.chromium.launch(args=ARGS); errors = []
    def page(name, w, h):
        pg = b.new_page(viewport={"width": w, "height": h}); pg.set_default_timeout(90000)
        pg.on("pageerror", lambda e: errors.append(f"{name}: {e}")); pg.on("console", lambda m: m.type == "error" and errors.append(f"{name}: {m.text}"))
        pg.goto((root / "dist" / name).as_uri()); return pg
    pg = page("index.html", 1366, 768); pg.wait_for_timeout(9000); pg.screenshot(path=out / "demo.png")
    ic = pg.locator(".icon").nth(6); box = ic.bounding_box(); pg.mouse.move(box["x"] + 30, box["y"] + 30); pg.mouse.down(); pg.mouse.move(700, 160, steps=4); pg.mouse.up()
    pg.wait_for_timeout(4000); after = ic.bounding_box(); assert abs(after["x"] - 684) < 77 and after["x"] % 76 < 1, after
    pg.locator("#strip .card").nth(11).click(); pg.get_by_role("slider", name="زمان").fill("22"); pg.get_by_role("button", name="پنهان کردن پنل").click()
    pg.wait_for_timeout(9000); assert not pg.locator("#panel").is_visible(); pg.screenshot(path=out / "demo-night.png"); pg.close()
    pg = page("index.html", 390, 800); pg.wait_for_timeout(7000); pg.screenshot(path=out / "demo-phone.png")
    assert pg.evaluate("document.documentElement.scrollWidth") <= 390; pg.close()
    pg = page("settings.html", 980, 700); pg.wait_for_timeout(6000); pg.screenshot(path=out / "settings.png")
    pg.locator(".card").nth(9).click(); pg.get_by_role("button", name="شب", exact=True).click(); pg.get_by_role("switch", name="اجرا با روشن شدن ویندوز").check()
    pg.get_by_role("button", name="نمایشگر ۲").click(); pg.locator(".card").nth(2).click(); pg.wait_for_timeout(6000)
    s = pg.evaluate("JSON.parse(localStorage.deskdown)"); assert (s["scene"], s["mode"], s["autostart"], s["perMonitor"]) == ("crystal", "night", True, {"\\\\.\\DISPLAY2": "ocean"}), s
    pg.locator("aside").evaluate("e => e.scrollTop = 9999"); pg.screenshot(path=out / "settings-2.png"); pg.close()
    pg = page("wallpaper.html", 900, 500); pg.wait_for_timeout(5000); pg.screenshot(path=out / "wallpaper.png")
    b.close()
print("errors:", errors or "none"); sys.exit(bool(errors))
