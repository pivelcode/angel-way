// C-12 · Frames del scroll en alta resolución sin trabar la página.
// Guarda los archivos comprimidos y solo tiene descomprimidos los que están cerca del punto del scroll:
// un frame de 2304 px ocupa 12 MB abierto, y los 500 juntos no caben en memoria.

/** 'm' vertical (720 px), 'h' alta (2304 px) o 'd' (1920 px, pantallas pequeñas, tabletas o conexión lenta). */
export function frameTier() {
  if (innerWidth / innerHeight < 0.8) return 'm';
  const net = navigator.connection;
  const slow = net?.saveData || /2g|3g/.test(net?.effectiveType || '');
  const touch = document.documentElement.classList.contains('is-touch');
  return !slow && !touch && innerWidth * Math.min(devicePixelRatio || 1, 2) > 1500 ? 'h' : 'd';
}
/** Ruta de un frame (media/…/d/001.avif) en la versión pedida. v: los de teléfono se rehicieron con el mismo nombre. */
export const tierPath = (path, tier) => path.replace(/\/[dmh]\/(\d+\.avif)$/, `/${tier}/$1${tier === 'm' ? '?v=2' : ''}`);

const PARALLEL = 4;

export class FrameStore {
  /** @param {{keep?: number, onReady?: (url: string) => void}} opts keep: cuántos frames abiertos a la vez */
  constructor({ keep = 14, onReady } = {}) {
    this.keep = keep;
    this.onReady = onReady;
    this.blobs = new Map();     // url → Blob (o null si falló)
    this.loading = new Map();
    this.open = new Map();      // url → ImageBitmap | HTMLImageElement
    this.opening = new Set();
    this.list = [];
  }

  load(url) {
    if (!this.loading.has(url)) {
      this.loading.set(url, fetchBlob(url).then((b) => {
        this.blobs.set(url, b);
        this.#pump();
        return !!b;
      }));
    }
    return this.loading.get(url);
  }

  has(url) { return !!this.blobs.get(url); }
  get(url) { return this.open.get(url) || null; }

  /** Frames que hacen falta ahora, del más urgente al menos. Los demás se cierran cuando sobra alguno. */
  want(urls) {
    this.list = urls.slice(0, this.keep);
    if (this.open.size > this.keep) {
      const wanted = new Set(this.list);
      for (const [url, im] of this.open) {
        if (this.open.size <= this.keep) break;
        if (!wanted.has(url)) { im.close?.(); this.open.delete(url); }
      }
    }
    this.#pump();
  }

  #pump() {
    for (const url of this.list) {
      if (this.opening.size >= PARALLEL) return;
      const blob = this.blobs.get(url);
      if (!blob || this.open.has(url) || this.opening.has(url)) continue;
      this.opening.add(url);
      decode(blob).then((im) => { this.open.set(url, im); this.onReady?.(url); }, () => { this.blobs.set(url, null); })
        .finally(() => { this.opening.delete(url); this.#pump(); });
    }
  }
}

// C-13: un corte de red no debe dejar el frame perdido hasta recargar; se reintenta dos veces
async function fetchBlob(url) {
  for (let i = 0; i < 3; i++) {
    if (i) await new Promise((r) => setTimeout(r, 400 * i));
    try {
      const r = await fetch(url);
      if (r.ok) return await r.blob();
      if (r.status < 500) return null;
    } catch { /* sin red: se reintenta */ }
  }
  return null;
}

async function decode(blob) {
  try { return await createImageBitmap(blob); } catch { /* navegador sin AVIF en createImageBitmap */ }
  const im = new Image();
  const src = URL.createObjectURL(blob);
  im.src = src;
  try { await im.decode(); return im; } finally { URL.revokeObjectURL(src); }
}

/** Índices alrededor de i, con más frames hacia donde va el scroll. */
export function around(i, dir, n, ok, count) {
  const out = [];
  const add = (k) => { if (k >= 0 && k < n && out.length < count && ok(k)) out.push(k); };
  add(i);
  for (let d = 1; d < n && out.length < count; d++) {
    add(i + d * dir);
    if (d % 2 === 0) add(i - (d / 2) * dir);
  }
  return out;
}
