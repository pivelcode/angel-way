// C-14 · Modo presentación: la misma web, manejada por paradas, para mostrarla en una pantalla grande.
// Solo se descarga con ?presentar en la dirección:
//   ?presentar                 la maneja quien presenta (flechas, control de diapositivas o botones)
//   ?presentar=auto&espera=60  pantalla de sala de ventas: tras 60 s sin uso, se recorre sola en bucle
// Teclas: → AvPág Espacio = siguiente · ← RePág = anterior · Inicio y Fin · A = automático · F = pantalla completa
import { clamp, reduced, scrollToY } from './motion.js';
import { qrSvg, siteUrl } from './qr.js';

const DWELL = 6500;   // lo que se queda en cada parada en automático, ya quieta
const HUD_MS = 3500;  // los botones y el cursor se van tras este rato sin mover nada
const NEXT = new Set(['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter']);
const PREV = new Set(['ArrowLeft', 'ArrowUp', 'PageUp']);
const ICONS = {
  prev: 'M6 15l6-6 6 6', next: 'M6 9l6 6 6-6', play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14',
  full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
};
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>`;

/** @param {{stops: () => {label: string, y: number}[], copy: (key: string) => string}} opts */
export function mountPresent({ stops, copy }) {
  const params = new URLSearchParams(location.search);
  const kiosk = params.get('presentar') === 'auto';
  const wait = Math.max(10, Number(params.get('espera')) || 60) * 1000;
  const root = document.documentElement;
  root.classList.add('is-present');
  root.classList.toggle('is-kiosk', kiosk);

  const hud = document.createElement('div');
  hud.className = 'present';
  hud.innerHTML = '<p class="present__where" aria-live="polite"><b></b><span></span></p>'
    + ['prev', 'play', 'next', 'full'].map((k) => `<button type="button" data-do="${k}"></button>`).join('');
  const veil = document.createElement('div');
  veil.className = 'present__veil';
  document.body.append(veil, hud);
  // C-18 · mientras la pantalla de sala se recorre sola, el código para llevarse la web en el celular
  const code = kiosk && qrSvg(siteUrl(), copy('qr.site'));
  const take = document.createElement('div');
  if (code) { take.className = 'present__qr'; take.append(code, document.createElement('p')); document.body.append(take); }
  const btn = (k) => hud.querySelector(`[data-do="${k}"]`);
  if (!document.fullscreenEnabled) btn('full').hidden = true;

  let goal = -1, goalUntil = 0, playing = false, timer = 0, hudTimer = 0, lastUse = performance.now(), wrapping = false;

  // parada actual: a la que se va, o la última que ya pasó si alguien movió la página a mano
  function here(list) {
    if (goal >= 0 && performance.now() < goalUntil) return Math.min(goal, list.length - 1);
    let i = 0;
    list.forEach((s, k) => { if (s.y <= scrollY + innerHeight * 0.08) i = k; });
    return i;
  }
  function go(i) {
    const list = stops();
    i = clamp(i, 0, list.length - 1);
    const y = list[i].y;
    // los tramos largos (el vuelo) van más despacio, para que se sientan como una toma
    const duration = clamp((Math.abs(y - scrollY) / innerHeight) * 2.4, 1.2, 6);
    goal = i;
    goalUntil = performance.now() + duration * 1000 + 100;
    scrollToY(y, { duration });
    render(list, i);
    return reduced ? 0 : duration * 1000;
  }
  // el código solo sale sobre las fotos a pantalla completa (obra, vuelo y contacto): en las demás taparía textos o botones
  const clear = () => ['secuencia', 'recorrido', 'contacto'].some((id) => {
    const b = document.getElementById(id)?.getBoundingClientRect();
    return b && b.top <= innerHeight * 0.6 && b.bottom >= innerHeight * 0.92;
  });
  function render(list = stops(), i = here(list)) {
    hud.querySelector('b').textContent = `${i + 1} / ${list.length}`;
    hud.querySelector('span').textContent = list[i].label;
    btn('play').innerHTML = svg(playing ? ICONS.pause : ICONS.play);
    btn('play').setAttribute('aria-pressed', String(playing));
    for (const k of ['prev', 'next', 'full']) btn(k).innerHTML = svg(ICONS[k]);
    for (const k of ['prev', 'play', 'next', 'full']) btn(k).setAttribute('aria-label', copy(`present.${k}`));
    if (code) { take.lastChild.textContent = copy('qr.site'); code.setAttribute('aria-label', copy('qr.site')); take.classList.toggle('is-on', playing && clear()); }
    btn('prev').disabled = i === 0;
    btn('next').disabled = i === list.length - 1;
  }

  // ---------- automático ----------
  function setPlaying(on) {
    if (playing === on) return;
    playing = on;
    clearTimeout(timer);
    render();
    if (on) timer = setTimeout(advance, 600);
  }
  async function advance() {
    const list = stops(), i = here(list);
    if (i < list.length - 1) {
      timer = setTimeout(advance, go(i + 1) + DWELL);
      return;
    }
    // fin: se apaga y vuelve a la portada, en vez de devolver toda la página a la vista
    wrapping = true;
    veil.classList.add('is-on');
    await new Promise((r) => setTimeout(r, 900));
    goal = -1;
    scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 300));
    veil.classList.remove('is-on');
    wrapping = false;
    render();
    if (playing) timer = setTimeout(advance, DWELL);
  }
  // cierra lo que haya dejado abierto la última persona: ficha, menú o foto ampliada
  function closeAll() {
    document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  }

  // ---------- uso ----------
  function used(e) {
    lastUse = performance.now();
    root.classList.add('is-hud');
    clearTimeout(hudTimer);
    hudTimer = setTimeout(() => { if (!hud.querySelector(':focus-visible')) root.classList.remove('is-hud'); }, HUD_MS);
    // tocar o mover la página detiene el automático; el botón de pausa ya lo hace por su cuenta
    if (e && playing && !hud.contains(e.target) && !wrapping) setPlaying(false);
  }
  let mx = 0, my = 0;
  addEventListener('pointermove', (e) => {
    if (Math.hypot(e.clientX - mx, e.clientY - my) < 6) return;   // un temblor de la mesa no cuenta
    mx = e.clientX; my = e.clientY;
    used();
    if (kiosk && playing) used(e);
  }, { passive: true });
  addEventListener('pointerdown', used, { passive: true });
  addEventListener('wheel', used, { passive: true });

  const busy = () => document.body.classList.contains('is-loading') || root.classList.contains('is-locked') || !!document.querySelector('dialog[open]');
  const act = {
    prev: () => {
      setPlaying(false);
      const list = stops(), i = here(list);
      // si alguien siguió más abajo a mano, primero vuelve al inicio de esta parada
      const past = performance.now() >= goalUntil && scrollY - list[i].y > innerHeight * 0.4;
      go(past ? i : i - 1);
    },
    next: () => { setPlaying(false); go(here(stops()) + 1); },
    play: () => setPlaying(!playing),
    full: () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()).catch(() => {}),
  };
  // va después del oyente de motion.js, que cancela el desplazamiento en curso con cualquier tecla
  addEventListener('keydown', (e) => {
    if (!e.isTrusted || e.ctrlKey || e.metaKey || e.altKey || busy() || wrapping) return;
    const onControl = e.target.closest?.('a, button, input, [tabindex="0"]');
    if ((e.key === ' ' || e.key === 'Enter') && onControl) return;   // ahí la tecla pulsa el botón
    const k = e.key.toLowerCase();
    const what = NEXT.has(e.key) ? 'next' : PREV.has(e.key) ? 'prev' : k === 'a' ? 'play' : k === 'f' ? 'full' : null;
    if (what || e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      lastUse = performance.now();
      if (e.repeat) return;
      if (what) act[what]();
      else { setPlaying(false); go(e.key === 'Home' ? 0 : Infinity); }
    } else if (playing) setPlaying(false);
  });
  hud.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !busy() && !wrapping) act[b.dataset.do](); });

  // en la pantalla de la sala nadie debe terminar en el correo, el teléfono u otra página sin cómo volver
  if (kiosk) addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]');
    if (a && !a.getAttribute('href').startsWith('#')) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  setInterval(() => {
    if (document.hidden || document.body.classList.contains('is-loading') || wrapping) return;
    render();
    if (kiosk && !playing && performance.now() - lastUse > wait) { closeAll(); setPlaying(true); }
  }, 500);

  // que la pantalla no se apague a mitad de la reunión
  const awake = () => { if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => {}); };
  awake();
  document.addEventListener('visibilitychange', awake);
  render();
  used();
}
