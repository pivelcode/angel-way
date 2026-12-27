// Angel Way · fase 1. Todo sale de media/manifest.json (docs/02 §Contrato de datos).
// C-12 · una sola página en capítulos: pantalla de carga, portada, proyecto, del plano a la realidad,
// recorrido en vuelo continuo (flight.js), detalles, galería y contacto. La barra dice siempre en qué
// capítulo y en qué parada del recorrido está el usuario.
import { Sequence, webStill } from './sequence.js';
import { mountPins } from './pins.js';
import { mountFlight } from './flight.js';
import { createLens } from './lens.js';
import { loadUnits } from './units-data.js';
import { reduced, clamp, lerp, ease, damp, onFrame, scrollToY, lockScroll, stickyProgress, viewProgress } from './motion.js';

const ROOT = '../';
const $ = (sel) => document.querySelector(sel);
const isPending = (s) => /^(PENDIENTE|PENDING)/i.test(s || '');
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } },
};
const pad = (n) => String(n).padStart(2, '0');
const touch = document.documentElement.classList.contains('is-touch');

const [m, unitData] = await Promise.all([
  // ?v=2 (igual que el preload de index.html) salta la copia de 7 días que dejó la caché anterior;
  // desde entonces el manifiesto se revalida en cada visita (vercel.json)
  fetch(ROOT + 'media/manifest.json?v=2').then((r) => r.json()),
  loadUnits('3d/units.json'),
]);
// C-15 · residencias: con datos confirmados por el cliente, o con ?demo=1 (ejemplo rotulado) mientras llegan
const unitsDemo = !unitData.confirmed && new URLSearchParams(location.search).get('demo') === '1';
const hasUnits = (unitData.confirmed || unitsDemo) && Object.keys(unitData.units).length > 0;
let residences = null;
if (hasUnits) {
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = 'residences.css';
  document.head.append(css);
  document.querySelectorAll('#residencias, a[href="#residencias"]').forEach((el) => { el.hidden = false; });
}
// Textos solo locales (presentación): media/manifest.local.json no se sube a git.
// Si existe, sus claves de copy reemplazan las del manifiesto. Solo se busca en local,
// así el sitio publicado no pide un archivo que no tiene.
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
let hasContact = false;
let hasLocation = false;
let hasAmenities = false;
// C-22 · amenidades en orden; cada una sale solo si su nombre (amen.<id>.n) no empieza por PENDIENTE
const AMENITIES = ['piscina', 'cabana', 'lobby', 'patio', 'gimnasio', 'parqueadero', 'mascotas', 'carga', 'paquetes', 'acceso'];
if (LOCAL) try {
  const local = await fetch(ROOT + 'media/manifest.local.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null));
  if (local?.copy) Object.assign(m.copy, local.copy);
} catch { /* sin archivo local */ }
const saved = store.get('aw-lang');
let lang = m.languages.includes(saved) ? saved
  : m.languages.find((l) => navigator.language?.toLowerCase().startsWith(l)) || m.languages[0];
const t = (obj) => (obj ? obj[lang] ?? obj[m.languages[0]] ?? Object.values(obj)[0] : '');
const copy = (key) => t(m.copy[key]);

// Texto partido en letras para las entradas animadas (las palabras no se cortan).
function split(el, text, { italicFrom = -1 } = {}) {
  el.textContent = '';
  // el texto completo va en un span oculto a la vista: un <p> o <h2> no admite aria-label
  const sr = document.createElement('span');
  sr.textContent = text;
  sr.className = 'sr';
  el.append(sr);
  let i = 0;
  text.split(' ').forEach((word, wi) => {
    if (wi) el.append(' ');
    const w = document.createElement(wi >= italicFrom && italicFrom >= 0 ? 'em' : 'span');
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
    if (el.classList.contains('split')) { split(el, v); if (el.dataset.played) el.classList.add('play'); }
    else el.textContent = v;
    el.classList.toggle('is-pending', isPending(v));
  });
  // enlaces de la barra: el texto va dos veces (data-label) para que ruede al pasar el cursor
  document.querySelectorAll('.bar .nav a').forEach((a) => {
    const span = document.createElement('span');
    span.textContent = span.dataset.label = a.textContent.trim();
    a.replaceChildren(span);
  });
  // texto que rueda en los botones (se rehace después de cada cambio de idioma)
  document.querySelectorAll('.pill, .close__cta-t, .foot__top > span:first-child, .bar__menu-t').forEach((el) => {
    const t = el.textContent.trim();
    if (!t || el.querySelector(':scope > .roll')) return;
    const r = document.createElement('span'); r.className = 'roll';
    const i = document.createElement('span'); i.textContent = i.dataset.label = t;
    r.append(i); el.replaceChildren(r);
  });
  document.querySelectorAll('[data-copy-label]').forEach((el) => el.setAttribute('aria-label', copy(el.dataset.copyLabel)));
  document.querySelectorAll('[data-legal]').forEach((el) => { el.textContent = t(m.legal.disclaimer); });
  const other = m.languages.find((l) => l !== lang) || lang;
  $('#lang').textContent = other.toUpperCase();
  $('#lang').setAttribute('aria-label', other === 'en' ? 'Switch to English' : 'Cambiar a español');

  // Contacto: solo se muestra con un canal real (mailto:, tel: o https://). Sin canal, la sección
  // queda como cierre con la marca y sale del menú y de los capítulos: nunca un botón apagado.
  const href = copy('contact.href');
  hasContact = !isPending(href) && /^(mailto:|tel:|https:\/\/)/i.test(href || '');
  const cta = $('#contact-cta');
  if (hasContact) cta.href = href; else cta.removeAttribute('href');
  $('#contacto').classList.toggle('is-closing', !hasContact);
  $('#contacto .close__inner').hidden = !hasContact;
  document.querySelectorAll('.bar .nav a[href="#contacto"], .menu__nav a[href="#contacto"]').forEach((a) => { a.hidden = !hasContact; });
  // correo y horario: cada uno se ve solo si el cliente ya lo confirmó, en el menú y en el pie
  const real = (key) => { const v = copy(key); return hasContact && v && !isPending(v) ? v : ''; };
  const mail = real('contact.email'), hours = real('contact.hours');
  for (const a of [$('#menu-mail'), $('#foot-mail')]) { if (mail) a.href = `mailto:${mail}`; else a.removeAttribute('href'); }
  $('#menu-mail').hidden = $('.foot__col--mail').hidden = !mail;
  $('.menu__foot p').hidden = $('.foot__col--sales').hidden = !hours;
  $('.menu__foot').hidden = !mail && !hours;
  $('.foot__grid').classList.toggle('is-short', !mail && !hours);
  // C-21 · ubicación: el capítulo, sus enlaces y la línea de la portada salen solo con la ciudad confirmada
  hasLocation = !isPending(copy('location.city')) && !!copy('location.city');
  document.querySelectorAll('#ubicacion, a[href="#ubicacion"], [data-if-real]').forEach((el) => {
    el.hidden = el.matches('[data-if-real]') ? !hasLocation || isPending(copy(el.dataset.copy)) : !hasLocation;
  });

  renderHeroTitle();
  renderManifesto();
  renderFacts();
  renderStages();
  renderDetails();
  renderAmenities();
  renderGallery();
  renderMarquee();
  heroPins?.relabel();
  flight?.relabel();
  residences?.render();
  renderChapters();
  if (openSpot) openPanel(openSpot);
  const pend = Object.entries(m.copy).filter(([, v]) => isPending(t(v))).map(([k]) => k);
  if (pend.length && LOCAL) console.info(`[C-07] textos pendientes (${lang}):`, pend.join(', '));
}
$('#lang').addEventListener('click', () => {
  lang = m.languages[(m.languages.indexOf(lang) + 1) % m.languages.length];
  store.set('aw-lang', lang);
  applyCopy();
});

// ---------- 0. pantalla de carga: la planta que se dibuja ----------
// Sobre la noche, la planta en U se dibuja con la carga real (foto de portada y fuentes) y un mínimo de
// tiempo. Al llegar a 100 la piscina se enciende y se vuelve la ventana: la foto de la portada sale
// recortada a ese rectángulo y se abre a pantalla completa, idéntica a la portada que queda debajo.
// En visitas repetidas de la sesión no hay pantalla (la clase is-repeat la oculta antes de pintar).
const c2 = m.cameras.find((c) => c.id === 'c2');
const stagesC1 = m.stages.filter((s) => s.camera === 'c1');
const repeat = document.documentElement.classList.contains('is-repeat');
const MIN_MS = touch ? 1800 : 2400;
// la carga real espera como mucho esto: en una red lenta la portada entra igual y la foto termina de llegar después
const MAX_WAIT = 3500;

function landHash() {
  const stop = /^#recorrido-(\d)$/.exec(location.hash);
  const target = location.hash && document.getElementById(location.hash.slice(1));
  if (stop) scrollToY(flight.jumpTo(clamp(+stop[1] - 1, 0, flight.shots.length - 1)), { duration: 2 });
  else if (target) {
    scrollToY(target.getBoundingClientRect().top + scrollY);
    // las letras y la galería cambian el alto de la página después de llegar: se corrige mientras nadie la mueva
    let moved = false;
    for (const n of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(n, () => { moved = true; }, { passive: true, once: true });
    for (const ms of [1600, 2800, 4500]) setTimeout(() => {   // el primer desplazamiento dura 1,4 s
      const off = target.getBoundingClientRect().top;
      if (!moved && Math.abs(off) > 4) scrollToY(off + scrollY, { duration: 0.6 });
    }, ms);
  }
}
let isReady = false;
function ready() {
  if (isReady) return;
  isReady = true;
  window.__awReady = true;
  seq?.release();
  document.body.classList.remove('is-loading');
  document.body.classList.add('is-ready');
  lockScroll(false);
  replay($('#hero-h'));
  // C-16 · ?unidad=205: enlace compartido, abre la ficha al entrar
  const unit = new URLSearchParams(location.search).get('unidad');
  if (unit) residences?.open(unit);
}

async function intro() {
  const el = $('#intro');
  const heroSrc = ROOT + webStill(c2.base);
  if (repeat || reduced) {
    el.remove();
    ready();
    landHash();
    return;
  }
  lockScroll(true);
  scrollTo(0, 0);
  const parts = [...el.querySelectorAll('[data-draw]')].map((node) => ({ node, r: node.dataset.draw.split(',').map(Number) }));
  const portal = $('#intro-portal');
  portal.src = heroSrc;
  let loaded = 0;
  const waits = [
    portal.decode().catch(() => {}),
    $('#hero-img').decode?.().catch(() => {}),
    document.fonts?.ready.catch(() => {}),
  ];
  waits.forEach((w) => Promise.race([w, new Promise((r) => setTimeout(r, MAX_WAIT))]).then(() => { loaded++; }));

  const t0 = performance.now();
  let shown = 0;
  await new Promise((done) => {
    const tick = (now) => {
      const time = clamp((now - t0) / MIN_MS);
      const real = loaded / waits.length;
      shown += (Math.min(time, real) - shown) * damp(0.12, now - (tick.last || now));
      tick.last = now;
      if (Math.min(time, real) >= 1 && shown > 0.997) shown = 1;
      parts.forEach(({ node, r }) => { node.style.strokeDashoffset = (1 - ease.inOutCubic(clamp((shown - r[0]) / (r[1] - r[0])))).toFixed(4); });
      el.classList.toggle('is-axis', shown > 0.02);
      $('#intro-pct').textContent = String(Math.round(shown * 100)).padStart(3, '0');
      if (shown >= 1) done(); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  try { sessionStorage.setItem('aw-seen', '1'); } catch { /* sin almacenamiento */ }

  // la piscina se enciende…
  el.classList.add('is-lit');
  await new Promise((r) => setTimeout(r, 450));
  // …y se abre: la foto parte del rectángulo de la piscina y llena la pantalla mientras la planta se acerca
  const p = $('#intro-pool').getBoundingClientRect();
  const W = innerWidth, H = innerHeight;
  portal.style.clipPath = `inset(${p.top}px ${W - p.right}px ${H - p.bottom}px ${p.left}px)`;
  portal.style.transition = 'none';
  void portal.offsetWidth;
  el.classList.add('is-opening');
  const plan = $('#intro-plan');
  plan.style.transform = `scale(${Math.max(W / p.width, H / p.height).toFixed(2)})`;
  requestAnimationFrame(() => {
    portal.style.transition = 'clip-path 1.1s cubic-bezier(.76,0,.24,1)';
    portal.style.clipPath = 'inset(0px 0px 0px 0px)';
  });
  await new Promise((r) => setTimeout(r, 1100));
  ready();
  landHash();
  setTimeout(() => el.remove(), 700);
}

// ---------- 1. portada ----------
const heroImg = $('#hero-img');
heroImg.src = ROOT + webStill(c2.base);
heroImg.alt = t(c2.name);

function renderHeroTitle() {
  // «Angel Way» en recta y la última palabra en cursiva, en dos líneas
  const words = copy('hero.title').split(' ');
  split($('#hero-h'), words.join(' '), { italicFrom: words.length > 1 ? words.length - 1 : -1 });
  if (document.body.classList.contains('is-ready')) $('#hero-h').classList.add('play');
}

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
addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanel(); });
// «Verlo en el recorrido»: vuela hasta la parada de la fachada a la calle
$('#panel-tour').addEventListener('click', (e) => {
  e.preventDefault();
  closePanel();
  scrollToY(flight.jumpTo(+e.currentTarget.dataset.stop), { duration: 2.2 });
});
const heroPins = mountPins({ box: $('#hero-media'), img: heroImg, spots: m.hotspots.filter((h) => h.camera === 'c2'), t, onOpen: openPanel, avoid: [$('.hero__title'), $('.hero__side')] });

// ---------- 2. manifiesto ----------
function renderManifesto() {
  const el = $('#manifesto-text');
  const text = copy(el.dataset.copyWords) || copy('hero.lead');
  el.textContent = '';
  const sr = document.createElement('span');
  sr.className = 'sr';
  sr.textContent = text;
  el.append(sr);
  // palabras que llevan una foto al lado (solo lo que el texto ya nombra)
  const PICS = [
    [/^U$/, 'media/galeria/cenital-1200.webp'],
    [/^(piscina|pool)\.?$/i, 'media/galeria/patio-lobby-1200.webp'],
    [/^(buey|portholes)$/i, 'media/detalles/ojo.webp'],
    [/^(tarde|dusk)\.?$/i, 'media/c2/noche.webp'],
  ];
  text.split(' ').forEach((word, i) => {
    if (i) el.append(' ');
    const w = document.createElement('span');
    w.className = 'mw';
    w.setAttribute('aria-hidden', 'true');
    w.textContent = word;
    el.append(w);
    const pic = PICS.find(([re]) => re.test(word));
    if (pic) {
      const b = document.createElement('span');
      b.className = 'mimg';
      b.setAttribute('aria-hidden', 'true');
      b.innerHTML = `<img src="${ROOT + pic[1]}" alt="" loading="lazy" decoding="async">`;
      el.append(' ', b);
    }
  });
  el.classList.toggle('is-pending', isPending(text));
}
// ficha de datos (hechos del PDF de Baena, docs/01)
const FACTS = [1, 2, 3].filter((n) => m.copy[`facts.${n}.v`]);
function renderFacts() {
  $('#facts').replaceChildren(...FACTS.map((n, i) => {
    const li = document.createElement('li');
    li.className = 'fact';
    li.style.setProperty('--d', `${i * 0.12}s`);
    li.dataset.part = ['wing', 'all', 'eyes'][i] || 'all';
    li.tabIndex = 0;
    li.innerHTML = '<span class="fact__n"></span><span class="fact__v"></span><span class="fact__k"></span><span class="fact__d"></span>';
    li.querySelector('.fact__n').textContent = pad(i + 1);
    li.querySelector('.fact__v').textContent = copy(`facts.${n}.v`);
    li.querySelector('.fact__k').textContent = copy(`facts.${n}.k`);
    li.querySelector('.fact__d').textContent = copy(`facts.${n}.d`);
    return li;
  }));
  observeReveals();
}

// ---------- 3. secuencia ----------
const section = $('#secuencia');
const OPEN = 0.12; // primera parte del tramo: la ventana se abre hasta pantalla completa
let seq = null;
let currentStage = stagesC1[0]?.id;

function renderStages() {
  $('#seq-stages').replaceChildren(...stagesC1.map((s, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = `<span>${pad(i + 1)}</span>`;
    b.append(t(s.label));
    b.dataset.stage = s.id;
    if (s.id === currentStage) b.setAttribute('aria-current', 'step');
    b.addEventListener('click', () => jumpTo(s.id));
    li.append(b);
    return li;
  }));
  $('#seq-total').textContent = `/ ${pad(stagesC1.length)}`;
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
  $('#seq-count').textContent = pad(i + 1);
}
function stageY(id) {
  const q = OPEN + seq.progressOf(id) * (1 - OPEN);
  return section.offsetTop + q * (section.offsetHeight - innerHeight) + 2;
}
function jumpTo(id) { scrollToY(stageY(id)); }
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
if (reduced) {
  section.classList.add('seq--still');
  $('#seq-still').hidden = false;
} else {
  seq = new Sequence($('#seq-canvas'), m, { root: ROOT, camera: 'c1', onStage: (id) => setStage(id), hold: true });
}
// lente de la secuencia: vista aérea de una obra, el caso clásico del efecto maqueta
let seqLens = null, seqGl = null;
if (seq) {
  seqGl = document.createElement('canvas');
  seqGl.id = 'seq-gl';
  seqGl.setAttribute('aria-hidden', 'true');
  $('#seq-canvas').after(seqGl);
  // C-13: en el teléfono la lente (hasta 40 muestras por pixel en cada cuadro) hace que el scroll se trabe; va sin ella
  seqLens = touch ? null : createLens($('#seq-canvas'), seqGl);
  if (seqLens) $('#seq-canvas').style.visibility = 'hidden'; else seqGl.remove();
}
// el plano (k0) va sin lente; de noche (k4) las ventanas brillan
// C-13: efecto maqueta más suave; con imágenes de 1344 px un desenfoque fuerte se lee como pixelado
const SEQ_LOOK = { k0: { tilt: 0, bloom: 0, vig: .2, sat: 1, con: 1, warm: 0, ca: 0 }, k1: { tilt: .5 }, k2: { tilt: .5 }, k3: { tilt: .45, bloom: .25 }, k4: { tilt: .4, bloom: .62 } };

// ---------- 4. recorrido ----------
const flight = mountFlight({
  section: $('#recorrido'), root: ROOT, copy, isPending, split,
  onStop: (id) => { stopNow = id; updateWhere(true); },
});

// ---------- capítulos: número en cada sección y lugar actual en la barra ----------
const ALL_CHAPTERS = [
  { id: 'portada', key: 'hero.title' },
  { id: 'manifiesto', key: 'manifesto.eyebrow' },
  { id: 'secuencia', key: 'nav.sequence' },
  { id: 'recorrido', key: 'tour.tag' },
  { id: 'detalles', key: 'details.eyebrow' },
  { id: 'amenidades', key: 'amen.eyebrow' },
  { id: 'galeria', key: 'gallery.eyebrow' },
  { id: 'ubicacion', key: 'location.eyebrow' },
  { id: 'residencias', key: 'units.eyebrow' },
  { id: 'contacto', key: 'nav.contact' },
].map((c) => ({ ...c, el: document.getElementById(c.id) }));
let CHAPTERS = ALL_CHAPTERS;
let chapNow = 0, stopNow = null;
function renderChapters() {
  CHAPTERS = ALL_CHAPTERS.filter((c) => (c.id === 'contacto' ? hasContact : c.id === 'residencias' ? hasUnits : c.id === 'ubicacion' ? hasLocation : c.id === 'amenidades' ? hasAmenities : true));
  chapNow = Math.min(chapNow, CHAPTERS.length - 1);
  if (!hasContact) $('#contacto .eyebrow .chap')?.remove();
  CHAPTERS.forEach((c, i) => {
    const mn = document.querySelector(`.menu__nav a[href="#${c.id}"] .menu__n`);
    if (mn) mn.textContent = pad(i + 1);
    const eb = c.el?.querySelector('.eyebrow');
    if (!eb || i === 0) return;
    let n = eb.querySelector('.chap');
    if (!n) { n = document.createElement('span'); n.className = 'chap'; eb.prepend(n); }
    n.textContent = pad(i + 1);
  });
  updateWhere(true);
}
function updateWhere(force) {
  const c = CHAPTERS[chapNow];
  const inFlight = c.id === 'recorrido' && $('#recorrido').classList.contains('is-open');
  const sub = inFlight && stopNow ? copy(`tour.${stopNow}.n`) : '';
  const key = `${chapNow}|${sub}`;
  if (!force && key === updateWhere.last) return;
  updateWhere.last = key;
  const w = $('#where');
  w.classList.remove('is-swap'); void w.offsetWidth; w.classList.add('is-swap');
  $('#where-n').textContent = pad(chapNow + 1);
  $('#where-t').textContent = copy(c.key);
  $('#where-s').textContent = sub;
  $('#where').classList.toggle('has-sub', !!sub);
  $('#where').classList.toggle('is-home', chapNow === 0);
  document.querySelectorAll('.bar .nav a, .menu__nav a').forEach((a) => {
    if (a.getAttribute('href') === `#${c.id}`) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
  });
  moveNavLine();
}
// una sola línea bajo el enlace del capítulo actual, que se desliza de uno a otro
function moveNavLine() {
  const nav = $('.bar .nav'), line = $('.nav__line');
  const cur = nav.querySelector('a[aria-current]');
  nav.classList.toggle('has-line', !!cur && nav.offsetWidth > 0);
  if (cur) line.style.transform = `translateX(${cur.offsetLeft}px) scaleX(${cur.offsetWidth})`;
}
addEventListener('resize', moveNavLine);
document.fonts?.ready.then(moveNavLine);

// ---------- menú a pantalla completa ----------
const menu = $('#menu'), menuBtn = $('#menu-btn');
menu.querySelectorAll('.menu__nav a').forEach((a, i) => a.style.setProperty('--i', i));
// fondo del menú: una vista de cada capítulo que entra al pasar por él
const menuBg = $('#menu-bg'), menuImgs = new Map();
function menuShow(src) {
  if (!src) return;
  let img = menuImgs.get(src);
  if (!img) { img = new Image(); img.alt = ''; img.decoding = 'async'; img.src = src; menuBg.append(img); menuImgs.set(src, img); }
  menuBg.querySelectorAll('img').forEach((el) => el.classList.toggle('is-on', el === img));
}
menu.querySelectorAll('.menu__nav a').forEach((a) => {
  a.addEventListener('pointerenter', () => menuShow(a.dataset.img));
  a.addEventListener('focus', () => menuShow(a.dataset.img));
});
menu.querySelector('.menu__nav').addEventListener('pointerleave', () => {
  menuBg.querySelectorAll('img').forEach((el, i) => el.classList.toggle('is-on', i === 0));
});
function setMenu(open) {
  if (open === !menu.hidden && menu.classList.contains('is-open') === open) return;
  menuBtn.setAttribute('aria-expanded', String(open));
  document.documentElement.classList.toggle('is-menu', open);
  if (open) {
    menu.hidden = false;
    bar.classList.remove('bar--hidden'); barHidden = false;
    lockScroll(true);
    requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('is-open')));
    // cuando terminan de subir, los hovers responden sin el retraso de la entrada
    clearTimeout(setMenu.t); setMenu.t = setTimeout(() => menu.classList.add('is-ready'), 1100);
    setTimeout(() => menu.querySelector('a[aria-current]')?.focus({ preventScroll: true }) || menu.querySelector('a').focus({ preventScroll: true }), 400);
  } else {
    menu.classList.remove('is-open', 'is-ready'); clearTimeout(setMenu.t);
    lockScroll(false);
    setTimeout(() => { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 900);
  }
}
menuBtn.addEventListener('click', () => setMenu(menu.hidden || !menu.classList.contains('is-open')));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); menuBtn.focus(); } });
menu.querySelectorAll('.menu__nav a').forEach((a) => a.addEventListener('click', (e) => {
  if (!a.getAttribute('href').startsWith('#')) return;   // 3D: página aparte
  e.preventDefault();
  const el = document.querySelector(a.getAttribute('href'));
  setMenu(false);
  if (el) setTimeout(() => scrollToY(el.getBoundingClientRect().top + scrollY, { duration: 1.8 }), 350);
}));
addEventListener('resize', () => { if (innerWidth >= 1240 && !menu.hidden) setMenu(false); });

