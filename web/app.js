// Angel Way · fase 1. Lee media/manifest.json y arma las cinco secciones.
import { Sequence } from "./sequence.js";
import { mountHotspots } from "./hotspots.js";

const ROOT = new URL("../", location.href);           // la web vive en /web/
const url = (p) => new URL(p, ROOT).href;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

let M, lang;
const t = (o) => (o ? o[lang] ?? o[M.languages[0]] ?? Object.values(o)[0] : "");

function pickLang() {
  const saved = localStorage.getItem("aw-lang");
  if (saved && M.languages.includes(saved)) return saved;
  const nav = (navigator.language || "").slice(0, 2);
  return M.languages.includes(nav) ? nav : M.languages[0];
}

function applyCopy() {
  document.documentElement.lang = lang;
  $$("[data-copy]").forEach((el) => {
    const v = M.copy[el.dataset.copy];
    if (v) el.textContent = t(v);
  });
  $$("[data-legal]").forEach((el) => (el.textContent = t(M.legal.disclaimer)));
  $$(".lang .pill").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
  hotspots?.refresh();
  renderStages();
  renderGallery();
}

function mountLang() {
  const box = $(".lang");
  if (M.languages.length < 2) return;
  for (const l of M.languages) {
    const b = Object.assign(document.createElement("button"), { type: "button", className: "pill", textContent: l.toUpperCase() });
    b.dataset.lang = l;
    b.addEventListener("click", () => { lang = l; localStorage.setItem("aw-lang", l); applyCopy(); });
    box.append(b);
  }
}

// ---- 1 · Portada con puntos clicables
let hotspots;
function mountHero() {
  const spots = M.hotspots.filter((h) => h.camera === "c2");
  const src = spots[0]?.image || M.cameras.find((c) => c.id === "c2")?.base;
  const img = $("#hero-img");
  img.src = url(src);
  img.alt = t(M.cameras.find((c) => c.id === "c2")?.name);
  const panel = $("#panel");
  const close = () => {
    panel.setAttribute("aria-hidden", "true");
    $$(".hotspot.active").forEach((n) => n.classList.remove("active"));
    lastSpot?.focus();
  };
  let lastSpot;
  hotspots = mountHotspots({
    svg: $("#hotspots"), img, spots, t,
    onOpen: (s, g) => {
      lastSpot = g;
      $("#panel-title").textContent = t(s.title);
      $("#panel-body").textContent = t(s.body);
      panel.setAttribute("aria-hidden", "false");
      $(".panel-close", panel).focus();
    },
  });
  $(".panel-close").addEventListener("click", close);
  $("a", panel).addEventListener("click", () => panel.setAttribute("aria-hidden", "true"));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && panel.getAttribute("aria-hidden") === "false") close(); });
}

// ---- 2 · Del plano a la realidad
let seq;
function renderStages() {
  const ol = $(".stages");
  const stages = M.stages.filter((s) => s.camera === "c1");
  ol.style.setProperty("--n", stages.length);
  ol.replaceChildren(...stages.map((s, i) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.innerHTML = `<small>${String(i).padStart(2, "0")}</small>`;
    const lbl = document.createElement("span");
    lbl.className = "lbl";
    lbl.textContent = t(s.label);
    b.append(lbl);
    b.setAttribute("aria-label", t(s.label));
    if (seq && seq.stageIdx === i) b.setAttribute("aria-current", "step");
    b.addEventListener("click", () => seq?.scrollToStage(i, !reduced));
    li.append(b);
    return li;
  }));
  // versión sin movimiento
  const box = $(".process-static");
  box.replaceChildren(...stages.map((s, i) => {
    const f = document.createElement("figure");
    f.innerHTML = `<img loading="lazy" decoding="async" alt=""><figcaption><span></span><span class="legal"></span></figcaption>`;
    $("img", f).src = url(s.still);
    $("img", f).alt = t(s.label);
    $("span", f).textContent = `${String(i).padStart(2, "0")} · ${t(s.label)}`;
    $(".legal", f).textContent = t(M.legal.disclaimer);
    return f;
  }));
}

function mountProcess() {
  const section = $("#process");
  if (reduced) {
    section.classList.add("static");
    $(".process-static").hidden = false;
    renderStages();
    return;
  }
  seq = new Sequence({
    canvas: $("#seq"), section, manifest: M, url, camera: "c1",
    onStage: (i) => $$(".stages button").forEach((b, j) => {
      if (j === i) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    }),
  });
  renderStages();
}

// ---- 3 · Vuelo
function mountFlight() {
  const v = M.videos?.find((x) => x.camera === "c3");
  const video = $("#drone");
  if (!v) return;
  video.poster = url(v.poster);
  const note = $("#flight .note");
  let tried = false;
  video.addEventListener("error", () => { note.hidden = false; }, true);
  const io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) {
      if (!tried) { tried = true; video.src = url(v.src); }
      if (!reduced) video.play().catch(() => { note.hidden = false; });
    } else video.pause();
  }, { threshold: 0.35 });
  io.observe(video);
}

// ---- 4 · Galería: fachada (k3), noche (k4) y C3
let galleryIdx = 0;
function galleryItems() {
  const st = Object.fromEntries(M.stages.map((s) => [s.id, s]));
  const c3 = M.cameras.find((c) => c.id === "c3");
  return [st.k3 && { label: st.k3.label, src: st.k3.still },
          st.k4 && { label: st.k4.label, src: st.k4.still },
          c3 && { label: c3.name, src: c3.base }].filter(Boolean);
}
function renderGallery() {
  const items = galleryItems();
  const box = $(".gallery .pills");
  const img = $("#gallery-img");
  const show = (i) => {
    galleryIdx = i;
    img.src = url(items[i].src);
    img.alt = t(items[i].label);
    $$(".pill", box).forEach((b, j) => b.setAttribute("aria-selected", String(j === i)));
  };
  box.replaceChildren(...items.map((it, i) => {
    const b = Object.assign(document.createElement("button"), { type: "button", className: "pill", textContent: t(it.label) });
    b.setAttribute("role", "tab");
    b.addEventListener("click", () => show(i));
    return b;
  }));
  if (items.length) show(Math.min(galleryIdx, items.length - 1));
}

// ---- arranque
async function main() {
  const res = await fetch(url("media/manifest.json"), { cache: "no-cache" });
  M = await res.json();
  lang = pickLang();
  mountLang();
  mountHero();
  mountProcess();
  mountFlight();
  applyCopy();
}

main().catch((e) => {
  console.error("No se pudo cargar el manifiesto", e);
  document.body.insertAdjacentHTML("afterbegin",
    '<p style="padding:96px 24px;font:16px system-ui">No se pudo cargar media/manifest.json. Sirve la web desde la raíz del repo: <code>python3 -m http.server 8080</code> y abre /web/.</p>');
});
