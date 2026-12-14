// Angel Way · fase 1. Todo sale de media/manifest.json (docs/02 §Contrato de datos).
// Experiencia (C-11): portada con puntos y ficha de datos, secuencia con cámara suave,
// día y noche del conjunto, vuelo que se abre a pantalla completa, detalles, recorrido y galería.
import { Sequence, webStill } from './sequence.js';
import { mountPins } from './pins.js';

const ROOT = '../';
const $ = (sel) => document.querySelector(sel);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isPending = (s) => /^(PENDIENTE|PENDING)/i.test(s || '');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } },
};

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
const t = (obj) => (obj ? obj[lang] ?? obj[m.languages[0]] ?? Object.values(obj)[0] : '');
const copy = (key) => t(m.copy[key]);

// Texto partido en letras para las entradas animadas (las palabras no se cortan).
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
function replay(el) { el.classList.remove('play'); void el.offsetWidth; el.classList.add('play'); }

// ---------- textos ----------
function applyCopy() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-copy]').forEach((el) => {
    if (!m.copy[el.dataset.copy]) return;
    const v = copy(el.dataset.copy);
    if (el.classList.contains('split')) split(el, v); else el.textContent = v;
    el.classList.toggle('is-pending', isPending(v));
  });
  document.querySelectorAll('[data-copy-label]').forEach((el) => el.setAttribute('aria-label', copy(el.dataset.copyLabel)));
  document.querySelectorAll('[data-legal]').forEach((el) => { el.textContent = t(m.legal.disclaimer); });
  const other = m.languages.find((l) => l !== lang) || lang;
  $('#lang').textContent = other.toUpperCase();
  $('#lang').setAttribute('aria-label', other === 'en' ? 'Switch to English' : 'Cambiar a español');

  const href = copy('contact.href');
  const cta = $('#contact-cta');
  if (href && !isPending(href)) { cta.href = href; cta.removeAttribute('aria-disabled'); }
  else { cta.removeAttribute('href'); cta.setAttribute('aria-disabled', 'true'); }

  renderFacts();
  renderStages();
  renderDetails();
  renderGallery();
  heroPins?.relabel();
  dnPins?.relabel();
  if (openSpot) openPanel(openSpot);
  if (dnSpot) openCard(dnSpot);
  const pend = Object.entries(m.copy).filter(([, v]) => isPending(t(v))).map(([k]) => k);
  if (pend.length) console.info(`[C-07] textos pendientes (${lang}):`, pend.join(', '));
}
$('#lang').addEventListener('click', () => {
  lang = m.languages[(m.languages.indexOf(lang) + 1) % m.languages.length];
  store.set('aw-lang', lang);
  applyCopy();
});

// ---------- salida cinematográfica al recorrido ----------
// La portada se acerca al punto elegido y funde a la noche; el recorrido entra con una transición de vista.
function leaveTo(href, origin) {
  if (reduced) { location.href = href; return; }
  const hero = $('#hero-media');
  const r = hero.getBoundingClientRect();
  if (origin && r.bottom > 0 && r.top < innerHeight) {
    hero.style.transformOrigin = `${origin[0]}px ${origin[1]}px`;
    hero.classList.add('is-diving');
  }
  document.body.classList.add('is-leaving');
  setTimeout(() => { location.href = href; }, 950);
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-tour]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  const pt = a.id === 'panel-tour' && openSpot ? heroPins.point(openSpot.id) : null;
  leaveTo(a.getAttribute('href'), pt || [innerWidth * 0.5, innerHeight * 0.5]);
});
addEventListener('pageshow', (e) => { if (e.persisted) { document.body.classList.remove('is-leaving'); $('#hero-media').classList.remove('is-diving'); } });

// ---------- 1. portada ----------
const c2 = m.cameras.find((c) => c.id === 'c2');
const heroImg = $('#hero-img');
heroImg.src = ROOT + webStill(c2.base);
heroImg.alt = t(c2.name);
const start = () => requestAnimationFrame(() => document.body.classList.remove('is-intro'));
heroImg.decode().then(start, start);

let openSpot = null;
const panel = $('#panel');
function openPanel(spot) {
  openSpot = spot;
  $('#panel-title').textContent = t(spot.title);
  $('#panel-body').textContent = t(spot.body);
  panel.setAttribute('aria-hidden', 'false');
  panel.focus({ preventScroll: true });
}
function closePanel() {
  openSpot = null;
  panel.setAttribute('aria-hidden', 'true');
  heroPins?.clear();
}
$('#panel-close').addEventListener('click', closePanel);
addEventListener('keydown', (e) => { if (e.key === 'Escape') { closePanel(); closeCard(); } });
const heroPins = mountPins({ box: $('#hero-media'), img: heroImg, spots: m.hotspots.filter((h) => h.camera === 'c2'), t, onOpen: openPanel });