// ---------- 6. detalles ----------
const DETAILS = ['ojo', 'balcon', 'ventanal', 'piscina', 'paisaje', 'aplique'];
function renderDetails() {
  const cols = [0, 1, 2].map((k) => {
    const c = document.createElement('div');
    c.className = 'details__col';
    c.dataset.speed = ['-.06', '.1', '-.02'][k];
    return c;
  });
  DETAILS.forEach((id, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'detail';
    b.dataset.reveal = '';
    b.innerHTML = `<span class="detail__img"><img src="${ROOT}media/detalles/${id}.webp" alt="" loading="lazy" decoding="async"></span>
      <span class="detail__meta"><span class="detail__n">${pad(i + 1)}</span><strong></strong></span><span class="detail__d"></span>`;
    b.querySelector('strong').textContent = copy(`details.${id}.n`);
    b.querySelector('.detail__d').textContent = copy(`details.${id}.d`);
    b.querySelector('img').alt = copy(`details.${id}.n`);
    b.addEventListener('click', () => showImage(`${ROOT}media/detalles/${id}.webp`, copy(`details.${id}.n`)));
    cols[i % 3].append(b);
  });
  $('#details-grid').replaceChildren(...cols);
  observeReveals();
}

// ---------- C-22 · amenidades ----------
function renderAmenities() {
  const real = (key) => { const v = copy(key); return v && !isPending(v) ? v : ''; };
  const items = AMENITIES.filter((id) => real(`amen.${id}.n`));
  hasAmenities = items.length > 0;
  document.querySelectorAll('#amenidades, a[href="#amenidades"]').forEach((el) => { el.hidden = !hasAmenities; });
  $('#amen-list').replaceChildren(...items.map((id, i) => {
    const li = document.createElement('li');
    li.className = 'amen__item';
    li.dataset.reveal = '';
    li.style.setProperty('--d', `${(i % 2) * 0.1}s`);
    li.innerHTML = '<span class="amen__n"></span><strong class="amen__t"></strong><span class="amen__d"></span>';
    li.querySelector('.amen__n').textContent = pad(i + 1);
    li.querySelector('.amen__t').textContent = real(`amen.${id}.n`);
    const d = real(`amen.${id}.d`);
    if (d) li.querySelector('.amen__d').textContent = d; else li.querySelector('.amen__d').remove();
    return li;
  }));
  observeReveals();
}

