"""Gallery pictures: every scene without icons, day on one side of a diagonal and night on the other.
Run after changing a scene: python3 tools/thumbs.py [ids...]"""
import pathlib, subprocess, sys
from PIL import Image, ImageDraw
root = pathlib.Path(__file__).resolve().parent.parent; tmp = pathlib.Path("/tmp/deskdown-thumbs")
subprocess.run([sys.executable, root / "tools/shoot.py", *sys.argv[1:], "--clean", "--size", "1152x720", "--out", tmp], check=True)
W, H = 384, 240
for f in tmp.glob("*-day.png"):
    i = f.name.removesuffix("-day.png")
    day, night = (Image.open(tmp / f"{i}-{m}.png").convert("RGB").resize((W, H), Image.LANCZOS) for m in ("day", "night"))
    m = Image.new("L", (W * 4, H * 4)); ImageDraw.Draw(m).polygon([(W * 2.35, 0), (W * 4, 0), (W * 4, H * 4), (W * 1.65, H * 4)], fill=255)
    day.paste(night, mask=m.resize((W, H), Image.LANCZOS)); day.save(root / f"ui/thumbs/{i}.webp", quality=80)
