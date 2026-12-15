// C-12 · Recorrido dentro de la portada: un lienzo fijo dentro de su sección que avanza con el scroll.
// Cuatro tramos de frames encadenados (cada clip empieza en el último frame del anterior), así el
// scroll mueve un solo dron sin cortes del aire al lobby; la última parada es una fija que entra con
// cortina. Al empezar, una ventana se abre hasta pantalla completa (mismo gesto que la secuencia).
// Textos en media/manifest.json: tour.<id>.k/n/d y tour.pin.<id> (C-07 los revisa).
import { reduced, clamp, damp, scrollToY } from './motion.js';
import { createLens } from './lens.js';
import { FrameStore, frameTier, tierPath, around } from './frames.js';

const STILL = { s: 1, x: .5, y: .5 };
// cam: s = acercamiento, x/y = punto de la imagen al centro (0–1). pins: x/y sobre la imagen
// (en un tramo de frames, sobre su último frame, y solo se ven en la pausa). hold: parte final de la
// parada en la que el clip ya llegó a su último frame. join: continúa el tramo anterior sin cortina.
// solid: frames (desde 0) que no se mezclan entre sí. Ahí la cámara cruza el pórtico y la mezcla dejaba la viga transparente.
export const SHOTS = [
  { id: 'vuelo', w: 1.5, hold: .18, frames: { d: 'media/c3/vuelo/d/%03d.avif', n: 96 },
    from: STILL, to: STILL, mini: [100, 146], look: { tilt: [1, .95], bloom: [.22, .3] } },
  { id: 'anochecer', w: 1.5, hold: .2, join: true, frames: { d: 'media/vuelo/v1/d/%03d.avif', n: 96 },
    from: STILL, to: STILL, mini: [100, 132], look: { tilt: [.95, .85], bloom: [.3, .62] }, pins: [{ id: 'pool', x: .52, y: .44 }] },
  { id: 'patio', w: 1.5, hold: .2, join: true, frames: { d: 'media/vuelo/v2/d/%03d.avif', n: 96, solid: [59, 72] },
    from: STILL, to: STILL, mini: [100, 120], look: { tilt: [.85, .22], bloom: [.62, .66] }, pins: [{ id: 'pool', x: .5, y: .74 }, { id: 'lobby', x: .52, y: .52 }] },
  { id: 'lobby', w: 2.1, hold: .22, join: true, frames: { d: 'media/vuelo/v3/d/%03d.avif', n: 96 },
    from: STILL, to: STILL, mini: [100, 56], look: { tilt: [.22, .14], bloom: [.66, .7] }, pins: [{ id: 'lobby', x: .5, y: .52 }] },
  { id: 'llegada', w: 1.3, still: 'media/c2/noche.webp',
    from: { s: 1, x: .5, y: .5 }, to: { s: 1.3, x: .476, y: .55 }, mini: [12, 75], look: { tilt: [.3, .22], bloom: [.6, .66] },
    pins: [{ id: 'terraces', x: .475, y: .3 }, { id: 'glazing', x: .478, y: .6 }] },
];
const FADE = 0.3;   // final de una parada que entra con cortina a la siguiente (si no es join)
const OPEN = 0.5;   // alto (en pantallas) del tramo inicial: la ventana se abre y sale la portadilla
const TAIL = 0.35;  // alto final: la última parada se queda quieta antes de que suba la sección siguiente

const ease = (x) => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;

