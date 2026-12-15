// Motor de la secuencia por scroll (docs/02 §Motor de secuencia).
// Una línea de tiempo plana: cada paso es un frame o un instante de un fundido entre dos fijas.

import { FrameStore, frameTier, tierPath, around } from './frames.js';

const CROSSFADE_STEPS = 24;
const HOLD_STEPS = 6;
const MAX_PARALLEL = 6;

const fmt = (pattern, i) => pattern.replace(/%0(\d)d/, (_, n) => String(i).padStart(+n, '0'));
export const webStill = (path) => path.replace(/\.(jpe?g|png)$/i, '.webp');

export class Sequence {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {object} manifest
   * @param {{root: string, camera: string, onStage?: (id: string) => void}} opts
   */
  constructor(canvas, manifest, { root, camera, onStage, hold }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.frac = 0;
    this.drawnFrac = -1;
    this.root = root;
    this.onStage = onStage;
    const tier = frameTier();
    const touch = document.documentElement.classList.contains('is-touch');
    this.store = new FrameStore({ keep: touch ? 8 : 12, onReady: () => this.#draw(true) });

    this.stages = manifest.stages.filter((s) => s.camera === camera);
    const stillOf = Object.fromEntries(this.stages.map((s) => [s.id, root + webStill(s.still)]));

    this.steps = [];          // {src} | {a, b, t}
    this.stageAt = [];        // índice de paso donde empieza cada etapa
    this.ranges = [];         // [inicio, fin] de cada tramo
    for (const seq of manifest.sequences.filter((s) => s.camera === camera)) {
      const start = this.steps.length;
      this.stageAt.push({ id: seq.from, step: start });
      if (seq.transition === 'crossfade' || !seq.count) {
        // la fija de origen se sostiene unos pasos antes de empezar a fundirse
        for (let i = 0; i < CROSSFADE_STEPS; i++) {
          const t = Math.max(0, (i - HOLD_STEPS) / (CROSSFADE_STEPS - 1 - HOLD_STEPS));
          this.steps.push({ a: stillOf[seq.from], b: stillOf[seq.to], t });
        }
      } else {
        for (let i = 1; i <= seq.count; i++) this.steps.push({ src: root + tierPath(fmt(seq.pattern.desktop, i), tier) });
      }
      this.ranges.push([start, this.steps.length - 1]);
    }
    const last = manifest.sequences.filter((s) => s.camera === camera).at(-1);
    this.stageAt.push({ id: last.to, step: this.steps.length - 1 });

    this.hold = !!hold;
    this.images = new Map();  // fijas: src → HTMLImageElement cargada (los frames de video van en store)
    this.dir = 1;
    this.pending = new Set();
    this.queue = [];
    this.index = -1;
    this.wanted = 0;
    this.stage = null;
    this.raf = 0;

    this.#resize();
    addEventListener('resize', () => { this.#resize(); this.#draw(true); }, { passive: true });
    this.#prioritize(0);
  }

  get length() { return this.steps.length; }

  /** Progreso de 0 a 1 → paso. Entre dos frames de video se mezcla el siguiente según la fracción (C-13). */
  setProgress(p) {
    const f = Math.min(1, Math.max(0, p)) * (this.steps.length - 1);
    const w = Math.floor(f);
    if (w !== this.wanted) this.dir = w > this.wanted ? 1 : -1;
    this.wanted = w;
    this.frac = Math.round((f - this.wanted) * 32) / 32;   // 32 niveles bastan y evitan redibujar por décimas
    if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; this.#draw(); });
  }

  /** Progreso (0–1) en el que empieza una etapa, para saltar desde la barra. */
  progressOf(stageId) {
    const hit = this.stageAt.find((s) => s.id === stageId);
    return hit ? hit.step / (this.steps.length - 1) : 0;
  }

  #resize() {
    const touch = document.documentElement.classList.contains('is-touch');
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (touch && this.canvas.width === Math.round(w * dpr)) return; // solo cambió la barra del navegador
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
  }

  // Carga: extremos de cada tramo → tramo actual → vecinos → el resto.
  #prioritize(step) {
    const srcs = (from, to) => this.steps.slice(from, to + 1).flatMap((s) => (s.src ? [s.src] : [s.a, s.b]));
    const order = [];
    for (const [a, b] of this.ranges) order.push(...srcs(a, a), ...srcs(b, b));
    const cur = this.ranges.findIndex(([a, b]) => step >= a && step <= b);
    for (const k of [cur, cur + 1, cur - 1, ...this.ranges.keys()]) {
      if (this.ranges[k]) order.push(...srcs(...this.ranges[k]));
    }
    this.queue = [...new Set(order)].filter((s) => !this.#loaded(s) && !this.pending.has(s));
    this.#pump();
  }

  // hold: no carga frames hasta release() (así la pantalla de carga no compite con la foto de portada)
  release() { this.hold = false; this.#pump(); }

  #loaded(src) { return this.images.has(src) || this.store.blobs.has(src); }
  #img(src) { return this.images.get(src) || this.store.get(src); }

  #pump() {
    if (this.hold) return;
    while (this.pending.size < MAX_PARALLEL && this.queue.length) {
      const src = this.queue.shift();
      if (this.#loaded(src) || this.pending.has(src)) continue;
      this.pending.add(src);
      if (src.includes('.avif')) {
        this.store.load(src).then(() => { this.#draw(); }).finally(() => { this.pending.delete(src); this.#pump(); });
        continue;
      }
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      img.decode().then(() => {
        this.images.set(src, img);
        if (this.#needs(this.wanted, src)) this.#draw(true);
      }, () => {}).finally(() => { this.pending.delete(src); this.#pump(); });
    }
  }

  #needs(i, src) { const s = this.steps[i]; return s.src === src || s.a === src || s.b === src || this.index !== i; }

  // Paso más cercano a i que ya tenga sus imágenes (nunca pantalla negra).
  #nearest(i) {
    const ready = (k) => { const s = this.steps[k]; return s && (s.src ? this.#img(s.src) : this.images.has(s.a) && this.images.has(s.b)); };
    for (let d = 0; d < this.steps.length; d++) {
      if (ready(i - d)) return i - d;
      if (ready(i + d)) return i + d;
    }
    return -1;
  }

  #draw(force = false) {
    const target = this.wanted;
    const prevRange = this.ranges.findIndex(([a, b]) => this.index >= a && this.index <= b);
    const range = this.ranges.findIndex(([a, b]) => target >= a && target <= b);
    if (range !== prevRange) this.#prioritize(target);

    // etapa = keyframe más cercano al paso actual
    const stage = this.stageAt.reduce((best, s) => (Math.abs(s.step - target) < Math.abs(best.step - target) ? s : best)).id;
    if (stage !== this.stage) { this.stage = stage; this.onStage?.(stage); }

    this.store.want(around(target, this.dir, this.steps.length, (k) => this.steps[k].src && this.store.has(this.steps[k].src), this.store.keep)
      .map((k) => this.steps[k].src));

    const i = this.#nearest(target);
    // mezcla con el frame siguiente solo si los dos son frames de video y ya están cargados
    const s = this.steps[i];
    const n = i === target ? this.steps[i + 1] : null;
    const mix = s?.src && n?.src && this.#img(n.src) ? this.frac : 0;
    if (i < 0 || (!force && i === this.index && mix === this.drawnFrac)) return;
    this.index = i;
    this.drawnFrac = mix;
    const { ctx, canvas } = this;
    ctx.globalAlpha = 1;
    if (s.src) {
      this.#cover(this.#img(s.src));
      if (mix > 0) { ctx.globalAlpha = mix; this.#cover(this.#img(n.src)); ctx.globalAlpha = 1; }
    } else {
      this.#cover(this.images.get(s.a));
      ctx.globalAlpha = s.t;
      this.#cover(this.images.get(s.b));
      ctx.globalAlpha = 1;
    }
    canvas.dataset.step = String(i);
  }

  #cover(img) {
    const { canvas: c, ctx } = this;
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    const scale = Math.max(c.width / iw, c.height / ih);
    this.pxScale = scale;   // px del lienzo por px de la imagen: radio de enfoque de la lente (C-13)
    const w = iw * scale;
    const h = ih * scale;
    ctx.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
  }
}