// ficha de datos (hechos del PDF de Baena, docs/01)
const FACTS = [1, 2, 3].filter((n) => m.copy[`facts.${n}.v`]);
let fact = 0, factTimer = 0;
function renderFacts() {
  const n = FACTS[fact];
  const body = $('#facts-body');
  body.innerHTML = `<p class="facts__k"></p><p class="facts__v"></p><p class="facts__d"></p><p class="facts__n">${String(fact + 1).padStart(2, '0')} / ${String(FACTS.length).padStart(2, '0')}</p>`;
  body.querySelector('.facts__k').textContent = copy(`facts.${n}.k`);
  body.querySelector('.facts__v').textContent = copy(`facts.${n}.v`);
  body.querySelector('.facts__d').textContent = copy(`facts.${n}.d`);
  replay(body);
}
function stepFact(d) {
  fact = (fact + d + FACTS.length) % FACTS.length;
  renderFacts();
  clearInterval(factTimer);
  if (!reduced) factTimer = setInterval(() => stepFact(1), 6500);
}
$('#facts-prev').addEventListener('click', () => stepFact(-1));
$('#facts-next').addEventListener('click', () => stepFact(1));
if (!reduced) factTimer = setInterval(() => stepFact(1), 6500);

// la barra superior pasa a sólida cuando la portada sale de pantalla
new IntersectionObserver(([e]) => $('.bar').classList.toggle('bar--solid', !e.isIntersecting), { rootMargin: '-64px 0px 0px 0px' })
  .observe($('#portada'));

// ---------- 2. secuencia ----------
const section = $('#secuencia');
const stagesC1 = m.stages.filter((s) => s.camera === 'c1');
let seq = null;
let currentStage = stagesC1[0]?.id;

function renderStages() {
  $('#seq-stages').replaceChildren(...stagesC1.map((s) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = t(s.label);
    b.dataset.stage = s.id;
    if (s.id === currentStage) b.setAttribute('aria-current', 'step');
    b.addEventListener('click', () => jumpTo(s.id));
    li.append(b);
    return li;
  }));
  setStage(currentStage, false);
  if (reduced) renderStill();
}
function setStage(id, animate = true) {
  currentStage = id;
  section.dataset.stage = id;
  document.querySelectorAll('#seq-stages button').forEach((b) => {
    if (b.dataset.stage === id) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
  const i = stagesC1.findIndex((s) => s.id === id);
  const el = $('#seq-stage');
  split(el, i >= 0 ? t(stagesC1[i].label) : '');
  if (animate) replay(el); else el.classList.add('play');
  $('#seq-count').textContent = `${String(i + 1).padStart(2, '0')} / ${String(stagesC1.length).padStart(2, '0')}`;
}
function progress() {
  const r = section.getBoundingClientRect();
  return clamp(-r.top / (r.height - innerHeight));
}
function jumpTo(id) {
  const top = section.offsetTop + seq.progressOf(id) * (section.offsetHeight - innerHeight);
  scrollTo({ top: Math.ceil(top) + 1, behavior: reduced ? 'auto' : 'smooth' });
}
function renderStill() {
  $('#seq-still').replaceChildren(...stagesC1.map((s) => {
    const fig = document.createElement('figure');
    const img = new Image();
    img.src = ROOT + webStill(s.still);
    img.alt = t(s.label);
    img.loading = 'lazy';
    const cap = document.createElement('figcaption');
    cap.textContent = t(s.label);
    fig.append(img, cap);
    return fig;
  }));
}

// ---------- bucle de animación: secuencia con inercia y vuelo que se abre ----------
const fly = $('#vuelo'), flyFrame = $('#fly-frame');
let seqNow = 0;
function frame() {
  if (seq) {
    const target = progress();
    seqNow += (target - seqNow) * 0.14;
    if (Math.abs(target - seqNow) < 0.0005) seqNow = target;
    seq.setProgress(seqNow);
    $('#seq-rail').style.transform = `scaleX(${seqNow.toFixed(4)})`;
    // cámara: leve acercamiento continuo mientras se construye el edificio
    $('#seq-canvas').style.transform = `scale(${(1.1 - 0.1 * seqNow).toFixed(4)})`;
  }
  const r = fly.getBoundingClientRect();
  const p = clamp((innerHeight - r.top) / (innerHeight * 1.2));
  const inset = (1 - p) * 9, round = (1 - p) * 28;
  flyFrame.style.clipPath = `inset(${inset}% ${inset * 1.2}% round ${round}px)`;
  flyFrame.style.setProperty('--z', (1.18 - 0.18 * p).toFixed(4));
  fly.classList.toggle('is-open', p > 0.85);
  requestAnimationFrame(frame);
}

if (reduced) {
  section.classList.add('seq--still');
  $('#seq-still').hidden = false;
} else {
  seq = new Sequence($('#seq-canvas'), m, { root: ROOT, camera: 'c1', onStage: (id) => setStage(id) });
  seqNow = progress();
}
requestAnimationFrame(frame);

// ---------- 3. día y noche ----------
const dn = $('#dn');
const k3 = m.stages.find((s) => s.id === 'k3'), k4 = m.stages.find((s) => s.id === 'k4');
$('#dn-dayimg').src = ROOT + webStill(k3.still);
$('#dn-nightimg').src = ROOT + webStill(k4.still);
function setMode(mode) {
  dn.dataset.mode = mode;
  $('#dn-day').setAttribute('aria-pressed', String(mode === 'day'));
  $('#dn-night').setAttribute('aria-pressed', String(mode === 'night'));
}
$('#dn-day').addEventListener('click', () => setMode('day'));
$('#dn-night').addEventListener('click', () => setMode('night'));
let dnSpot = null;
function openCard(spot) {
  dnSpot = spot;
  $('#dn-title').textContent = t(spot.title);
  $('#dn-body').textContent = t(spot.body);
  const card = $('#dn-card');
  card.hidden = false;
  replay(card);
}
function closeCard() { dnSpot = null; $('#dn-card').hidden = true; dnPins?.clear(); }
$('#dn-close').addEventListener('click', closeCard);
const dnPins = mountPins({ box: dn, img: $('#dn-dayimg'), spots: m.hotspots.filter((h) => h.camera === 'c1'), t, onOpen: openCard });
// al entrar en pantalla, el conjunto pasa del día a la noche una vez
new IntersectionObserver(([e], o) => {
  if (!e.isIntersecting) return;
  o.disconnect();
  if (reduced) return;
  setMode('day');
  setTimeout(() => setMode('night'), 1600);
}, { threshold: 0.55 }).observe(dn);

// ---------- 4. vuelo ----------
const video = $('#flight');
const drone = (m.videos || [])[0];
if (drone) {
  video.poster = ROOT + webStill(drone.poster);
  video.src = ROOT + drone.src;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !reduced) video.play().catch(() => {});
    else video.pause();
  }, { threshold: 0.25 }).observe(video);
}
new IntersectionObserver(([e]) => { if (e.isIntersecting) replay($('.fly__text .display')); }, { threshold: 0.6 }).observe(flyFrame);

