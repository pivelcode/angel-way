// Recorrido fotorrealista del exterior (C-10). Mismo patrón que la sala de Alameda:
// un lienzo fijo que avanza con el scroll por paradas hechas con la media aprobada
// (frames del dron y de T3, fijas de día y de noche), con fichas, puntos, minimapa y barra.
// Textos en media/manifest.json, claves tour.* (C-07 los revisa).

const ROOT = '../../';
const $ = (s) => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isPending = (s) => /^(PENDIENTE|PENDING)/i.test(s || '');
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } },
};

// ---------- paradas ----------
// cam: s = acercamiento (1 = encuadre completo), x/y = punto de la imagen que queda al centro (0–1).
// pins: x/y en coordenadas de la imagen (0–1), texto en tour.pin.<id>.
const SHOTS = [
  { id: 'vuelo', w: 1.7, frames: { d: 'media/c3/vuelo/d/%03d.avif', m: 'media/c3/vuelo/m/%03d.avif', n: 96 },
    from: { s: 1, x: .5, y: .5 }, to: { s: 1.05, x: .5, y: .5 }, mini: [100, 140] },
  { id: 'patio', w: 1.2, still: 'media/c1/k3.webp',
    from: { s: 1, x: .5, y: .5 }, to: { s: 1.75, x: .52, y: .5 }, mini: [100, 92],
    pins: [{ id: 'pool', x: .52, y: .49 }] },
  { id: 'esquina', w: 1.2, still: 'media/c3/base.webp',
    from: { s: 1.2, x: .62, y: .6 }, to: { s: 1.7, x: .24, y: .68 }, mini: [22, 128],
    pins: [{ id: 'terraces', x: .2, y: .62 }, { id: 'pool', x: .48, y: .3 }] },
  { id: 'anochecer', w: 1.4, frames: { d: 'media/c1/t3/d/%03d.avif', m: 'media/c1/t3/m/%03d.avif', n: 54 },
    from: { s: 1, x: .5, y: .5 }, to: { s: 1.1, x: .52, y: .5 }, mini: [100, 112] },
  { id: 'llegada', w: 1.4, still: 'media/c2/noche.webp',
    from: { s: 1, x: .5, y: .5 }, to: { s: 1.3, x: .476, y: .55 }, mini: [12, 75],
    pins: [{ id: 'terraces', x: .475, y: .3 }, { id: 'glazing', x: .478, y: .6 }] },
];
const FADE = 0.22; // último tramo de cada parada que funde con la siguiente (más largo = más suave)

