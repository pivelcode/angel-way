// C-16 · Arma el enlace de contacto con un mensaje ya escrito, según el canal que dio el cliente
// (contact.href del manifiesto). La web no guarda nada: el mensaje sale del correo o WhatsApp del visitante.

/** @returns {{kind: 'mail'|'whatsapp'|'phone'|'web', href: string} | null} null si no hay un canal real */
export function contactLink(base, { subject, text }) {
  if (/^tel:/i.test(base || '')) return { kind: 'phone', href: base };
  let u;
  try { u = new URL(base); } catch { return null; }
  // encodeURIComponent y no URLSearchParams: los programas de correo muestran «+» en vez de espacios
  const add = (params) => {
    const keep = [...u.searchParams].filter(([k]) => !(k in params));
    u.search = [...keep, ...Object.entries(params)].map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
    return u.href;
  };
  if (u.protocol === 'mailto:') return { kind: 'mail', href: add({ subject, body: text }) };
  if (u.protocol !== 'https:') return null;
  if (/^(wa\.me|(api|web)\.whatsapp\.com)$/.test(u.hostname)) return { kind: 'whatsapp', href: add({ text }) };
  return { kind: 'web', href: u.href };
}