// ---------- 7. franja ----------
function renderMarquee() {
  const name = copy('hero.title');
  const item = () => {
    const s = document.createElement('span');
    s.innerHTML = '<span></span><em></em><i aria-hidden="true"></i>';
    const words = name.split(' ');
    s.querySelector('span').textContent = words.slice(0, -1).join(' ') + ' ';
    s.querySelector('em').textContent = words.at(-1);
    return s;
  };
  $('#marquee').replaceChildren(...Array.from({ length: 6 }, item));
}

// ---------- 9. galería y reel ----------
// C-12 · galería: fotos editoriales generadas a partir de los renders de Baena (A-12), alternando
// horizontales y verticales, más dos fijas aprobadas. Las etiquetas van en copy: gallery.<id>.
const galleryItems = [
  ...['patio-lobby', 'esquina', 'cabana', 'cenital', 'calle-manana'].map((id) => ({ label: m.copy[`gallery.${id}`], src: `media/galeria/${id}.webp` })),
  ...m.cameras.filter((c) => c.id === 'c2').map((c) => ({ label: c.name, src: c.base })),
];
function renderGallery() {
  $('#gallery-strip').replaceChildren(...galleryItems.map((it, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gitem';
    const src = ROOT + webStill(it.src);
    const small = it.src.startsWith('media/galeria/') ? src.replace('.webp', '-1200.webp') : null;
    const set = small ? ` srcset="${small} 1200w, ${src} 2880w" sizes="(max-width: 760px) 90vw, 60vw"` : '';
    b.innerHTML = `<span class="gitem__img"><img src="${src}"${set} alt="" loading="lazy" decoding="async"></span><span class="gitem__cap"><span>${pad(i + 1)}</span></span>`;
    b.querySelector('.gitem__cap').append(t(it.label));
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
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    if (e.target.matches('.split')) { e.target.dataset.played = '1'; e.target.classList.add('play'); }
    revealer.unobserve(e.target);
  });
}, { threshold: 0.01, rootMargin: '0px 0px -6% 0px' });
function observeReveals() {
  document.querySelectorAll('[data-reveal]:not(.in), .fact:not(.in), [data-reveal-split]:not(.in)').forEach((el) => revealer.observe(el));
}