export function mountFlight({ section, root, copy, isPending, split, onStop }) {
  const q = (s) => section.querySelector(s);
  const canvas = q('.flight__canvas');
  const ctx = canvas.getContext('2d');
  // la lente procesa el lienzo 2D en otro lienzo WebGL encima; sin WebGL o con movimiento reducido, se ve el 2D
  const glc = document.createElement('canvas');
  glc.className = 'flight__gl';
  glc.setAttribute('aria-hidden', 'true');
  canvas.after(glc);
  // C-13: sin lente en pantallas táctiles: es lo que más le cuesta a un teléfono
  const lens = reduced || document.documentElement.classList.contains('is-touch') ? null : createLens(canvas, glc);
  if (lens) canvas.style.visibility = 'hidden'; else glc.remove();
  const win = q('.flight__win');
  const pinsEl = q('.flight__pins');
  const box = q('.tour__box');
  const plate = q('.flight__plate');
  const stopsEl = q('.tour__stops');
  const mini = q('.flight__mini-dots');
  const rail = q('.flight__rail b');
  let variant = frameTier();

  // ---------- media ----------
  const imgs = new Map();
  let dirty = true;
  const touch = document.documentElement.classList.contains('is-touch');
  const store = new FrameStore({ keep: touch ? 10 : 14, onReady: () => { dirty = true; } });
  const isFrame = (path) => path.includes('.avif');
  function load(path) {
    if (isFrame(path)) return store.load(root + path).then((ok) => { dirty = true; return ok; });
    if (imgs.has(path)) return imgs.get(path).p;
    const img = new Image();
    img.decoding = 'async';
    const rec = { img, ok: false };
    rec.p = new Promise((res) => {
      img.onload = () => { rec.ok = true; dirty = true; res(true); };
      img.onerror = () => res(false);
    });
    img.src = root + path;
    imgs.set(path, rec);
    return rec.p;
  }
  const framePath = (s, i) => tierPath(s.frames.d.replace('%03d', String(i + 1).padStart(3, '0')), variant);
  const ready = (path) => (isFrame(path) ? store.get(root + path) : imgs.get(path)?.ok ? imgs.get(path).img : null);
  // todos los frames en fila: lo que sigue de una parada es el comienzo de la otra
  const REEL = SHOTS.flatMap((s) => (s.frames ? Array.from({ length: s.frames.n }, (_, i) => ({ s, i })) : []));
  const reelAt = (s, i) => REEL.findIndex((f) => f.s === s && f.i === i);
  const STEP = touch ? 2 : 1;   // en el teléfono se carga uno de cada dos y se mezclan entre sí
  let lastAt = 0, dir = 1;
  function focusOn(s, k) {
    const at = s.frames ? reelAt(s, Math.floor(playK(s, k) * (s.frames.n - 1))) : REEL.length - 1;
    if (at !== lastAt) { dir = at > lastAt ? 1 : -1; lastAt = at; }
    store.want(around(at, dir, REEL.length, (j) => store.has(root + framePath(REEL[j].s, REEL[j].i)), store.keep)
      .map((j) => root + framePath(REEL[j].s, REEL[j].i)));
  }
  function frameImg(s, i) {
    for (let d = 0; d < s.frames.n; d++) {
      for (const j of [i - d, i + d]) {
        if (j < 0 || j >= s.frames.n) continue;
        const im = ready(framePath(s, j));
        if (im) return im;
      }
    }
    return null;
  }
  // cola: primero un frame de cada 8 en todas las paradas, luego más fino cerca de donde está el usuario
  let queue = [], inflight = 0, started = false;
  function buildQueue(around = 0) {
    const all = [];
    SHOTS.forEach((s, si) => {
      if (s.still) { all.push({ p: s.still, w: Math.abs(si - around) }); return; }
      (touch ? [8, 4, 2] : [8, 4, 2, 1]).forEach((st, pass) => {
        for (let i = 0; i < s.frames.n; i += st) all.push({ p: framePath(s, i), w: pass * 10 + Math.abs(si - around) });
        all.push({ p: framePath(s, s.frames.n - 1), w: Math.abs(si - around) });
        const [from, to] = s.frames.solid || [0, -1];   // sin mezcla hacen falta todos, también en el teléfono
        for (let i = from; i <= to; i++) all.push({ p: framePath(s, i), w: pass * 10 + 5 + Math.abs(si - around) });
      });
    });
    const seen = new Set();
    queue = all.sort((a, b) => a.w - b.w).map((x) => x.p).filter((p) => !imgs.has(p) && !store.loading.has(root + p) && !seen.has(p) && seen.add(p));
  }
  function pump() {
    while (inflight < 6 && queue.length) {
      inflight++;
      load(queue.shift()).then(() => { inflight--; pump(); });
    }
  }
  function start() {
    if (started) return;
    started = true;
    buildQueue(0); pump();
  }
  // el primer frame se pide temprano; el resto cuando la sección está a dos pantallas
  load(framePath(SHOTS[0], 0));

  // ---------- geometría ----------
  // en teléfonos va sin lente, así que el lienzo puede ir a 2× (a 1,25 se veía pixelado)
  let W = 0, H = 0, DPR = 1, lastW = 0;
  const totalW = SHOTS.reduce((a, s) => a + s.w, 0);
  function resize() {
    // la barra del navegador del teléfono cambia el alto al hacer scroll: eso no debe redibujar ni mover nada
    if (touch && innerWidth === lastW) return;
    lastW = innerWidth;
    DPR = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    section.style.height = `${(OPEN + totalW + TAIL + 1) * 100}vh`;
    const v = frameTier();
    if (v !== variant) { variant = v; if (started) { buildQueue(Math.max(0, current)); pump(); } }
    dirty = true;
  }
  function camAt(s, k) {
    const e = ease(k);
    return { s: lerp(s.from.s, s.to.s, e), x: lerp(s.from.x, s.to.x, e), y: lerp(s.from.y, s.to.y, e) };
  }
  function place(im, cam, par) {
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
    const sc = Math.max(W / iw, H / ih) * cam.s;
    const dw = iw * sc, dh = ih * sc;
    let dx = W / 2 - cam.x * dw + par.x, dy = H / 2 - cam.y * dh + par.y;
    dx = Math.min(0, Math.max(W - dw, dx));
    dy = Math.min(0, Math.max(H - dh, dy));
    return { dx, dy, dw, dh };
  }
  // fin útil de una parada: si la siguiente entra con cortina, la pausa termina antes de la cortina
  const tailOf = (s) => { const n = SHOTS[SHOTS.indexOf(s) + 1]; return n && !n.join ? FADE : 0; };
  const holdStart = (s) => 1 - (s.hold || 0) - tailOf(s);
  const playK = (s, k) => Math.min(1, k / holdStart(s));
  const pinK = (s, k) => (s.frames
    ? clamp((k - holdStart(s) - 0.02) / 0.06) * clamp((1 - tailOf(s) - k) / 0.04)
    : clamp((k - 0.12) / 0.15));
  function imageFor(s, k) {
    if (s.still) return ready(s.still);
    return frameImg(s, Math.round(playK(s, k) * (s.frames.n - 1)));
  }
  // C-13: frame de encima para mezclar entre dos frames vecinos según la fracción del avance
  function blendFor(s, k) {
    if (s.still) return null;
    const f = playK(s, k) * (s.frames.n - 1);
    const a = Math.floor(f / STEP) * STEP, b = Math.min(a + STEP, s.frames.n - 1), t = (f - a) / Math.max(1, b - a);
    if (t < 0.02 || b === a) return null;
    const solid = s.frames.solid;
    if (solid && a < solid[1] && b > solid[0]) return null;
    const A = ready(framePath(s, a)), B = ready(framePath(s, b));
    return A && B ? { A, B, t } : null;
  }
  function locate(p) {
    let acc = 0;
    const tg = p * totalW;
    for (let i = 0; i < SHOTS.length; i++) {
      if (tg <= acc + SHOTS[i].w || i === SHOTS.length - 1) return { i, k: clamp((tg - acc) / SHOTS[i].w) };
      acc += SHOTS[i].w;
    }
    return { i: 0, k: 0 };
  }
  const shotStart = (i) => SHOTS.slice(0, i).reduce((a, s) => a + s.w, 0) / totalW;
  const total = () => OPEN + totalW + TAIL;
  // posición de scroll (en px de página) para un avance del vuelo
  const yFor = (p) => section.getBoundingClientRect().top + scrollY + ((OPEN + p * totalW) / total()) * (section.offsetHeight - H);

  // ---------- dibujo ----------
  let current = -1, progress = 0, target = 0, open = 0, pxScale = 0;
  const par = { x: 0, y: 0, tx: 0, ty: 0 };
  function draw() {
    const { i, k } = locate(progress);
    const s = SHOTS[i];
    const next = SHOTS[i + 1];
    const fade = next && !next.join && k > 1 - FADE ? (k - (1 - FADE)) / FADE : 0;
    focusOn(s, k);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.imageSmoothingQuality = 'low';   // C-13: «high» cuesta mucho al ampliar; las imágenes siempre se agrandan
    // si el scroll saltó lejos y el frame aún no abre, se queda el último dibujado (nunca negro)
    if (imageFor(s, k)) { ctx.fillStyle = '#0b0f16'; ctx.fillRect(0, 0, W, H); }
    const f = ease(fade);
    const placed = {};
    const paint = (L, offY) => {
      const im = imageFor(L.s, L.k);
      if (!im) return null;
      const cam = camAt(L.s, L.k);
      cam.s *= L.z;
      const r = place(im, cam, par);
      pxScale = (r.dw / (im.naturalWidth || im.width)) * DPR;   // radio de enfoque de la lente (C-13)
      const bl = blendFor(L.s, L.k);
      if (bl) {
        ctx.drawImage(bl.A, r.dx, r.dy + offY, r.dw, r.dh);
        ctx.globalAlpha = bl.t;
        ctx.drawImage(bl.B, r.dx, r.dy + offY, r.dw, r.dh);
        ctx.globalAlpha = 1;
      } else ctx.drawImage(im, r.dx, r.dy + offY, r.dw, r.dh);
      return { ...r, dy: r.dy + offY };
    };
    // al abrir, la imagen llega un poco acercada y se asienta
    const settle = reduced ? 0 : (1 - open) * 0.14;
    const curR = paint({ s, k, z: 1 + settle + (reduced ? 0 : 0.05) * f }, reduced ? 0 : -f * H * 0.18);
    if (curR) placed[i] = { r: curR, a: 1 - f, k };
    if (fade > 0) {
      ctx.fillStyle = `rgba(5, 7, 11, ${(0.55 * f).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
      const top = H * (1 - f);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, top, W, H - top);
      ctx.clip();
      const nR = paint({ s: next, k: 0, z: 1 + (reduced ? 0 : 0.08) * (1 - f) }, reduced ? 0 : (1 - f) * H * 0.35);
      ctx.restore();
      ctx.fillStyle = `rgba(255, 244, 225, ${(0.5 * Math.sin(f * Math.PI)).toFixed(3)})`;
      ctx.fillRect(0, top, W, 1);
      if (nR) placed[i + 1] = { r: nR, a: f, k: 0 };
    }

    pinsEl.querySelectorAll('.tour__pin-l').forEach((el) => {
      const pl = placed[+el.dataset.s];
      let o = 0;
      if (pl && open > 0.98) {
        const x = pl.r.dx + (+el.dataset.x) * pl.r.dw, y = pl.r.dy + (+el.dataset.y) * pl.r.dh;
        el.style.left = `${x}px`; el.style.top = `${y}px`;
        const inView = x > 40 && x < W - 40 && y > 90 && y < H - (W < 760 ? 300 : 160);
        o = inView ? pinK(SHOTS[+el.dataset.s], pl.k) * (fade > 0 && +el.dataset.s === i ? 1 - fade : 1) * pl.a : 0;
      }
      el.style.opacity = o.toFixed(2);
    });

    const shown = fade > 0.5 ? i + 1 : i;
    if (shown !== current) {
      current = shown;
      box.classList.add('is-out');
      setTimeout(() => {
        const id = SHOTS[shown].id;
        q('.tour__k').textContent = `${String(shown + 1).padStart(2, '0')} / ${String(SHOTS.length).padStart(2, '0')} · ${copy(`tour.${id}.k`)}`;
        split(q('.tour__n'), copy(`tour.${id}.n`));
        q('.tour__d').textContent = copy(`tour.${id}.d`);
        q('.tour__n').classList.toggle('is-pending', isPending(copy(`tour.${id}.n`)));
        q('.tour__d').classList.toggle('is-pending', isPending(copy(`tour.${id}.d`)));
        box.classList.remove('is-out');
      }, reduced ? 0 : 180);
      stopsEl.querySelectorAll('button').forEach((b) => { if (+b.dataset.i === shown) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      mini.innerHTML = SHOTS.map((sh, j) =>
        `<circle class="mini__dot${j === shown ? ' on' : ''}" cx="${sh.mini[0]}" cy="${sh.mini[1]}" r="${j === shown ? 6 : 3.5}"/>`).join('');
      if (started) { buildQueue(shown); pump(); }
      onStop?.(SHOTS[shown].id);
    }
    rail.style.transform = `scaleX(${progress.toFixed(4)})`;

    // lente: el look de la parada (y el de la siguiente durante la cortina), más desenfoque por velocidad
    if (lens) {
      const L = (sh, kk) => ({ tilt: lerp(sh.look.tilt[0], sh.look.tilt[1], ease(kk)), bloom: lerp(sh.look.bloom[0], sh.look.bloom[1], ease(kk)) });
      const a = L(s, playK(s, k));
      const b = next && fade > 0 ? L(next, 0) : a;
      const speed = Math.abs(target - progress) * totalW;          // pantallas que faltan por recorrer
      lens.render({
        tilt: lerp(a.tilt, b.tilt, f) * (0.35 + 0.65 * open) * 0.5,   // C-13: maqueta más suave
        bloom: lerp(a.bloom, b.bloom, f),
        motion: Math.min(5, speed * 25) * (W / 1500),
        sharpR: pxScale,
        vig: 0.42 + 0.25 * (1 - open),
        // la maqueta se ve más «de juguete» con algo más de color y contraste
        sat: 1.04 + 0.1 * lerp(a.tilt, b.tilt, f), con: 1.04 + 0.05 * lerp(a.tilt, b.tilt, f),
      });
    }
  }

  // ---------- scroll ----------
  let inView = false;
  function update() {
    const r = section.getBoundingClientRect();
    const span = section.offsetHeight - H;
    const y = clamp(-r.top / span) * total();          // avance en pantallas dentro de la sección
    open = reduced ? 1 : ease(clamp(y / OPEN));
    target = clamp((y - OPEN) / totalW);
    if (reduced) progress = target;
    const inset = 1 - open;
    win.style.clipPath = `inset(${(inset * 14).toFixed(2)}% ${(inset * 22).toFixed(2)}%)`;
    plate.style.opacity = (1 - clamp(y / (OPEN * 0.5))).toFixed(3);
    plate.style.transform = `translate3d(0, ${(-clamp(y / OPEN) * 60).toFixed(1)}px, 0)`;
    section.style.setProperty('--open', open.toFixed(3));
    section.classList.toggle('is-open', open > 0.98);
    dirty = true;
  }
  let lastT = 0;
  function loop(t = performance.now()) {
    const dt = lastT ? t - lastT : 1000 / 60;
    lastT = t;
    // visibilidad medida en cada cuadro: no depende de un IntersectionObserver
    const rr = section.getBoundingClientRect();
    inView = rr.bottom > -100 && rr.top < innerHeight + 100;
    if (!started && rr.top < innerHeight * 3 && rr.bottom > -innerHeight) start();
    if (inView) {
      update();
      if (!reduced) {
        const kp = damp(0.08, dt); par.x += (par.tx - par.x) * kp; par.y += (par.ty - par.y) * kp;
        if (Math.abs(par.tx - par.x) > 0.1 || Math.abs(par.ty - par.y) > 0.1) dirty = true;
      }
      if (Math.abs(target - progress) > 0.00005) progress += (target - progress) * damp(0.16, dt); else progress = target;
      if (dirty) { dirty = false; draw(); }
    }
    requestAnimationFrame(loop);
  }
  if (!reduced && matchMedia('(pointer: fine)').matches) {
    addEventListener('pointermove', (e) => { if (inView) { par.tx = (0.5 - e.clientX / W) * 18; par.ty = (0.5 - e.clientY / H) * 10; } });
  }
  addEventListener('resize', resize);

  // ---------- textos ----------
  function relabel() {
    stopsEl.innerHTML = SHOTS.map((s, i) =>
      `<button type="button" data-i="${i}" aria-label="${String(i + 1).padStart(2, '0')} · ${copy(`tour.${s.id}.n`)}">${String(i + 1).padStart(2, '0')}<span> · ${copy(`tour.${s.id}.n`)}</span></button>`).join('');
    pinsEl.innerHTML = SHOTS.flatMap((s, i) => (s.pins || []).map((p) =>
      `<div class="tour__pin-l" data-s="${i}" data-x="${p.x}" data-y="${p.y}" style="opacity:0"><span>${copy(`tour.pin.${p.id}`)}</span><i></i></div>`)).join('');
    current = -1;
    dirty = true;
  }
  stopsEl.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    scrollToY(jumpTo(+b.dataset.i), { duration: 1.6 });
  });
  // ir a una parada: cae justo al empezar su pausa, donde se ven sus puntos
  function jumpTo(i) {
    const s = SHOTS[i];
    const k = s.frames ? holdStart(s) + 0.07 : 0.3;
    return yFor(shotStart(i) + (k * s.w) / totalW);
  }

  resize();
  relabel();
  requestAnimationFrame(loop);
  return { relabel, jumpTo, stopId: () => SHOTS[Math.max(0, current)]?.id, shots: SHOTS };
}
