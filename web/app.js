// Angel Way · fase 1. Todo sale de media/manifest.json (docs/02 §Contrato de datos).
import { Sequence, webStill } from './sequence.js';
import { mountHotspots } from './hotspots.js';

const ROOT = '../';
const $ = (sel) => document.querySelector(sel);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isPending = (s) => /^(PENDIENTE|PENDING)/i.test(s || '');

const m = await fetch(ROOT + 'media/manifest.json').then((r) => r.json());
const saved = localStorage.getItem('aw-lang');
let lang = m.languages.includes(saved) ? saved
  : m.languages.find((l) => navigator.language?.toLowerCase().startsWith(l)) || m.languages[0];

const t = (obj) => (obj ? obj[lang] ?? obj[m.languages[0]] ?? Object.values(obj)[0] : '');
const copy = (key) => t(m.copy[key]);

// ---------- textos ----------
function applyCopy() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-copy]').forEach((el) => {
    const v = copy(el.dataset.copy);
    if (!m.copy[el.dataset.copy]) return;
    el.textContent = v;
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

  renderStages();
  renderGallery();
  if (openSpot) openPanel(openSpot);
  const pend = Object.entries(m.copy).filter(([, v]) => isPending(t(v))).map(([k]) => k);
  if (pend.length) console.info(`[C-07] textos pendientes (${lang}):`, pend.join(', '));
}

$('#lang').addEventListener('click', () => {
  lang = m.languages[(m.languages.indexOf(lang) + 1) % m.languages.length];
  localStorage.setItem('aw-lang', lang);
  applyCopy();
});

// ---------- 1. portada ----------
const c2 = m.cameras.find((c) => c.id === 'c2');
const heroImg = $('#hero-img');
heroImg.src = ROOT + webStill(c2.base);
heroImg.alt = t(c2.name);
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
  document.querySelectorAll('.spot.is-active').forEach((p) => p.classList.remove('is-active'));
}
$('#panel-close').addEventListener('click', closePanel);
$('#panel-cta').addEventListener('click', closePanel);
addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });
mountHotspots({
  svg: $('#hero-spots'),
  img: heroImg,
  spots: m.hotspots.filter((h) => h.camera === 'c2'),
  t,
  onOpen: openPanel,
});

// la barra superior pasa a sólida cuando la portada sale de pantalla
new IntersectionObserver(([e]) => $('.bar').classList.toggle('bar--solid', !e.isIntersecting), { rootMargin: '-64px 0px 0px 0px' })
  .observe($('#portada'));

// ---------- 2. secuencia ----------
const section = $('#secuencia');
const stagesC1 = m.stages.filter((s) => s.camera === 'c1');
let seq = null;
let currentStage = stagesC1[0]?.id;

function renderStages() {
  const ol = $('#seq-stages');
  ol.replaceChildren(...stagesC1.map((s) => {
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
  const st = stagesC1.find((s) => s.id === currentStage);
  $('#seq-stage').textContent = st ? t(st.label) : '';
  if (reduced) renderStill();
}

function setStage(id) {
  currentStage = id;
  section.dataset.stage = id;
  document.querySelectorAll('#seq-stages button').forEach((b) => {
    if (b.dataset.stage === id) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
  const st = stagesC1.find((s) => s.id === id);
  $('#seq-stage').textContent = st ? t(st.label) : '';
}

function progress() {
  const r = section.getBoundingClientRect();
  return Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
}

function jumpTo(id) {
  const top = section.offsetTop + seq.progressOf(id) * (section.offsetHeight - innerHeight);
  scrollTo({ top: Math.ceil(top) + 1, behavior: reduced ? 'auto' : 'smooth' });
}

function renderStill() {
  const box = $('#seq-still');
  box.replaceChildren(...stagesC1.map((s) => {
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

if (reduced) {
  section.classList.add('seq--still');
  $('#seq-still').hidden = false;
} else {
  seq = new Sequence($('#seq-canvas'), m, { root: ROOT, camera: 'c1', onStage: setStage });
  const onScroll = () => seq.setProgress(progress());
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll, { passive: true });
  onScroll();
}

// ---------- 3. vuelo ----------
const video = $('#flight');
const drone = (m.videos || [])[0];
if (drone) {
  video.poster = ROOT + webStill(drone.poster);
  video.src = ROOT + drone.src;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !reduced) video.play().catch(() => {});
    else video.pause();
  }, { threshold: 0.4 }).observe(video);
}

// ---------- 4. galería ----------
const galleryItems = [
  ...['k3', 'k4'].map((id) => m.stages.find((s) => s.id === id)).filter(Boolean).map((s) => ({ id: s.id, label: s.label, src: s.still })),
  ...m.cameras.filter((c) => c.id === 'c3').map((c) => ({ id: c.id, label: c.name, src: c.base })),
];
let galleryCurrent = galleryItems[0]?.id;
function renderGallery() {
  const box = $('#gallery-pills');
  box.replaceChildren(...galleryItems.map((it) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pill';
    b.role = 'tab';
    b.textContent = t(it.label);
    b.setAttribute('aria-selected', String(it.id === galleryCurrent));
    b.addEventListener('click', () => { galleryCurrent = it.id; renderGallery(); });
    return b;
  }));
  const it = galleryItems.find((i) => i.id === galleryCurrent);
  const img = $('#gallery-img');
  if (it) { img.src = ROOT + webStill(it.src); img.alt = t(it.label); }
}

applyCopy();