// ---------- textos ----------
const m = await fetch(ROOT + 'media/manifest.json').then((r) => r.json());
// Textos solo locales (presentación): media/manifest.local.json no se sube a git.
// Si existe, sus claves de copy reemplazan las del manifiesto. Solo se busca en local,
// así el sitio publicado no pide un archivo que no tiene.
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) try {
  const local = await fetch(ROOT + 'media/manifest.local.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null));
  if (local?.copy) Object.assign(m.copy, local.copy);
} catch { /* sin archivo local */ }
const saved = store.get('aw-lang');
let lang = m.languages.includes(saved) ? saved
  : m.languages.find((l) => navigator.language?.toLowerCase().startsWith(l)) || m.languages[0];
const t = (o) => (o ? o[lang] ?? o[m.languages[0]] ?? Object.values(o)[0] : '');
const copy = (k) => t(m.copy[k]);

// nombre de la parada letra por letra (C-11)
function split(el, text) {
  el.textContent = '';
  // el texto completo va en un span oculto a la vista: un <p> o <h2> no admite aria-label
  const sr = document.createElement('span');
  sr.textContent = text;
  sr.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
  el.append(sr);
  let i = 0;
  text.split(' ').forEach((word, wi) => {
    if (wi) el.append(' ');
    const w = document.createElement('span');
    w.className = 'w';
    w.setAttribute('aria-hidden', 'true');
    for (const ch of word) {
      const c = document.createElement('span');
      c.className = 'c';
      c.style.setProperty('--i', i++);
      c.textContent = ch;
      w.append(c);
    }
    el.append(w);
  });
}

function applyCopy() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-copy]').forEach((el) => {
    if (!m.copy[el.dataset.copy]) return;
    el.textContent = copy(el.dataset.copy);
  });
  document.querySelectorAll('[data-legal]').forEach((el) => { el.textContent = t(m.legal.disclaimer); });
  const other = m.languages.find((l) => l !== lang) || lang;
  $('#lang').textContent = other.toUpperCase();
  $('#lang').setAttribute('aria-label', other === 'en' ? 'Switch to English' : 'Cambiar a español');
  $('#stops').innerHTML = SHOTS.map((s, i) =>
    `<button type="button" data-i="${i}" aria-label="${String(i + 1).padStart(2, '0')} · ${copy(`tour.${s.id}.n`)}">${String(i + 1).padStart(2, '0')}<span> · ${copy(`tour.${s.id}.n`)}</span></button>`).join('');
  pinsEl.innerHTML = SHOTS.flatMap((s, i) => (s.pins || []).map((p) =>
    `<div class="tour__pin-l" data-s="${i}" data-x="${p.x}" data-y="${p.y}" style="opacity:0"><span>${copy(`tour.pin.${p.id}`)}</span><i></i></div>`)).join('');
  current = -1; // fuerza a redibujar la ficha
  dirty = true;
}
$('#lang').addEventListener('click', () => {
  lang = m.languages[(m.languages.indexOf(lang) + 1) % m.languages.length];
  store.set('aw-lang', lang);
  applyCopy();
});

// ---------- lienzo y media ----------
const canvas = $('#stage');
const ctx = canvas.getContext('2d');
const pinsEl = $('#pins');
const mobile = () => innerWidth / innerHeight < 0.8;
let variant = mobile() ? 'm' : 'd';
const imgs = new Map(); // ruta → Image ya decodificada

function load(path) {
  if (imgs.has(path)) return imgs.get(path).p;
  const img = new Image();
  img.decoding = 'async';
  const rec = { img, ok: false };
  rec.p = new Promise((res) => {
    img.onload = () => { rec.ok = true; dirty = true; res(true); };
    img.onerror = () => res(false);
  });
  img.src = ROOT + path;
  imgs.set(path, rec);
  return rec.p;
}
const framePath = (s, i) => s.frames[variant].replace('%03d', String(i + 1).padStart(3, '0'));
const ready = (path) => imgs.get(path)?.ok ? imgs.get(path).img : null;

function frameImg(s, i) {
  // el frame pedido o el más cercano ya cargado
  for (let d = 0; d < s.frames.n; d++) {
    for (const j of [i - d, i + d]) {
      if (j < 0 || j >= s.frames.n) continue;
      const im = ready(framePath(s, j));
      if (im) return im;
    }
  }
  return null;
}

// cola de carga: primero fijas y frames clave, luego el resto, cerca de donde está el usuario
let queue = [];
function buildQueue(around = 0) {
  const all = [];
  SHOTS.forEach((s, si) => {
    if (!s.frames) return;
    const step = [8, 4, 2, 1];
    step.forEach((st, pass) => {
      for (let i = 0; i < s.frames.n; i += st) all.push({ p: framePath(s, i), w: pass * 10 + Math.abs(si - around) });
    });
  });
  const seen = new Set();
  queue = all.sort((a, b) => a.w - b.w).map((x) => x.p).filter((p) => !imgs.has(p) && !seen.has(p) && seen.add(p));
}
let inflight = 0;
function pump() {
  while (inflight < 6 && queue.length) {
    inflight++;
    load(queue.shift()).then(() => { inflight--; pump(); });
  }
}

// ---------- geometría ----------
let W = 0, H = 0, DPR = 1, trackTop = 0, trackLen = 1;
const totalW = SHOTS.reduce((a, s) => a + s.w, 0);
function resize() {
  DPR = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
  const track = $('#track');
  track.style.height = `${(totalW + 1) * 100}vh`;
  trackTop = track.offsetTop;
  trackLen = track.offsetHeight - H;
  const v = mobile() ? 'm' : 'd';
  if (v !== variant) { variant = v; buildQueue(current < 0 ? 0 : current); pump(); }
  dirty = true;
}

