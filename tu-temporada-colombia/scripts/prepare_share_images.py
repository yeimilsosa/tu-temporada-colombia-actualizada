"""Fotos para la vista previa al compartir (WhatsApp, Facebook…): assets/img/share/<código>.jpg

WhatsApp no siempre muestra imágenes .webp en la vista previa de un enlace, así que se guarda una
copia JPG (800×800) de la portada de cada producto. Volver a ejecutar al agregar o cambiar
productos:  python3 scripts/prepare_share_images.py
"""
import json, subprocess, sys
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent.parent
out = root / "assets/img/share"
out.mkdir(parents=True, exist_ok=True)
js = """import { PRODUCTS, productImages } from './js/shop/catalog.js';
console.log(JSON.stringify(PRODUCTS.map(p => [String(p.id).toLowerCase(), productImages(p)[0] || null])));"""
items = json.loads(subprocess.run(["node", "--input-type=module", "-e", js], cwd=root, capture_output=True, text=True, check=True).stdout)
keep = set()
for slug, img in items:
    if not img:
        print("sin foto:", slug, file=sys.stderr); continue
    im = Image.open(root / img)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA"); bg = Image.new("RGB", im.size, (255, 255, 255)); bg.paste(im, mask=im.split()[-1]); im = bg
    else:
        im = im.convert("RGB")
    s = 800
    im.thumbnail((s, s), Image.LANCZOS)
    canvas = Image.new("RGB", (s, s), im.getpixel((2, 2)))
    canvas.paste(im, ((s - im.width) // 2, (s - im.height) // 2))
    canvas.save(out / f"{slug}.jpg", quality=82, optimize=True, progressive=True)
    keep.add(f"{slug}.jpg")
for f in out.glob("*.jpg"):
    if f.name not in keep: f.unlink()
print(f"{len(keep)} fotos en {out.relative_to(root)}")
