// C-16 · Ficha de un apartamento: datos, enlace para compartir y «Me interesa» con el mensaje ya escrito.
// Se abre desde la lista o con ?unidad=205 en la dirección.
import { contactLink } from './contact-link.js';
import { qrSvg, siteUrl } from './qr.js';

/** @param {{copy: (k: string) => string, demo: boolean, plan3d: boolean, contact: () => string}} o */
export function mountSheet({ copy, demo, plan3d, contact }) {
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const dlg = el('dialog', 'sheet');
  dlg.setAttribute('aria-labelledby', 'sheet-title');
  document.body.append(dlg);
  const setUrl = (id) => {
    const u = new URL(location.href);
    if (id) { u.searchParams.set('unidad', id); u.hash = 'residencias'; } else u.searchParams.delete('unidad');
    history.replaceState(null, '', u);
  };
  // enlace limpio: sin los parámetros de quien lo comparte (por ejemplo ?presentar)
  const shareUrl = (id, base = location.origin + location.pathname) => `${base}?unidad=${encodeURIComponent(id)}${demo ? '&demo=1' : ''}#residencias`;
  const kiosk = new URLSearchParams(location.search).get('presentar') === 'auto';
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => setUrl(null));

  /** @param {{id: string, status: string, rows: [string, string][]}} u */
  function open(u) {
    const name = `${copy('units.unit')} ${u.id}`;
    const fill = (k) => copy(k).replaceAll('{unidad}', u.id);
    const box = el('div', `sheet__box s-${u.status}`);
    const x = el('button', 'sheet__x');
    x.type = 'button';
    x.setAttribute('aria-label', copy('ui.close'));
    x.append(el('span'), el('span'));
    x.addEventListener('click', () => dlg.close());
    const h = el('h2', 'display sheet__h', name); h.id = 'sheet-title';
    const state = el('p', 'res__state'); state.append(el('span', '', copy(`units.status.${u.status}`)));
    const dl = el('dl', 'sheet__dl');
    for (const [k, v] of u.rows) { const d = el('div'); d.append(el('dt', '', k), el('dd', '', v)); dl.append(d); }
    const acts = el('div', 'sheet__acts');
    box.append(x, h, state, dl, acts);

    // vendido: no se ofrece. En el ejemplo se muestra el mensaje, pero no se le escribe a nadie
    if (u.status !== 'sold') {
      const msg = { subject: fill('units.msgSubject'), text: `${fill('units.msg')}\n${shareUrl(u.id)}` };
      if (demo) {
        const b = el('button', 'res__chip sheet__cta', copy('units.interest'));
        b.type = 'button';
        const pre = el('p', 'sheet__demo'); pre.hidden = true;
        pre.append(el('b', '', copy('units.msgDemo')), document.createTextNode(` ${fill('units.msg')}`));
        b.setAttribute('aria-expanded', 'false');
        b.addEventListener('click', () => { pre.hidden = !pre.hidden; b.setAttribute('aria-expanded', String(!pre.hidden)); });
        acts.append(b);
        box.append(pre);
      } else {
        const link = contactLink(contact(), msg);
        if (link) {
          const a = el('a', 'res__chip sheet__cta', copy(link.kind === 'phone' ? 'units.call' : 'units.interest'));
          a.href = link.href;
          if (/^https:/.test(link.href)) { a.target = '_blank'; a.rel = 'noopener'; }
          acts.append(a);
        }
      }
    }
    const share = el('button', 'res__chip', copy('units.share'));
    share.type = 'button';
    share.setAttribute('aria-live', 'polite');
    share.addEventListener('click', async () => {
      const url = shareUrl(u.id);
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        try { await navigator.share({ title: `${copy('hero.title')} · ${name}`, url }); return; }
        catch (e) { if (e.name === 'AbortError') return; }   // cerró el menú de compartir
      }
      try { await navigator.clipboard.writeText(url); share.textContent = copy('units.copied'); }
      catch { prompt(copy('units.share'), url); }              // sin permiso de portapapeles: queda a la vista para copiar
      setTimeout(() => { share.textContent = copy('units.share'); }, 2500);
    });
    acts.append(share);
    if (plan3d || demo) {
      const a = el('a', 'res__chip', copy('units.see3d'));
      a.href = `3d/?units=1&unit=${encodeURIComponent(u.id)}${demo ? '&demo=1' : ''}`;
      acts.append(a);
    }
    // C-18 · en la pantalla de sala no hay botones: el visitante se lleva el apartamento en su celular
    const qr = kiosk && u.status !== 'sold' && qrSvg(shareUrl(u.id, siteUrl()), copy('qr.unit'));
    if (qr) { const d = el('div', 'sheet__qr'); d.append(qr, el('p', '', copy('qr.unit'))); box.append(d); }
    box.append(el('p', 'sheet__note', copy(demo ? 'units.demo' : 'units.note')));
    dlg.replaceChildren(box);
    if (!dlg.open) dlg.showModal();
    setUrl(u.id);
  }
  return { open };
}
