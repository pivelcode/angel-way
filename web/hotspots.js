// Puntos clicables sobre la portada. El SVG usa el tamaño real de la imagen como viewBox y
// "xMidYMid slice", que es la misma transformación que object-fit: cover centrado.

const NS = 'http://www.w3.org/2000/svg';

export function mountHotspots({ svg, img, spots, t, onOpen }) {
  const draw = () => {
    const W = img.naturalWidth;
    const H = img.naturalHeight;
    if (!W) return;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    svg.replaceChildren();
    for (const spot of spots) {
      const pts = spot.points.map(([x, y]) => [x * W, y * H]);
      const poly = document.createElementNS(NS, 'polygon');
      poly.setAttribute('points', pts.map((p) => p.join(',')).join(' '));
      poly.setAttribute('class', 'spot');
      poly.setAttribute('tabindex', '0');
      poly.setAttribute('role', 'button');
      poly.setAttribute('aria-label', t(spot.title));
      poly.dataset.id = spot.id;
      const open = () => {
        svg.querySelectorAll('.spot').forEach((p) => p.classList.toggle('is-active', p === poly));
        onOpen(spot);
      };
      poly.addEventListener('click', open);
      poly.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });

      const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
      const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
      const dot = document.createElementNS(NS, 'circle');
      dot.setAttribute('cx', cx);
      dot.setAttribute('cy', cy);
      dot.setAttribute('r', Math.max(W, H) * 0.006);
      dot.setAttribute('class', 'spot-dot');
      svg.append(poly, dot);
    }
  };
  if (img.complete) draw(); else img.addEventListener('load', draw, { once: true });
  return { redraw: draw };
}