// ---------- 5. detalles ----------
const DETAILS = ['ojo', 'balcon', 'ventanal', 'piscina', 'paisaje', 'aplique'];
function renderDetails() {
  $('#details-grid').replaceChildren(...DETAILS.map((id, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'detail';
    b.dataset.reveal = '';
    b.style.setProperty('--d', `${(i % 3) * 0.08}s`);
    b.innerHTML = `<span class="detail__img"><img src="${ROOT}media/detalles/${id}.webp" alt="" loading="lazy" decoding="async"></span>
      <span class="detail__n">${String(i + 1).padStart(2, '0')}</span><strong></strong><span class="detail__d"></span>`;
    b.querySelector('strong').textContent = copy(`details.${id}.n`);
    b.querySelector('.detail__d').textContent = copy(`details.${id}.d`);
    b.querySelector('img').alt = copy(`details.${id}.n`);
    b.addEventListener('click', () => showImage(`${ROOT}media/detalles/${id}.webp`, copy(`details.${id}.n`)));
    return b;
  }));
  observeReveals();
}

// ---------- 7. galería y reel ----------
const galleryItems = [
  ...['k3', 'k4', 'k2'].map((id) => m.stages.find((s) => s.id === id)).filter(Boolean).map((s) => ({ label: s.label, src: s.still })),
  ...m.cameras.filter((c) => c.id === 'c3' || c.id === 'c2').map((c) => ({ label: c.name, src: c.base })),
];
function renderGallery() {
  $('#gallery-strip').replaceChildren(...galleryItems.map((it, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'strip__item';
    b.innerHTML = `<img src="${ROOT + webStill(it.src)}" alt="" loading="lazy" decoding="async"><span>${String(i + 1).padStart(2, '0')} · </span>`;
    b.querySelector('span').append(t(it.label));
    b.querySelector('img').alt = t(it.label);
    b.addEventListener('click', () => showImage(ROOT + webStill(it.src), t(it.label)));
    return b;
  }));
}
const lightbox = $('#lightbox');
function showImage(src, alt) {
  const img = new Image();
  img.src = src; img.alt = alt;
  $('#lightbox-body').replaceChildren(img);
  lightbox.showModal();
}
$('#reel-open').addEventListener('click', () => {
  const v = document.createElement('video');
  v.src = ROOT + 'media/reel/angel-way-reel.mp4';
  v.controls = true; v.autoplay = true; v.playsInline = true;
  $('#lightbox-body').replaceChildren(v);
  lightbox.showModal();
});
$('#lightbox-x').addEventListener('click', () => lightbox.close());
lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.close(); });
lightbox.addEventListener('close', () => $('#lightbox-body').replaceChildren());

// ---------- entradas al hacer scroll ----------
const revealer = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); revealer.unobserve(e.target); } });
}, { threshold: 0.18 });
function observeReveals() { document.querySelectorAll('[data-reveal]:not(.in)').forEach((el) => revealer.observe(el)); }

applyCopy();
observeReveals();
