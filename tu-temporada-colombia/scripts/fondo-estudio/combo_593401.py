"""Combo Maleta + Lonchera + Cartuchera (ID 593401): fotos sobre el fondo de la tienda (#C7B8B5).

Las 8 fotos traen un fondo liso rosado claro (#F0E5EB). Se quita ese fondo por conectividad con el
borde (lo que queda encerrado dentro del producto, como el blanco de un personaje, no se toca), se
descontamina el halo rosado del borde y se compone el producto, sin recortarlo ni deformarlo, sobre
un cuadrado con el beige rosado de la tienda y una sombra de contacto suave.

Uso:  python3 scripts/fondo-estudio/combo_593401.py <carpeta con las 8 fotos .jpg> [salida]
Salida: assets/img/products/estudio/combo-escolar-593401-N.webp (grande, 900 px) y -N-sm.webp (640 px)
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

SRC_BG = np.array([0xF0, 0xE5, 0xEB], float)      # fondo liso de las fotos originales
TOP = np.array([0xC7, 0xB8, 0xB5], float)          # #C7B8B5, referencia de la tienda
BOT = np.array([0xD6, 0xC9, 0xC5], float)          # un poco más claro abajo, como el resto del catálogo
S = 900                                            # lado del cuadrado (tamaño nativo: no se amplía)
FIT = 0.90                                         # el producto ocupa como máximo el 90 % del cuadrado


def alpha_from_bg(rgb):
    """Alfa del producto. Fondo = lo que se parece al fondo liso (o a su sombra gris sin color) y
    está conectado con el borde de la foto; lo encerrado dentro del producto no se toca."""
    f = rgb.astype(float)
    d = np.sqrt(((f - SRC_BG) ** 2).sum(2))
    lum = f.mean(2)
    chroma = f.max(2) - f.min(2)
    likebg = (d < 60) | ((chroma < 45) & (lum > 140) & (lum < 240))   # fondo o sombra gris
    lab, _ = ndimage.label(likebg)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bg = np.isin(lab, edge[edge > 0])
    m = ~bg
    m = ndimage.binary_opening(m, iterations=1)
    lab2, n = ndimage.label(m)
    if n > 1:                                          # quita motas sueltas, deja el combo
        sizes = ndimage.sum(m, lab2, range(1, n + 1))
        m = np.isin(lab2, [i + 1 for i, s_ in enumerate(sizes) if s_ > 0.05 * sizes.max()])
    m = ndimage.binary_fill_holes(m)
    return m


def finish(rgb, m):
    """Color limpio en el borde (sin el halo rosado del fondo) y alfa suave."""
    f = rgb.astype(float)
    inner = ndimage.binary_erosion(m, iterations=2)
    w = inner.astype(float)
    num = np.stack([ndimage.gaussian_filter(f[..., c] * w, 3) for c in range(3)], -1)
    den = np.maximum(ndimage.gaussian_filter(w, 3), 1e-3)[..., None]
    near = num / den
    out = np.where(inner[..., None], f, near)
    a = ndimage.gaussian_filter(ndimage.binary_erosion(m, iterations=1).astype(float), 0.9)
    return out, np.clip(a * 1.15, 0, 1)


def backdrop():
    y = np.linspace(0, 1, S)[:, None]
    x = np.linspace(0, 1, S)[None, :]
    base = TOP + (BOT - TOP) * (y[..., None] ** 0.9)
    r = np.sqrt(((x - 0.5) / 0.8) ** 2 + ((y - 0.55) / 0.7) ** 2)
    base = base + np.clip(1 - r, 0, 1)[..., None] * 6.0          # centro apenas más claro
    base = base + np.random.default_rng(3).normal(0, 0.8, base.shape)  # grano fino, evita bandas
    return np.clip(base, 0, 255)


def compose(src_path):
    im = Image.open(src_path).convert("RGB")
    rgb = np.asarray(im)
    fg, a = finish(rgb, alpha_from_bg(rgb))
    ys, xs = np.where(a > 0.5)
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    pad = 6
    box = (max(box[0] - pad, 0), max(box[1] - pad, 0), min(box[2] + pad, im.width), min(box[3] + pad, im.height))
    fg_im = Image.fromarray(fg.astype(np.uint8)).crop(box)
    a_im = Image.fromarray((a * 255).astype(np.uint8)).crop(box)
    w, h = fg_im.size
    k = min(FIT * S / w, FIT * S / h)
    k = min(k, 1.10)                                   # nunca se amplía más de un 10 %
    nw, nh = round(w * k), round(h * k)
    fg_im = fg_im.resize((nw, nh), Image.LANCZOS)
    a_im = a_im.resize((nw, nh), Image.LANCZOS)
    ox, oy = (S - nw) // 2, int((S - nh) * 0.52)
    canvas = backdrop()
    # sombra de contacto: silueta desenfocada, corrida hacia abajo
    sh = Image.new("L", (S, S), 0)
    sh.paste(a_im, (ox, oy + int(nh * 0.035)))
    sh = np.asarray(sh.filter(ImageFilter.GaussianBlur(S * 0.018))).astype(float) / 255
    canvas = canvas * (1 - 0.30 * sh[..., None])
    layer = Image.new("RGB", (S, S)); layer.paste(fg_im, (ox, oy))
    m = Image.new("L", (S, S), 0); m.paste(a_im, (ox, oy))
    ml = np.asarray(m).astype(float)[..., None] / 255
    out = np.asarray(layer).astype(float) * ml + canvas * (1 - ml)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)), (box, k)


if __name__ == "__main__":
    src = sorted(Path(sys.argv[1]).glob("*.jpg"))
    dst = Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).resolve().parents[2] / "assets/img/products/estudio"
    dst.mkdir(parents=True, exist_ok=True)
    for i, p in enumerate(src, 1):
        im, info = compose(p)
        im.save(dst / f"combo-escolar-593401-{i}.webp", quality=88, method=6)
        im.resize((640, 640), Image.LANCZOS).save(dst / f"combo-escolar-593401-{i}-sm.webp", quality=86, method=6)
        print(i, p.name, "escala", round(info[1], 2))
