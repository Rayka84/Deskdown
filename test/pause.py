"""A paused wallpaper must stop drawing, yet still show a newly chosen scene."""
import pathlib, sys
from playwright.sync_api import sync_playwright
root = pathlib.Path(__file__).resolve().parent.parent
JS = """()=>{const cbs={};window.__TAURI__={core:{invoke:async()=>({settings:{scene:'desert',perMonitor:{},mode:'day',sunrise:6.5,sunset:18,intensity:.8,fps:30,quality:.4,rotateMinutes:0,interactive:true},device:'D1',displays:['D1'],icons:null,runState:{paused:false,reason:'',slow:false}})},
webviewWindow:{getCurrentWebviewWindow:()=>({listen:async(n,f)=>{cbs[n]=f}})}};window.fire=(n,p)=>cbs[n]({payload:p});
window.draws=0;const d=WebGL2RenderingContext.prototype.drawArrays;WebGL2RenderingContext.prototype.drawArrays=function(...a){draws++;return d.apply(this,a)}}"""
with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": 640, "height": 360}); errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
    pg.add_init_script(f"({JS})()"); pg.goto((root / "dist/wallpaper.html").as_uri())
    count = lambda ms: (pg.evaluate("draws=0"), pg.wait_for_timeout(ms), pg.evaluate("draws"))[2]
    pg.wait_for_timeout(5000); assert count(1500) > 5, "not running"
    pg.evaluate("fire('run-state',{paused:true,reason:'user',slow:false})"); pg.wait_for_timeout(5000); assert count(2000) == 0, "paused but drawing"
    before = pg.screenshot()
    pg.evaluate("fire('settings',{scene:'ocean',perMonitor:{},mode:'day',sunrise:6.5,sunset:18,intensity:.8,fps:30,quality:.4,rotateMinutes:0,interactive:true})")
    assert count(9000) > 5, "scene change ignored while paused"; pg.wait_for_timeout(3000); assert count(2000) == 0, "never went back to sleep"
    assert pg.screenshot() != before
    pg.evaluate("fire('run-state',{paused:false,reason:'',slow:true})"); assert count(1500) > 3, "did not resume"
    pg.evaluate("fire('icons',{width:1280,height:720,scale:2,cellW:152,cellH:200,icons:[{id:'a',name:'a',x:28,y:8,w:96,h:96}]})"); pg.evaluate("fire('cursor',[.5,.5,true])"); pg.wait_for_timeout(1500)
    b.close()
print("pause test:", errs or "ok"); sys.exit(bool(errs))