// ---------- un solo bucle para todo lo que depende del scroll ----------
const bar = $('#bar'), barProgress = $('#bar-progress');
const tones = [...document.querySelectorAll('[data-tone="light"]')];
const heroSec = $('#portada'), heroDrift = $('#hero-drift'), heroShade = $('#hero-shade');
const heroTitle = $('.hero__title'), heroSide = $('.hero__side');
const manifestoWords = () => document.querySelectorAll('#manifesto-text .mw');
const mplan = $('#mplan');
let mplanHover = false;
mplan.addEventListener('pointerover', (e) => { const f = e.target.closest('.fact'); if (!f) return; mplanHover = true; mplan.dataset.part = f.dataset.part; mplan.querySelectorAll('.fact').forEach((x) => x.classList.toggle('is-on', x === f)); });
mplan.addEventListener('pointerleave', () => { mplanHover = false; });
mplan.addEventListener('focusin', (e) => { const f = e.target.closest('.fact'); if (f) { mplanHover = true; mplan.dataset.part = f.dataset.part; } });
mplan.addEventListener('focusout', () => { mplanHover = false; });
const seqFrame = $('#seq-frame'), seqCanvas = $('#seq-canvas');
const gallery = $('#galeria'), track = $('#gallery-strip');
const marquee = $('#marquee');
let seqNow = 0, mqX = 0, barHidden = false, lastBarY = 0;
const visible = (el) => { const r = el.getBoundingClientRect(); return r.bottom > -50 && r.top < innerHeight + 50; };

