"""Render still frames of scenes: python tools/shoot.py lava crystal --size 1440x810 [--clean]
Also prints label contrast (white text on whatever lies behind the label)."""
import argparse, base64, sys, subprocess, pathlib
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
ap = argparse.ArgumentParser(); ap.add_argument("ids", nargs="*"); ap.add_argument("--size", default="1280x720")
ap.add_argument("--clean", action="store_true"); ap.add_argument("--out", default="/var/tmp/dd/shots"); ap.add_argument("--at", type=float, default=431.0)
a = ap.parse_args(); W, H = map(int, a.size.split("x"))
out = pathlib.Path(a.out); out.mkdir(parents=True, exist_ok=True)
subprocess.run(["node", "tools/lab.mjs"], cwd=root, check=True)
CONTRAST = """(px)=>{const s=iconSet,W=innerWidth,H=innerHeight,f=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};
 let worst=99,name='';for(const i of s.icons){let n=0,t=0;for(let y=i.y+54;y<i.y+82;y++)for(let x=i.x-8;x<i.x+56;x++){const o=((H-1-y)*W+x)*4;t+=.2126*f(px[o])+.7152*f(px[o+1])+.0722*f(px[o+2]);n++}
 const c=1.05/(t/n+.05);if(c<worst){worst=c;name=i.id}}return [worst,name]}"""
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": W, "height": H}); pg.set_default_timeout(180000)
    pg.goto((root / "dist/lab.html").as_uri())
    bad = 0
    for i in a.ids or pg.evaluate("allScenes"):
        for night in (0, 1):
            r = pg.evaluate("([i,n,t,c,f])=>{const px=shot(i,n,t,!c);if(errors.length)return {e:errors.splice(0)};return {c:eval(f)(px)}}", [i, night, a.at, a.clean, CONTRAST])
            if "e" in r: print(i, r["e"][0][:1500]); bad = 1; break
            ok = r["c"][0] >= 4.5 or a.clean; bad |= not ok
            if a.clean: pg.evaluate("document.querySelector('#icons').hidden=true")
            pg.evaluate("([i,n,t,c])=>{shot(i,n,t,!c)}", [i, night, a.at, a.clean])
            pg.screenshot(path=str(out / f"{i}-{'night' if night else 'day'}.png"))
            print(f"{i:10} {'night' if night else 'day  '} label contrast {r['c'][0]:.1f} ({r['c'][1]})", "" if ok else "TOO LOW")
    # A lower render scale must show the same picture, only softer.
    diff = pg.evaluate("""()=>{const id=allScenes[0];shot(id,0,431,false);const a=(QUALITY=1,shot(id,0,431,false)),b=(QUALITY=.5,shot(id,0,431,false));let t=0;for(let i=0;i<a.length;i++)t+=Math.abs(a[i]-b[i]);return t/a.length}""")
    print(f"render scale 100 % vs 50 %: mean difference {diff:.1f} of 255"); bad |= diff > 6
    b.close()
sys.exit(bad)
