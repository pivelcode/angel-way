// C-15 · Residencias: lista de unidades con filtros. Solo existe cuando el cliente confirmó los datos
// (units.json, confirmado) o con ?demo=1, que muestra estados de ejemplo y lo dice en la página.
import { statusOf, areaText } from './units-data.js';
import { mountSheet } from './unit-sheet.js';

const FIRST = 12;   // las demás salen con «Ver todas»: en el teléfono, 48 fichas son 18 pantallas
const ORDER = ['available', 'reserved', 'sold', 'tbd'];

/** @param {{root: HTMLElement, data: object, demo: boolean, copy: (k: string) => string, lang: () => string, contact: () => string}} o */
export function mountResidences({ root, data, demo, copy, lang, contact }) {
  const list = Object.entries(data.units)
    .map(([id, d]) => ({ id, d, level: d.nivel ?? null, beds: d.habitaciones ?? null, status: statusOf(id, d, demo) }))
    .sort((a, b) => a.level - b.level || a.id.localeCompare(b.id, 'es', { numeric: true }));
  const filter = { level: null, beds: null, free: false };
  let all = false;
  const uniq = (k) => [...new Set(list.map((u) => u[k]).filter((v) => v !== null))].sort((a, b) => a - b);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const $ = (s) => root.querySelector(s);
  const bedsText = (n) => (n === null ? '' : n === 0 ? copy('units.studio') : `${n} ${copy(n === 1 ? 'units.bed1' : 'units.beds')}`);
  const price = (d) => (d.precio_usd ? `US$ ${d.precio_usd.toLocaleString(lang() === 'es' ? 'es-CO' : 'en-US')}` : '');

  // columnas sin ningún dato no se muestran: una tabla llena de «Por confirmar» no ayuda a nadie
  const COLS = [
    { k: 'level', get: (u) => (u.level ? `${copy('units.level')} ${u.level}` : '') },
    { k: 'type', get: (u) => u.d.tipo || '' },
    { k: 'bedrooms', get: (u) => bedsText(u.beds) },
    { k: 'baths', get: (u) => (u.d.banos != null ? u.d.banos.toLocaleString(lang() === 'es' ? 'es-CO' : 'en-US') : '') },
    { k: 'area', get: (u) => areaText(u.d, lang()) },
    { k: 'view', get: (u) => (u.d.vista ? copy(`units.view.${u.d.vista}`) : '') },
    { k: 'price', get: (u) => price(u.d) },
  ];

  const orTbd = (c, u) => c.get(u) || copy(c.k === 'price' ? 'units.ask' : 'units.status.tbd');
  const cols = COLS.filter((c) => list.some((u) => c.get(u)));
  const sheet = mountSheet({ copy, demo, plan3d: data.plan3d, contact });
  function open(id) {
    const u = list.find((x) => x.id === id);
    if (u) sheet.open({ id: u.id, status: u.status, rows: cols.map((c) => [copy(`units.${c.k}`), orTbd(c, u)]) });
  }

  function chips(key, values, label) {
    const g = el('div', 'res__group');
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', copy(`units.${key === 'level' ? 'level' : 'bedrooms'}`));
    for (const v of [null, ...values]) {
      const b = el('button', 'res__chip', v === null ? copy('units.all') : label(v));
      b.type = 'button';
      b.dataset.f = `${key}:${v}`;
      b.setAttribute('aria-pressed', String(filter[key] === v));
      b.addEventListener('click', () => { filter[key] = v; render(b.dataset.f); });
      g.append(b);
    }
    return g;
  }

  function render(focus) {
    const shown = list.filter((u) => (filter.level === null || u.level === filter.level)
      && (filter.beds === null || u.beds === filter.beds) && (!filter.free || u.status === 'available'));

    $('.res__sum').replaceChildren(...ORDER.map((s) => [s, list.filter((u) => u.status === s).length]).filter(([, n]) => n).map(([s, n]) => {
      const li = el('li', `res__stat s-${s}`);
      li.append(el('b', '', n), el('span', '', copy(`units.status.${s}`)));
      return li;
    }));

    const levels = uniq('level'), beds = uniq('beds');
    const free = el('button', 'res__chip', copy('units.onlyFree'));
    free.type = 'button';
    free.dataset.f = 'free';
    free.setAttribute('aria-pressed', String(filter.free));
    free.addEventListener('click', () => { filter.free = !filter.free; render('free'); });
    $('.res__filters').replaceChildren(...[
      levels.length > 1 && chips('level', levels, (v) => `${copy('units.level')} ${v}`),
      beds.length > 1 && chips('beds', beds, bedsText), free].filter(Boolean));

    const table = el('table', 'res__table');
    table.append(el('caption', 'sr', copy('units.title')));
    const hr = el('tr');
    for (const k of ['unit', ...cols.map((c) => c.k), 'state']) { const th = el('th', '', copy(`units.${k}`)); th.scope = 'col'; hr.append(th); }
    const head = el('thead'); head.append(hr);
    const body = el('tbody');
    const rows = all || shown.length <= FIRST + 3 ? shown : shown.slice(0, FIRST);
    for (const u of rows) {
      const tr = el('tr', `s-${u.status}`);
      const th = el('th'); th.scope = 'row';
      const b = el('button', 'res__id', u.id);
      b.type = 'button';
      b.setAttribute('aria-label', `${u.id} · ${copy('units.details')}`);
      b.setAttribute('aria-haspopup', 'dialog');
      th.append(b);
      // toda la fila abre la ficha, menos cuando se está seleccionando texto
      tr.addEventListener('click', () => { if (String(getSelection())) return; b.focus({ preventScroll: true }); open(u.id); });
      tr.append(th);
      for (const c of cols) {
        const td = el('td', c.get(u) ? '' : 'is-tbd', orTbd(c, u));
        td.dataset.k = copy(`units.${c.k}`);
        tr.append(td);
      }
      const td = el('td', 'res__state'); td.append(el('span', '', copy(`units.status.${u.status}`)));
      tr.append(td);
      body.append(tr);
    }
    table.append(head, body);
    $('.res__list').replaceChildren(shown.length ? table : el('p', 'res__none', copy('units.none')));
    if (rows.length < shown.length) {
      const more = el('button', 'res__chip res__more', `${copy('units.showAll')} (${shown.length})`);
      more.type = 'button';
      more.addEventListener('click', () => {
        all = true;
        render();
        const next = $('.res__list').querySelectorAll('tbody tr')[FIRST];   // el foco sigue en la primera fila nueva
        if (next) { next.tabIndex = -1; next.focus({ preventScroll: true }); }
      });
      $('.res__list').append(more);
    }
    $('.res__count').textContent = `${shown.length} / ${list.length}`;
    $('.res__note').textContent = copy(demo ? 'units.demo' : 'units.note');
    root.classList.toggle('is-demo', demo);
    if (focus) root.querySelector(`[data-f="${focus}"]`)?.focus({ preventScroll: true });
  }
  return { render, open };
}