onFrame(({ y, v, dt }) => {
  const vh = innerHeight;

  // barra: tono según lo que tenga debajo; se esconde al bajar y vuelve al subir
  const light = tones.some((el) => { const r = el.getBoundingClientRect(); return r.top <= 36 && r.bottom >= 36; });
  bar.classList.toggle('bar--dark', light);
  // capítulo actual: el último cuya parte de arriba ya pasó por la mitad de la pantalla
  let ch = 0;
  CHAPTERS.forEach((c, i) => { if (c.el && c.el.getBoundingClientRect().top <= vh * 0.5) ch = i; });
  if (ch !== chapNow) chapNow = ch;
  updateWhere();
  bar.classList.toggle('bar--compact', y > 40);
  barProgress.style.transform = `scaleX(${clamp(y / Math.max(1, document.documentElement.scrollHeight - vh)).toFixed(4)})`;
  if (Math.abs(y - lastBarY) > 6) {
    const hide = y > lastBarY && y > vh * 0.6 && menu.hidden;
    if (hide !== barHidden) { barHidden = hide; bar.classList.toggle('bar--hidden', hide); }
    lastBarY = y;
  }

  // 1. portada: la imagen baja más lento que la página y se oscurece cuando el manifiesto la cubre
  if (y < vh * 1.6 && !reduced) {
    const p = clamp(y / vh);
    heroDrift.style.transform = `scale(${(1 + p * 0.12).toFixed(4)})`;
    heroShade.style.opacity = (p * 0.85).toFixed(3);
    heroTitle.style.transform = heroSide.style.transform = `translate3d(0, ${(-p * vh * 0.12).toFixed(1)}px, 0)`;
    heroTitle.style.opacity = heroSide.style.opacity = (1 - p * 1.4).toFixed(3);
  }

  // 2. manifiesto: cada palabra se enciende al pasar
  const words = manifestoWords();
  if (words.length && !reduced && visible($('#manifiesto'))) {
    const r = $('#manifesto-text').getBoundingClientRect();
    const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35));
    const lit = p * words.length;
    words.forEach((w, i) => { w.style.opacity = (0.14 + 0.86 * clamp(lit - i)).toFixed(3); });
    // la foto que sigue a una palabra se abre cuando esa palabra ya se encendió
    words.forEach((w, i) => { const b = w.nextSibling?.nextSibling; if (b?.classList?.contains('mimg')) { if (lit - i > 0.6) b.classList.add('on'); } });
  }
  // la planta: el dato que está a la altura del centro de la pantalla enciende su parte (el cursor manda)
  if (visible(mplan) && !mplanHover) {
    let best = null, bd = Infinity;
    mplan.querySelectorAll('.fact').forEach((f) => { const r = f.getBoundingClientRect(); const d = Math.abs(r.top + r.height / 2 - vh * 0.55); if (d < bd) { bd = d; best = f; } });
    const on = best && bd < vh * 0.32 ? best : null;
    const part = on ? on.dataset.part : 'all';
    if (mplan.dataset.part !== part || mplan.on !== on) { mplan.on = on; mplan.dataset.part = part; mplan.querySelectorAll('.fact').forEach((f) => f.classList.toggle('is-on', f === on)); }
  }

  // 3. secuencia: la ventana se abre y luego el edificio se construye con inercia
  if (seq && visible(section)) {
    const p = stickyProgress(section);
    const open = ease.outCubic(clamp(p / OPEN));
    const inset = (1 - open);
    seqFrame.style.clipPath = `inset(${(inset * 16).toFixed(2)}% ${(inset * 24).toFixed(2)}%)`;
    section.style.setProperty('--open', open.toFixed(3));
    const target = clamp((p - OPEN) / (1 - OPEN));
    seqNow += (target - seqNow) * damp(0.16, dt);
    if (Math.abs(target - seqNow) < 0.0005) seqNow = target;
    seq.setProgress(seqNow);
    seqCanvas.style.transform = `scale(${(1.16 - 0.06 * open - 0.1 * seqNow).toFixed(4)})`;
    if (seqLens) {
      seqGl.style.transform = seqCanvas.style.transform;
      seqLens.render({ ...(SEQ_LOOK[currentStage] || {}), sharpR: seq.pxScale || 0, motion: Math.min(4, Math.abs(target - seqNow) * 150) * (innerWidth / 1500) });
    }
  }

  // 6. detalles: columnas a distinta velocidad y las fotos se doblan como papel con la velocidad
  const grid = $('#details-grid');
  if (visible(grid) && !reduced) {
    const p = viewProgress(grid) - 0.5;
    const bend = clamp(v * 0.06, -5, 5);
    grid.querySelectorAll('.details__col').forEach((c) => {
      c.style.transform = `translate3d(0, ${(p * +c.dataset.speed * vh * 2).toFixed(1)}px, 0)`;
    });
    grid.style.setProperty('--bend', `${bend.toFixed(2)}deg`);
    grid.style.setProperty('--skew', `${(bend * 0.25).toFixed(2)}deg`);
  }

  // 7. franja: corre sola y acelera con el scroll
  if (visible(marquee) && !reduced) {
    const half = marquee.scrollWidth / 2;
    mqX = (mqX - 0.6 - Math.abs(v) * 0.9) % half;
    marquee.style.transform = `translate3d(${mqX.toFixed(1)}px, 0, 0) skewX(${clamp(-v * 0.12, -8, 8).toFixed(2)}deg)`;
  }

  // 9. galería: el scroll vertical la mueve en horizontal
  if (visible(gallery) && !reduced) {
    const p = stickyProgress(gallery);
    const span = Math.max(0, track.scrollWidth - innerWidth);
    track.style.transform = `translate3d(${(-p * span).toFixed(1)}px, 0, 0)`;
    $('#gallery-rail').style.transform = `scaleX(${p.toFixed(4)})`;
    track.querySelectorAll('.gitem__img img').forEach((img) => {
      const r = img.parentElement.getBoundingClientRect();
      const c = (r.left + r.width / 2 - innerWidth / 2) / innerWidth;
      img.style.transform = `translate3d(${(-c * 8).toFixed(2)}%, 0, 0) scale(1.18)`;
      if (!touch) img.style.setProperty('--dof', `${Math.min(6, Math.max(0, Math.abs(c) - 0.28) * 9).toFixed(2)}px`);
    });
  }
});