const ease = (x) => x * x * (3 - 2 * x);
const lerp = (a, b, k) => a + (b - a) * k;
function camAt(s, k) {
  const e = ease(k);
  return { s: lerp(s.from.s, s.to.s, e), x: lerp(s.from.x, s.to.x, e), y: lerp(s.from.y, s.to.y, e) };
}
// dónde queda la imagen en pantalla para un encuadre: escala y desplazamiento, siempre cubriendo
function place(im, cam, par) {
  const iw = im.naturalWidth, ih = im.naturalHeight;
  const sc = Math.max(W / iw, H / ih) * cam.s;
  const dw = iw * sc, dh = ih * sc;
  let dx = W / 2 - cam.x * dw + par.x, dy = H / 2 - cam.y * dh + par.y;
  dx = Math.min(0, Math.max(W - dw, dx));
  dy = Math.min(0, Math.max(H - dh, dy));
  return { dx, dy, dw, dh };
}
function imageFor(s, k) {
  if (s.still) return ready(s.still);
  return frameImg(s, Math.round(k * (s.frames.n - 1)));
}

// ---------- estado ----------
let dirty = true, current = -1, progress = 0, target = 0;
const par = { x: 0, y: 0, tx: 0, ty: 0 };
function locate(p) {
  let acc = 0;
  const target = p * totalW;
  for (let i = 0; i < SHOTS.length; i++) {
    if (target <= acc + SHOTS[i].w || i === SHOTS.length - 1) return { i, k: Math.min(1, Math.max(0, (target - acc) / SHOTS[i].w)) };
    acc += SHOTS[i].w;
  }
  return { i: 0, k: 0 };
}
const shotStart = (i) => SHOTS.slice(0, i).reduce((a, s) => a + s.w, 0) / totalW;

