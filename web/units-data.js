// C-15 · Lectura de web/3d/units.json, compartida por la web y el showroom 3D.
// El archivo usa los estados en español (los escribe scripts/unidades.py); el código, en inglés.
const STATUS = { disponible: 'available', reservado: 'reserved', vendido: 'sold' };

// estado de ejemplo, fijo por id: solo para presentaciones, siempre rotulado como ejemplo
function demoStatus(id) {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const r = ((h >>> 0) % 100) / 100;
  return r < 0.55 ? 'available' : r < 0.75 ? 'reserved' : 'sold';
}
/** Estado de una unidad: available | reserved | sold | tbd */
export const statusOf = (id, d, demo) => STATUS[d?.estado] || (demo ? demoStatus(id) : 'tbd');

/** Área en la medida del idioma, con la otra al lado; '' si no se sabe. */
export function areaText(d, lang) {
  if (!d?.area_ft2 || !d?.area_m2) return '';
  const n = (v) => v.toLocaleString(lang === 'es' ? 'es-CO' : 'en-US', { maximumFractionDigits: 1 });
  const ft = `${n(d.area_ft2)} ft²`, mt = `${n(d.area_m2)} m²`;
  return lang === 'es' ? `${mt} (${ft})` : `${ft} (${mt})`;
}

const EMPTY = { confirmed: false, plan3d: false, units: {} };
/** Nunca falla: sin archivo, la web sigue como si no hubiera datos. */
export async function loadUnits(url) {
  try {
    const r = await fetch(url);
    if (!r.ok) return EMPTY;
    const j = await r.json();
    return { confirmed: j.confirmado === true, plan3d: j.confirmado === true && j.plano_3d_confirmado === true, units: j.unidades || {} };
  } catch { return EMPTY; }
}
