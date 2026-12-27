// C-17 · Folleto en PDF. Usa los mismos textos, imágenes y unidades de la web: si cambian allá, cambian aquí.
// No lee media/manifest.local.json a propósito: un PDF circula, y el contacto local es solo para presentar.
import { loadUnits, statusOf, areaText } from '../units-data.js';
import { contactLink } from '../contact-link.js';
import { qrSvg } from '../qr.js';

const ROOT = '../../';
const ROWS = 18;                       // unidades por página
const [m, data] = await Promise.all([
  fetch(ROOT + 'media/manifest.json?v=2').then((r) => r.json()),
  loadUnits('../3d/units.json'),
]);
const q = new URLSearchParams(location.search).get('lang');
const lang = m.languages.includes(q) ? q : (navigator.language || '').startsWith('es') ? 'es' : 'en';
const copy = (k) => m.copy[k]?.[lang] ?? '';
const real = (k) => { const v = copy(k); return v && !/^(PENDIENTE|PENDING)/i.test(v) ? v : ''; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const c = (k) => esc(copy(k));
const loc = lang === 'es' ? 'es-CO' : 'en-US';
document.documentElement.lang = lang;
document.title = `Angel Way Apartments · ${copy('book.title')}`;

// las fotos se pasan a JPEG del tamaño que necesitan: el PDF guarda el WebP sin comprimir y pesaría diez veces más
const img = (src, max, alt = '') => `<img data-src="${ROOT}media/${src}" data-max="${max}" alt="${esc(alt)}">`;
const legal = esc(m.legal.disclaimer[lang]);
const foot = `<p class="legal-l">${legal} ${c('foot.design.k')}: Baena Architecture.</p>`;
const page = (cls, html) => `<section class="p ${cls}">${html}</section>`;
const stage = (id) => esc(m.stages.find((s) => s.id === id).label[lang]);

const [first, ...rest] = copy('hero.title').split(' ').reverse();
const pages = [
  page('cover p--dark', `${img('c2/noche.webp', 1920)}<div class="shade"></div>
    <h1>${esc(rest.reverse().join(' '))} <em>${esc(first)}</em></h1><p class="lead">${c('hero.lead')}</p>${real('location.city') ? `<p class="where">${esc(real('location.city'))}</p>` : ''}${foot}`),

  page('proj', `<div class="fig">${img('galeria/calle-manana.webp', 2200, copy('gallery.calle-manana'))}</div>
    <div class="txt"><p>${c('manifesto.text')}</p></div>
    <ul>${[1, 2, 3].map((n) => `<li>${n === 3 ? '<i></i>' : `<b>${c(`facts.${n}.v`)}</b>`}<div><strong>${c(`facts.${n}.k`)}</strong><span>${c(`facts.${n}.d`)}</span></div></li>`).join('')}</ul>
    <p class="legal-l" style="left:684px">${legal}</p>`),

  page('full p--dark', `${img('galeria/patio-lobby.webp', 2048)}<div class="shade"></div>
    <div class="cap"><h2>${c('tour.patio.n')}</h2><p>${c('tour.patio.d')}</p></div>${foot}`),

  page('arq', `<h2>${c('details.title')}</h2><div class="grid">${['ojo', 'balcon', 'ventanal', 'piscina', 'paisaje', 'aplique'].map((d) =>
    `<div><div class="fig">${img(`detalles/${d}.webp`, 900)}</div><h3>${c(`details.${d}.n`)}</h3><p>${c(`details.${d}.d`)}</p></div>`).join('')}</div>${foot}`),

  page('obra', `<h2>${c('nav.sequence')}</h2>
    <div class="fig fig--a">${img('c1/k0.webp', 1400)}</div><p class="t" style="left:64px;top:470px">${stage('k0')}</p>
    <div class="fig fig--b">${img('c1/k4.webp', 1400)}</div><p class="t" style="left:650px;top:470px">${stage('k4')}</p>
    <div class="row">${['k1', 'k2', 'k3'].map((k) => `<div><div class="fig">${img(`c1/${k}.webp`, 900)}</div><p class="t">${stage(k)}</p></div>`).join('')}</div>${foot}`),

  page('gal p--dark', `<div class="fig fig--a">${img('galeria/esquina.webp', 1500)}<p>${c('gallery.esquina')}</p></div>
    <div class="fig fig--b">${img('galeria/cabana.webp', 1300)}<p>${c('gallery.cabana')}</p></div>
    <div class="fig fig--c">${img('galeria/cenital.webp', 1300)}<p>${c('gallery.cenital')}</p></div>${foot}`),
];

// residencias: solo con unidades confirmadas por el cliente; aquí no hay modo de ejemplo, porque el PDF sale de la web
if (data.confirmed) {
  const units = Object.entries(data.units).sort((a, b) => a[1].nivel - b[1].nivel || a[0].localeCompare(b[0], 'es', { numeric: true }));
  const cols = [
    ['level', (d) => d.nivel],
    ['type', (d) => d.tipo],
    ['bedrooms', (d) => (d.habitaciones === 0 ? copy('units.studio') : d.habitaciones)],
    ['baths', (d) => d.banos?.toLocaleString(loc)],
    ['area', (d) => areaText(d, lang)],
    ['view', (d) => d.vista && copy(`units.view.${d.vista}`)],
    ['price', (d) => d.precio_usd && `US$ ${d.precio_usd.toLocaleString(loc)}`],
  ].filter(([, get]) => units.some(([, d]) => (get(d) ?? '') !== ''));
  const date = new Date().toLocaleDateString(loc, { year: 'numeric', month: 'long', day: 'numeric' });
  for (let i = 0; i < units.length; i += ROWS) {
    pages.push(page('res', `<h2>${c('units.eyebrow')}</h2><table><thead><tr>${['unit', ...cols.map(([k]) => k), 'state'].map((k) => `<th>${c(`units.${k}`)}</th>`).join('')}</tr></thead><tbody>${
      units.slice(i, i + ROWS).map(([id, d]) => {
        const s = statusOf(id, d, false);
        return `<tr class="s-${s}"><td>${esc(id)}</td>${cols.map(([k, get]) => `<td>${esc((get(d) ?? '') === '' ? copy(k === 'price' ? 'units.ask' : 'units.status.tbd') : get(d))}</td>`).join('')}<td><span class="dot"></span>${c(`units.status.${s}`)}</td></tr>`;
      }).join('')}</tbody></table><p class="legal-l">${c('book.asOf')} ${esc(date)}. ${c('units.note')}</p>`));
  }
}

// cierre: con el canal real del cliente, o solo con la dirección de la web mientras llega
const site = document.querySelector('link[rel=canonical]').href;
const link = contactLink(real('contact.href'), { subject: copy('hero.title'), text: copy('book.msg') });
const mail = real('contact.email'), hours = real('contact.hours');
const shown = link && (link.kind === 'mail' ? decodeURIComponent(new URL(link.href).pathname) : link.kind === 'phone' ? link.href.slice(4)
  : link.kind === 'whatsapp' ? `WhatsApp ${(new URL(link.href).pathname.match(/\d+/) || [new URL(link.href).searchParams.get('phone') || ''])[0].replace(/^(?=\d)/, '+')}` : new URL(link.href).hostname);
pages.push(page('end p--dark', `${img('c3/base.webp', 1920)}<div class="shade"></div>
  <div class="cap"><h2>${link ? c('contact.title') : c('hero.title')}</h2><div class="way"><div class="qr"></div>
  ${link ? `<strong><a href="${esc(link.href)}">${esc(shown)}</a></strong>` : ''}${mail && link?.kind !== 'mail' ? `<strong>${esc(mail)}</strong>` : ''}${hours ? `<p>${esc(hours)}</p>` : ''}
  <p><a href="${esc(site)}">${esc(site.replace(/^https:\/\/|\/$/g, ''))}</a></p></div></div>${foot}`));

const host = document.getElementById('pages');
host.innerHTML = pages.join('');
host.querySelector('.qr').append(qrSvg(site, copy('qr.site')) || '');   // para quien lo recibe impreso
host.querySelectorAll('.p:not(.cover)').forEach((p, i, all) => { const n = document.createElement('p'); n.className = 'num'; n.textContent = `${i + 2} / ${all.length + 1}`; p.append(n); });

// se espera con load y no con decode(), que en una pestaña de fondo puede no terminar
const loaded = (el, src) => new Promise((ok, bad) => { el.onload = ok; el.onerror = () => bad(new Error(src)); el.src = src; });
async function toJpeg(el) {
  await loaded(el, el.dataset.src);      // la foto se ve de una vez; después se cambia por su JPEG
  const k = Math.min(1, el.dataset.max / el.naturalWidth);
  const cv = document.createElement('canvas');
  cv.width = Math.round(el.naturalWidth * k); cv.height = Math.round(el.naturalHeight * k);
  const g = cv.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(el, 0, 0, cv.width, cv.height);
  const blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.84));
  await loaded(el, URL.createObjectURL(blob));
}
const fit = () => document.documentElement.style.setProperty('--fit', Math.min(1, (document.documentElement.clientWidth - 24) / 1280));
fit(); addEventListener('resize', fit);
const res = await Promise.allSettled([...host.querySelectorAll('img')].map(toJpeg));
await document.fonts.ready;
const failed = res.filter((r) => r.status === 'rejected').length;

const save = document.getElementById('save'), other = document.getElementById('lang');
save.textContent = copy('book.save');
save.addEventListener('click', () => print());
const next = m.languages.find((l) => l !== lang);
other.textContent = next.toUpperCase();
other.href = `?lang=${next}`;
document.querySelector('.tools').hidden = false;
document.documentElement.dataset.ready = failed ? `faltan ${failed} imágenes` : 'si';   // lo espera scripts/folleto.mjs
