// Puntos sobre una imagen con object-fit: cover centrado (estilo sala de ventas).
// Cada punto se ubica en el centro de su polígono del manifiesto (coordenadas 0–1 de la imagen original)
// y se recalcula al cambiar el tamaño, así sigue al edificio en escritorio y en móvil.

export function mountPins({ box, img, spots, t, onOpen }) {
  const host = box.querySelector('.pins');
  let buttons = [];

  function build() {
    host.replaceChildren(...spots.map((spot, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pin';
      b.style.setProperty('--d', `${i * 0.12}s`);
      b.dataset.id = spot.id;
      b.innerHTML = '<i aria-hidden="true"></i><span></span>';
      b.querySelector('span').textContent = t(spot.title);
      b.setAttribute('aria-label', t(spot.title));
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        buttons.forEach((x) => x.classList.toggle('is-active', x === b));
        onOpen(spot, b);
      });
      const c = spot.points.reduce((a, [x, y]) => [a[0] + x / spot.points.length, a[1] + y / spot.points.length], [0, 0]);
      b.dataset.x = c[0];
      b.dataset.y = c[1];
      return b;
    }));
    buttons = [...host.children];
    place();
  }

  function place() {
    const W = img.naturalWidth, H = img.naturalHeight;
    if (!W) return;
    const bw = box.clientWidth, bh = box.clientHeight;
    const s = Math.max(bw / W, bh / H);
    const ox = (bw - W * s) / 2, oy = (bh - H * s) / 2;
    for (const b of buttons) {
      const x = ox + +b.dataset.x * W * s, y = oy + +b.dataset.y * H * s;
      b.style.left = `${x}px`;
      b.style.top = `${y}px`;
      b.hidden = x < 12 || x > bw - 12 || y < 12 || y > bh - 12;
      b.classList.toggle('pin--left', x > bw * 0.62);
    }
  }

  if (img.complete && img.naturalWidth) build(); else img.addEventListener('load', build, { once: true });
  new ResizeObserver(place).observe(box);
  return {
    relabel() { buttons.forEach((b) => { const s = spots.find((x) => x.id === b.dataset.id); b.querySelector('span').textContent = t(s.title); b.setAttribute('aria-label', t(s.title)); }); },
    clear() { buttons.forEach((b) => b.classList.remove('is-active')); },
    point(id) { const b = buttons.find((x) => x.dataset.id === id); return b ? [parseFloat(b.style.left), parseFloat(b.style.top)] : null; },
  };
}
