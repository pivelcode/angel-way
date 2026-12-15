// C-12 · Movimiento compartido: scroll con inercia, velocidad del scroll y un único bucle de animación.
// El scroll sigue siendo el nativo del documento (los position: sticky funcionan igual);
// solo se suaviza la rueda del ratón o del trackpad. En pantallas táctiles y con movimiento reducido se usa el nativo.

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
/** C-13: factor de suavizado que da lo mismo a 60 o a 120 Hz: «rate» es lo que avanza en un cuadro de 60 Hz. */
export const damp = (rate, dt) => 1 - (1 - rate) ** (Math.min(dt, 50) / (1000 / 60));
export const ease = {
  outExpo: (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t)),
  inOutCubic: (t) => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  outCubic: (t) => 1 - (1 - t) ** 3,
};

const fine = matchMedia('(pointer: fine)').matches;
const subs = new Set();
const state = { y: scrollY, v: 0, dt: 1000 / 60, target: scrollY, current: scrollY, wheel: false, locked: false, tween: null };

/** Progreso 0–1 de un elemento alto con contenido sticky: 0 cuando su borde superior toca el techo, 1 al final. */
export function stickyProgress(el) {
  const r = el.getBoundingClientRect();
  return clamp(-r.top / Math.max(1, r.height - innerHeight));
}
/** Progreso 0–1 mientras el elemento cruza la pantalla (entra por abajo → sale por arriba). */
export function viewProgress(el) {
  const r = el.getBoundingClientRect();
  return clamp((innerHeight - r.top) / (innerHeight + r.height));
}

const maxY = () => document.documentElement.scrollHeight - innerHeight;

function onWheel(e) {
  if (state.locked) { e.preventDefault(); return; }
  if (e.ctrlKey || e.defaultPrevented) return;
  // dentro de un diálogo o de un panel con su propio scroll se deja el nativo
  if (e.target.closest?.('dialog, .panel, [data-native-scroll]')) return;
  e.preventDefault();
  const k = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1;
  state.tween = null;
  if (!state.wheel) state.target = state.current = scrollY;
  state.target = clamp(state.target + e.deltaY * k, 0, maxY());
  state.wheel = true;
}

/** Desplaza el documento con una curva suave (anclas, botones de etapa). */
export function scrollToY(y, { duration = 1.4 } = {}) {
  y = clamp(y, 0, maxY());
  if (reduced) { scrollTo(0, y); return; }
  state.wheel = false;
  state.tween = { from: scrollY, to: y, t0: performance.now(), d: duration * 1000 };
}
export function lockScroll(on) { state.locked = on; document.documentElement.classList.toggle('is-locked', on); }

/** Suscribe una función al bucle: recibe { y, v, t } (v = velocidad suavizada en px por frame). */
export function onFrame(fn) { subs.add(fn); return () => subs.delete(fn); }

let lastY = scrollY, lastT = 0;
function tick(t) {
  state.dt = lastT ? t - lastT : 1000 / 60;
  lastT = t;
  if (state.tween) {
    const { from, to, t0, d } = state.tween;
    const p = clamp((t - t0) / d);
    scrollTo(0, lerp(from, to, ease.inOutCubic(p)));
    if (p >= 1) state.tween = null;
  } else if (state.wheel) {
    // C-13: algo más ágil (antes 0.095 por cuadro, que en pantallas de 120 Hz cambiaba de ritmo)
    state.current = lerp(state.current, state.target, damp(0.13, state.dt));
    if (Math.abs(state.target - state.current) < 0.4) { state.current = state.target; state.wheel = false; }
    scrollTo(0, state.current);
  }
  const y = scrollY;
  state.v = lerp(state.v, (y - lastY) * (1000 / 60) / Math.max(1, state.dt), damp(0.18, state.dt));
  lastY = y;
  state.y = y;
  for (const fn of subs) fn(state, t);
  requestAnimationFrame(tick);
}

if (fine && !reduced) addEventListener('wheel', onWheel, { passive: false });
// teclado, barra de scroll o anclas nativas: el objetivo se alinea con la posición real
addEventListener('keydown', () => { state.wheel = false; state.tween = null; });
addEventListener('pointerdown', () => { if (!state.tween) state.wheel = false; });
requestAnimationFrame(tick);

// Anclas internas con la misma curva
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || e.defaultPrevented) return;
  const id = a.getAttribute('href').slice(1);
  const el = id && document.getElementById(id);
  if (!el) return;
  e.preventDefault();
  scrollToY(el.getBoundingClientRect().top + scrollY);
  history.replaceState(null, '', '#' + id);
});