// la galería necesita tanto alto como ancho tenga su pista
function sizeGallery() {
  if (reduced) return;
  const span = Math.max(0, track.scrollWidth - innerWidth);
  gallery.style.height = `${innerHeight + span}px`;
}
let galleryW = 0;
addEventListener('resize', () => {
  // en el teléfono, la barra del navegador cambia el alto: solo se recalcula si cambia el ancho
  if (document.documentElement.classList.contains('is-touch') && innerWidth === galleryW) return;
  galleryW = innerWidth;
  sizeGallery();
});

if (hasUnits) {
  const { mountResidences } = await import('./residences.js');
  residences = mountResidences({ root: $('#residencias'), data: unitData, demo: unitsDemo, copy, lang: () => lang, contact: () => (hasContact ? copy('contact.href') : '') });
}
applyCopy();
observeReveals();
requestAnimationFrame(sizeGallery);
document.fonts?.ready.then(sizeGallery);
// si algo falla al arrancar, la página entra igual: nunca se queda en la pantalla de carga
intro().catch((e) => { console.error(e); $('#intro')?.remove(); ready(); });

// ---------- cierre: la foto se abre desde una ventana al entrar y se desplaza un poco más lento ----------
const closeSec = $('#contacto'), closeMedia = $('#close-media');
onFrame(() => {
  const r = closeSec.getBoundingClientRect();
  if (r.top > innerHeight || r.bottom < 0) return;
  const k = clamp(1 - r.top / innerHeight);                 // 0 cuando asoma, 1 cuando llena la pantalla
  const e = ease.outCubic ? ease.outCubic(k) : k;
  closeMedia.style.setProperty('--ci', `${(12 * (1 - e)).toFixed(2)}%`);
  closeMedia.style.setProperty('--cs', (1.12 - 0.08 * e).toFixed(4));
  if (!touch) closeMedia.style.setProperty('--cy', `${(-r.top * 0.12).toFixed(1)}px`);
});
// el nombre del pie: el viewBox se ajusta a la caja del texto, así ocupa todo el ancho sin deformar las letras;
// sube cuando asoma la línea de abajo (Chrome no avisa de un elemento recortado entero con clip-path)
const footMark = $('#foot-mark');
function fitMark() {
  const bb = footMark.querySelector('text').getBBox();
  if (bb.width) footMark.setAttribute('viewBox', `${bb.x.toFixed(1)} ${(bb.y + bb.height * 0.08).toFixed(1)} ${bb.width.toFixed(1)} ${(bb.height * 0.97).toFixed(1)}`);
}
document.fonts?.ready.then(fitMark); fitMark();
new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting) { footMark.classList.add('in'); o.disconnect(); } }), { threshold: 0 }).observe($('.foot__base'));