function draw() {
  const { i, k } = locate(progress);
  const s = SHOTS[i];
  const next = SHOTS[i + 1];
  const fade = next && k > 1 - FADE ? (k - (1 - FADE)) / FADE : 0;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#0d1726';
  ctx.fillRect(0, 0, W, H);

  // fundido suave: la que sale avanza apenas un 4 % y la que entra se asienta desde un 3 %,
  // sin desenfoque, para que no se vea como doble exposición
  const f = ease(ease(fade));
  const layers = [{ s, k, a: 1, si: i, z: 1 + (reduced ? 0 : 0.04) * f, blur: 0 }];
  if (fade > 0) layers.push({ s: next, k: 0, a: f, si: i + 1, z: 1 + (reduced ? 0 : 0.03) * (1 - f), blur: 0 });
  const placed = {};
  for (const L of layers) {
    const im = imageFor(L.s, L.k);
    if (!im) continue;
    const cam = camAt(L.s, L.k);
    cam.s *= L.z;
    const r = place(im, cam, par);
    ctx.globalAlpha = L.a;
    ctx.filter = L.blur > 0.2 ? `blur(${L.blur.toFixed(1)}px)` : 'none';
    ctx.drawImage(im, r.dx, r.dy, r.dw, r.dh);
    ctx.filter = 'none';
    placed[L.si] = { r, a: L.a, k: L.k };
  }
  ctx.globalAlpha = 1;

  // puntos sobre la imagen
  pinsEl.querySelectorAll('.tour__pin-l').forEach((el) => {
    const pl = placed[+el.dataset.s];
    let o = 0;
    if (pl) {
      const x = pl.r.dx + (+el.dataset.x) * pl.r.dw, y = pl.r.dy + (+el.dataset.y) * pl.r.dh;
      el.style.left = `${x}px`; el.style.top = `${y}px`;
      const inView = x > 40 && x < W - 40 && y > 90 && y < H - 160;
      const showK = Math.min(1, Math.max(0, (pl.k - 0.12) / 0.15)) * (fade > 0 && +el.dataset.s === i ? 1 - fade : 1);
      o = inView ? showK * pl.a : 0;
    }
    el.style.opacity = o.toFixed(2);
  });

  // ficha, barra, paradas, minimapa
  const shown = fade > 0.5 ? i + 1 : i;
  if (shown !== current) {
    current = shown;
    const box = $('.tour__box');
    box.classList.add('is-out');
    setTimeout(() => {
      const id = SHOTS[shown].id;
      $('#box-k').textContent = `${String(shown + 1).padStart(2, '0')} / ${String(SHOTS.length).padStart(2, '0')} · ${copy(`tour.${id}.k`)}`;
      split($('#box-n'), copy(`tour.${id}.n`));
      $('#box-d').textContent = copy(`tour.${id}.d`);
      $('#box-n').classList.toggle('is-pending', isPending(copy(`tour.${id}.n`)));
      $('#box-d').classList.toggle('is-pending', isPending(copy(`tour.${id}.d`)));
      box.classList.remove('is-out');
    }, reduced ? 0 : 180);
    document.querySelectorAll('#stops button').forEach((b) => { if (+b.dataset.i === shown) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    $('#mini-dots').innerHTML = SHOTS.map((sh, j) =>
      `<circle class="mini__dot${j === shown ? ' on' : ''}" cx="${sh.mini[0]}" cy="${sh.mini[1]}" r="${j === shown ? 6 : 3.5}"/>`).join('');
    buildQueue(shown); pump();
  }
  $('#bar').style.width = `${(progress * 100).toFixed(2)}%`;
  $('#hint').classList.toggle('is-out', progress > 0.015);
  $('#end').classList.toggle('on', progress > 0.985);
}

function onScroll() {
  const p = (scrollY - trackTop) / trackLen;
  target = Math.min(1, Math.max(0, p));
  if (reduced) progress = target;
  dirty = true;
}
function loop() {
  if (!reduced) {
    par.x += (par.tx - par.x) * 0.08; par.y += (par.ty - par.y) * 0.08;
    if (Math.abs(par.tx - par.x) > 0.1 || Math.abs(par.ty - par.y) > 0.1) dirty = true;
  }
  if (Math.abs(target - progress) > 0.00005) { progress += (target - progress) * 0.1; dirty = true; } else if (progress !== target) { progress = target; dirty = true; }
  if (dirty) { dirty = false; draw(); }
  requestAnimationFrame(loop);
}

// leve paralaje con el puntero (solo escritorio): da profundidad sin mover la cámara de la parada
if (!reduced && matchMedia('(pointer: fine)').matches) {
  addEventListener('pointermove', (e) => { par.tx = (0.5 - e.clientX / W) * 18; par.ty = (0.5 - e.clientY / H) * 10; });
}
$('#stops').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  const i = +b.dataset.i;
  scrollTo({ top: trackTop + (shotStart(i) + 0.02 * SHOTS[i].w / totalW) * trackLen, behavior: reduced ? 'auto' : 'smooth' });
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') location.href = '../';
});
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { resize(); onScroll(); });

// ---------- arranque ----------
applyCopy();
resize();
onScroll();
const first = [...SHOTS.filter((s) => s.still).map((s) => s.still),
  ...SHOTS.filter((s) => s.frames).flatMap((s) => [framePath(s, 0), framePath(s, s.frames.n - 1)])];
let done = 0;
await Promise.all(first.map((p) => load(p).then(() => { done++; $('#pct').textContent = `${Math.round(done / first.length * 100)}%`; })));
const deep = +new URLSearchParams(location.search).get('p');
if (deep > 0 && deep < SHOTS.length) {
  const y = trackTop + (shotStart(deep) + 0.12 * SHOTS[deep].w / totalW) * trackLen;
  scrollTo({ top: y, behavior: 'instant' });
  onScroll(); progress = target;
}
$('#load').classList.add('done');
document.body.classList.add('is-in');
buildQueue(0); pump();
requestAnimationFrame(loop);
