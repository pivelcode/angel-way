// Motor de la secuencia por scroll de C1 (docs/02 §Motor de secuencia).
// Todo sale del manifiesto: etapas (imágenes fijas) y tramos (frames o fundido).

const FADE_LEN = 24;      // largo de scroll de un fundido, en frames
const MAX_PARALLEL = 6;   // descargas simultáneas
const MAX_DPR = 2;

export class Sequence {
  /**
   * @param {object} o
   * @param {HTMLCanvasElement} o.canvas
   * @param {HTMLElement} o.section   sección alta que da el progreso
   * @param {object} o.manifest
   * @param {(path:string)=>string} o.url
   * @param {string} o.camera
   * @param {(stageIndex:number)=>void} [o.onStage]
   */
  constructor({ canvas, section, manifest, url, camera = "c1", onStage }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.section = section;
    this.url = url;
    this.onStage = onStage;
    this.cache = new Map();     // url -> HTMLImageElement cargada
    this.pending = new Set();   // url en descarga
    this.failed = new Set();
    this.active = 0;
    this.lastKey = "";
    this.stageIdx = -1;

    const small = matchMedia("(max-width: 900px)").matches || navigator.connection?.saveData;
    const variant = small ? "mobile" : "desktop";

    this.stages = manifest.stages.filter((s) => s.camera === camera);
    const stageById = Object.fromEntries(this.stages.map((s) => [s.id, s]));
    let start = 0;
    this.segments = manifest.sequences
      .filter((q) => q.camera === camera && stageById[q.from] && stageById[q.to])
      .map((q) => {
        // Un tramo sin frames todavía se dibuja como fundido: nunca pantalla negra.
        const fade = q.transition === "crossfade" || !q.count;
        const frames = fade ? [] : Array.from({ length: q.count }, (_, i) =>
          url(q.pattern[variant].replace("%03d", String(i + 1).padStart(3, "0"))));
        const len = fade ? FADE_LEN : q.count;
        const seg = { id: q.id, from: url(stageById[q.from].still), to: url(stageById[q.to].still),
                      fromIdx: this.stages.indexOf(stageById[q.from]), fade, frames, start, len };
        start += len;
        return seg;
      });
    this.total = start;

    // posición (en frames) donde arranca cada etapa; la última, al final
    this.stagePos = this.stages.map((s, i) => {
      const seg = this.segments.find((g) => g.fromIdx === i);
      return seg ? seg.start : this.total;
    });

    this.resize = this.resize.bind(this);
    this.tick = this.tick.bind(this);
    addEventListener("resize", this.resize, { passive: true });
    addEventListener("scroll", () => this.request(), { passive: true });
    this.resize();
    this.pump();
  }

  /** progreso 0–1 de la sección */
  progress() {
    const r = this.section.getBoundingClientRect();
    const run = this.section.offsetHeight - innerHeight;
    return run > 0 ? Math.min(1, Math.max(0, -r.top / run)) : 0;
  }

  /** desplaza la página hasta la etapa i */
  scrollToStage(i, smooth = true) {
    const run = this.section.offsetHeight - innerHeight;
    const top = this.section.getBoundingClientRect().top + scrollY;
    const p = this.total ? this.stagePos[i] / this.total : 0;
    scrollTo({ top: top + p * run + 1, behavior: smooth ? "smooth" : "auto" });
  }

  resize() {
    const dpr = Math.min(devicePixelRatio || 1, MAX_DPR);
    const { clientWidth: w, clientHeight: h } = this.canvas;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.lastKey = "";
    this.request();
  }

  request() {
    if (!this.raf) this.raf = requestAnimationFrame(this.tick);
  }

  locate() {
    const pos = this.progress() * this.total;
    let seg = this.segments.find((g) => pos < g.start + g.len) || this.segments[this.segments.length - 1];
    const t = seg ? Math.min(1, Math.max(0, (pos - seg.start) / seg.len)) : 0;
    return { pos, seg, t };
  }

  tick() {
    this.raf = 0;
    const { pos, seg, t } = this.locate();
    if (!seg) return;

    // etapa actual = la última cuya posición ya pasó (con medio fundido de margen)
    let st = 0;
    this.stagePos.forEach((p, i) => { if (pos >= p - FADE_LEN / 2) st = i; });
    if (st !== this.stageIdx) { this.stageIdx = st; this.onStage?.(st); }

    if (this.current !== seg) { this.current = seg; this.pump(); }

    let key, draw;
    if (seg.fade) {
      const a = Math.round(t * 48) / 48;
      key = `${seg.id}:f${a}`;
      draw = () => this.drawMix(seg.from, seg.to, a);
    } else {
      const want = Math.round(t * (seg.frames.length - 1));
      const idx = this.nearestLoaded(seg, want);
      key = `${seg.id}:${idx}`;
      draw = idx < 0 ? () => this.drawMix(seg.from, seg.to, t) : () => this.drawImg(seg.frames[idx]);
    }
    if (key !== this.lastKey && draw() !== false) this.lastKey = key;
  }

  nearestLoaded(seg, want) {
    for (let d = 0; d < seg.frames.length; d++) {
      if (this.cache.has(seg.frames[want - d])) return want - d;
      if (this.cache.has(seg.frames[want + d])) return want + d;
    }
    return -1;
  }

  /** dibujo tipo «cover», centrado */
  cover(img, alpha = 1) {
    const { width: cw, height: ch } = this.canvas;
    const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    this.ctx.globalAlpha = alpha;
    this.ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
    this.ctx.globalAlpha = 1;
  }

  drawImg(u) {
    const img = this.cache.get(u);
    if (!img) return false;
    this.cover(img);
  }

  drawMix(a, b, t) {
    const ia = this.cache.get(a), ib = this.cache.get(b);
    if (!ia && !ib) return false;
    if (ia) this.cover(ia);
    if (ib && t > 0) this.cover(ib, ia ? t : 1);
    if (!ia || !ib) return false; // volver a pintar cuando llegue la otra
  }

  /** orden de carga: imágenes fijas y extremos, tramo actual, vecinos, resto */
  queue() {
    const out = [];
    const add = (u) => u && out.push(u);
    this.segments.forEach((g) => { add(g.from); add(g.to); });
    this.segments.forEach((g) => { add(g.frames[0]); add(g.frames[g.frames.length - 1]); });
    const ci = Math.max(0, this.segments.indexOf(this.current));
    const order = [ci, ci + 1, ci - 1, ...this.segments.map((_, i) => i)];
    for (const i of order) {
      const g = this.segments[i];
      if (!g) continue;
      // del frame más cercano al actual hacia afuera
      const mid = g === this.current ? Math.round(this.locate().t * (g.frames.length - 1)) : 0;
      for (let d = 0; d < g.frames.length; d++) { add(g.frames[mid + d]); add(g.frames[mid - d]); }
    }
    return out;
  }

  pump() {
    if (this.active >= MAX_PARALLEL) return;
    for (const u of this.queue()) {
      if (this.active >= MAX_PARALLEL) break;
      if (this.cache.has(u) || this.pending.has(u) || this.failed.has(u)) continue;
      this.load(u);
    }
  }

  load(u) {
    this.pending.add(u);
    this.active++;
    const img = new Image();
    img.decoding = "async";
    img.onload = () => { this.cache.set(u, img); this.done(u); };
    img.onerror = () => { this.failed.add(u); this.done(u); };
    img.src = u;
  }

  done(u) {
    this.pending.delete(u);
    this.active--;
    this.lastKey = "";
    this.request();
    this.pump();
  }
}