// ---------- C-14 · modo presentación (?presentar): solo se descarga si se pide ----------
if (new URLSearchParams(location.search).has('presentar')) {
  const css = document.createElement('link');
  css.rel = 'stylesheet'; css.href = 'present.css';
  document.head.append(css);
  const topOf = (el) => el.getBoundingClientRect().top + scrollY;
  const endOf = (el) => topOf(el) + Math.max(0, el.offsetHeight - innerHeight);
  // paradas en orden: cada capítulo, cada etapa de la obra y cada parada del vuelo
  const stops = () => CHAPTERS.flatMap((c) => {
    if (c.id === 'secuencia' && seq) return stagesC1.map((s) => ({ label: t(s.label), y: stageY(s.id) }));
    if (c.id === 'recorrido') return flight.shots.map((s, i) => ({ label: copy(`tour.${s.id}.n`), y: flight.jumpTo(i) }));
    if (c.id === 'galeria' && !reduced) return [{ label: copy(c.key), y: topOf(c.el) }, { label: copy(c.key), y: endOf(c.el) }];
    if (c.id === 'residencias') return [{ label: copy(c.key), y: topOf(c.el) }];
    // un capítulo más alto que la pantalla se reparte en varias paradas, para que no quede nada sin mostrar
    const extra = Math.max(0, c.el.offsetHeight - innerHeight), n = Math.ceil(extra / (innerHeight * 0.85));
    return Array.from({ length: n + 1 }, (_, i) => ({ label: copy(c.key), y: topOf(c.el) + (n ? (extra * i) / n : 0) }));
  }).concat(hasContact ? [] : [{ label: copy('hero.title'), y: topOf($('#contacto')) }]);
  import('./present.js').then(({ mountPresent }) => mountPresent({ stops, copy }));
}

$('#to-top').addEventListener('click', () => scrollToY(0, { duration: 2.4 }));

// botones: el relleno nace donde entra el cursor y se retira hacia donde sale
const FILL = '.pill, .close__cta, .foot__top';
function fillAt(e) {
  const el = e.target.closest?.(FILL);
  if (!el) return;
  const r = el.getBoundingClientRect();
  el.style.setProperty('--mx', `${(e.clientX - r.left).toFixed(0)}px`);
  el.style.setProperty('--my', `${(e.clientY - r.top).toFixed(0)}px`);
}
addEventListener('pointerover', fillAt, { passive: true });
addEventListener('pointerout', fillAt, { passive: true });
