"""Arma las imágenes para compartir (web/share/og-*.jpg) y los íconos del sitio.

Uso: python3 scripts/share/build.py      (necesita Pillow, numpy y Google Chrome)
El nombre va detrás del horizonte: se recorta el cielo (azul) y el resto de la foto tapa la base de las letras.
"""
import subprocess, tempfile, shutil, urllib.parse
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
HERE, OUT = Path(__file__).parent, ROOT / 'web/share'
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
W, H = 1200, 630


def shot(url, out, w, h):
    subprocess.run([CHROME, '--headless=new', '--hide-scrollbars', '--allow-file-access-from-files', '--force-device-scale-factor=1',
                    f'--window-size={w},{h}', '--virtual-time-budget=8000', f'--screenshot={out}', url], check=True, capture_output=True)


def layers(photo, tmp, drop, sky_to):
    """Foto a 1200 de ancho, bajada `drop` px; el cielo de arriba continúa con el color de su borde."""
    im = Image.open(ROOT / photo).convert('RGB')
    im = im.resize((W, round(im.height * W / im.width)), Image.LANCZOS)
    bg = Image.new('RGB', (W, H))
    strip = im.crop((0, 0, W, 6)).filter(ImageFilter.GaussianBlur(3)).resize((W, drop + 6)).filter(ImageFilter.GaussianBlur(24))
    bg.paste(strip, (0, 0)); bg.paste(im, (0, drop))
    if drop:  # unir el borde sin que se note
        soft = bg.filter(ImageFilter.GaussianBlur(12))
        y = np.abs(np.arange(H) - drop)[:, None].repeat(W, 1)
        bg = Image.composite(soft, bg, Image.fromarray((np.clip(1 - y / 26, 0, 1) * 255).astype('uint8')))
    a = np.asarray(bg).astype(int)
    r, b = a[..., 0], a[..., 2]
    solid = ~((b - r > 26) & (b > 48))
    solid[:drop + 12] = False
    # bajo la primera masa opaca de cada columna todo es primer plano
    solid = np.maximum.accumulate(solid, axis=0); solid[sky_to:] = True
    mask = Image.fromarray((solid * 255).astype('uint8')).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(.7))
    fg = bg.convert('RGBA'); fg.putalpha(mask)
    bg.save(tmp / 'bg.png'); fg.save(tmp / 'fg.png')


def card(name, photo, drop, sky_to, **q):
    with tempfile.TemporaryDirectory() as d:
        tmp = Path(d); shutil.copy(HERE / 'og.html', tmp)
        layers(photo, tmp, drop, sky_to)
        shot(f'file://{tmp}/og.html?' + urllib.parse.urlencode(q), tmp / 'o.png', W, H)
        im = Image.open(tmp / 'o.png').convert('RGB'); assert im.size == (W, H), im.size
        im.save(OUT / f'{name}.jpg', quality=86, optimize=True, progressive=True, subsampling=0)


def icons():
    """Ícono tipográfico: la «A» en itálica del nombre de la web, no un logotipo."""
    with tempfile.TemporaryDirectory() as d:
        tmp = Path(d)
        (tmp / 'i.html').write_text('''<!doctype html><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@1,500&display=block">
<body style="margin:0;width:1024px;height:1024px;overflow:hidden;background:#0b0f16;display:grid;place-items:center"><span style="font:italic 500 880px/1 'Cormorant Garamond';color:#f2ede4;transform:translate(-14px,-40px)">A</span>''')
        shot(f'file://{tmp}/i.html', tmp / 'i.png', 1024, 1024)
        im = Image.open(tmp / 'i.png').convert('RGB')
        for n, s in {'icon-32': 32, 'apple-touch-icon': 180, 'icon-192': 192, 'icon-512': 512}.items():
            im.resize((s, s), Image.LANCZOS).save(OUT / f'{n}.png', optimize=True)


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    card('og-angel-way', 'media/c1/k4.jpg', 136, 340, t='Angel <em>Way</em>', k='Apartments', ty=32)
    card('og-recorrido-3d', 'media/c2/noche-4k.jpg', 120, 420, t='Angel <em>Way</em>', k='Recorrido 3D', ty=34)
    icons()
    for f in sorted(OUT.iterdir()): print(f.name, f.stat().st_size // 1024, 'KB')
