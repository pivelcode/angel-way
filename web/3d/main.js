// Recorrido 3D del exterior de Angel Way (fase 1, modelo aproximado).
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Bag } from "./kit.js";
import { buildBuilding, LAYOUT } from "./building.js";
import { buildSite } from "./site.js";
import { P } from "./params.js";

// ---------- textos (los definitivos llegan con C-07)
const T = {
  es: {
    title: "Recorrido 3D", loading: "Armando el modelo…", close: "Cerrar",
    day: "Día", night: "Noche", tour: "▶ Recorrido", stop: "■ Detener",
    note: "Modelo ilustrativo con medidas aproximadas. No es un documento técnico.",
    hint: "Arrastra para girar · rueda o pellizco para acercar · clic derecho para mover",
    views: { aerial: "Aérea", street: "Calle", entrance: "Acceso", courtyard: "Patio", corner: "Esquina" },
    spots: {
      lobby: ["Lobby", "PENDIENTE (C-07)"], pool: ["Piscina", "PENDIENTE (C-07)"],
      cabana: ["Cabana", "Baños de la piscina. PENDIENTE (C-07)"], terraces: ["Terrazas de esquina", "PENDIENTE (C-07)"],
    },
  },
  en: {
    title: "3D tour", loading: "Building the model…", close: "Close",
    day: "Day", night: "Night", tour: "▶ Tour", stop: "■ Stop",
    note: "Illustrative model with approximate dimensions. Not a technical document.",
    hint: "Drag to orbit · scroll or pinch to zoom · right-click to pan",
    views: { aerial: "Aerial", street: "Street", entrance: "Entrance", courtyard: "Courtyard", corner: "Corner" },
    spots: {
      lobby: ["Lobby", "PENDING (C-07)"], pool: ["Pool", "PENDING (C-07)"],
      cabana: ["Cabana", "Pool restrooms. PENDING (C-07)"], terraces: ["Corner terraces", "PENDING (C-07)"],
    },
  },
};
let lang = localStorage.getItem("aw-lang") || ((navigator.language || "").startsWith("es") ? "es" : "en");
if (!T[lang]) lang = "es";
const t = () => T[lang];

// ---------- vistas: posición de cámara y punto al que mira
const { R, IN_W } = LAYOUT;
const VIEWS = {
  aerial: { pos: [86, 42, 34], target: [-4, 2, 0] },
  street: { pos: [-39, 1.8, 36], target: [-R, 6, -4] },
  entrance: { pos: [50, 2.4, 9], target: [18, 3.2, 0] },
  courtyard: { pos: [26, 1.8, 1.5], target: [IN_W, 4.5, -1] },
  corner: { pos: [54, 13, -55], target: [R - 2, 6.5, -R + 2] },
};
const TOUR = ["aerial", "entrance", "courtyard", "corner", "street", "aerial"];
const SPOTS = {
  lobby: { at: [IN_W + 1, 4.6, 0], view: "courtyard" },
  pool: { at: [P.pool.x, 1.6, P.pool.z], view: "courtyard" },
  cabana: { at: [P.cabana.x, 5, 0], view: "entrance" },
  terraces: { at: [R + 1, 9.6, -R - 1], view: "corner" },
};

// ---------- escena
const canvas = document.getElementById("view");
const small = matchMedia("(max-width: 900px)").matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 900);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const hemi = new THREE.HemisphereLight(0xd6e6f5, 0x6b6450, 1.0);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 2.6);
sun.position.set(-55, 75, 45);
sun.castShadow = true;
sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 10, far: 220 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.04;
scene.add(sun);

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
const M = {
  stucco: std(0xf2ede3, { roughness: 0.92 }),
  roof: std(0xc9c7c1, { roughness: 1 }),
  dark: std(0x26272a, { roughness: 0.55, metalness: 0.2 }),
  slot: std(0x3a3b3e),
  glass: std(0x2b3a42, { roughness: 0.06, metalness: 0.75, envMapIntensity: 1.3 }),
  glassLit: std(0x2b3a42, { roughness: 0.06, metalness: 0.75, envMapIntensity: 1.3, emissive: 0xffc27a, emissiveIntensity: 0 }),
  railGlass: std(0xc3dde3, { roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.3, depthWrite: false }),
  lamp: std(0xfff3df, { emissive: 0xffcf8f, emissiveIntensity: 0.3 }),
  wood: std(0xa7754c, { roughness: 0.7 }),
  hedge: std(0x3f6b35), flower: std(0xe6e9e0), leaf: std(0x4e7a3b), leaf2: std(0x3b6630),
  palm: std(0x5d8c3f, { side: THREE.DoubleSide }), trunk: std(0x8a7560),
  grass: std(0x7c9a59, { roughness: 1 }), lawn: std(0x6e9a4a, { roughness: 1 }),
  paver: std(0xd9d2c3, { roughness: 0.95 }), concrete: std(0xc4bfb5), asphalt: std(0x3b3d41, { roughness: 1 }),
  white: std(0xf4f2ec), canvas: std(0xf1ede4, { side: THREE.DoubleSide }),
  water: std(0x36b4d1, { roughness: 0.08, metalness: 0.1, emissive: 0x0f86a8, emissiveIntensity: 0.05 }),
};

const bag = new Bag();
buildBuilding(bag);
buildSite(bag);
const model = bag.build(M);
scene.add(model);
// solo las mallas sólidas tapan etiquetas (no el vidrio de barandas ni la vegetación)
const occluders = model.children.filter((m) => ["stucco", "roof", "dark", "glass", "glassLit"].includes(m.name));
const ray = new THREE.Raycaster();

// ---------- cielo y modo día / noche
function skyTexture(top, horizon) {
  const c = document.createElement("canvas");
  c.width = 4; c.height = 256;
  const g = c.getContext("2d");
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, top); grd.addColorStop(0.75, horizon); grd.addColorStop(1, horizon);
  g.fillStyle = grd; g.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const SKY = {
  day: { tex: skyTexture("#7fb2df", "#e7eef1"), fog: 0xdfe8ec },
  night: { tex: skyTexture("#040914", "#1c2b47"), fog: 0x16233b },
};
let night = false;
function setMode(n) {
  night = n;
  const s = n ? SKY.night : SKY.day;
  scene.background = s.tex;
  scene.fog = new THREE.Fog(s.fog, 140, 420);
  hemi.intensity = n ? 0.14 : 1.0;
  hemi.color.set(n ? 0x8ea6d8 : 0xd6e6f5);
  sun.intensity = n ? 0.25 : 2.6;
  sun.color.set(n ? 0x9fb4ff : 0xfff0d8);
  scene.environmentIntensity = n ? 0.15 : 1;
  M.glassLit.emissiveIntensity = n ? 1.6 : 0;
  M.lamp.emissiveIntensity = n ? 3 : 0.3;
  M.water.emissiveIntensity = n ? 0.9 : 0.05;
  renderer.toneMappingExposure = n ? 1.25 : 1.0;
  const b = document.getElementById("mode");
  b.textContent = n ? t().day : t().night;
  b.setAttribute("aria-pressed", String(n));
}

// ---------- cámara y controles
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 4;
controls.maxDistance = 260;
controls.maxPolarAngle = Math.PI * 0.495;
camera.position.set(...VIEWS.aerial.pos);
controls.target.set(...VIEWS.aerial.target);

let fly = null;      // { p0, p1, t0, t1, start, dur, done }
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
function flyTo(name, dur = 2600) {
  const v = VIEWS[name];
  return new Promise((done) => {
    fly = { p0: camera.position.clone(), p1: new THREE.Vector3(...v.pos),
            t0: controls.target.clone(), t1: new THREE.Vector3(...v.target),
            start: performance.now(), dur: matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : dur, done };
    setCurrent(name);
  });
}

let touring = false;
async function tour() {
  touring = true; renderNav(); closeCard();
  for (const name of TOUR) {
    if (!touring) break;
    await flyTo(name, 3400);
    if (!touring) break;
    await new Promise((r) => setTimeout(r, 1600));
  }
  touring = false; renderNav();
}
const stopTour = () => { if (touring) { touring = false; fly = null; renderNav(); } };
canvas.addEventListener("pointerdown", stopTour);
canvas.addEventListener("wheel", stopTour, { passive: true });

// ---------- interfaz
const nav = document.querySelector(".views");
let current = "aerial";
function setCurrent(n) { current = n; nav.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-current", String(b.dataset.view === n))); }
function renderNav() {
  nav.replaceChildren();
  for (const name of Object.keys(VIEWS)) {
    const b = Object.assign(document.createElement("button"), { type: "button", className: "pill", textContent: t().views[name] });
    b.dataset.view = name;
    b.addEventListener("click", () => { stopTour(); closeCard(); flyTo(name); });
    nav.append(b);
  }
  const p = Object.assign(document.createElement("button"), { type: "button", className: "pill play", textContent: touring ? t().stop : t().tour });
  p.addEventListener("click", () => (touring ? stopTour() : tour()));
  nav.append(p);
  setCurrent(current);
}

const labelBox = document.getElementById("labels");
const labels = Object.entries(SPOTS).map(([id, s]) => {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "label";
  el.innerHTML = "<span></span><i></i>";
  el.addEventListener("click", () => { stopTour(); flyTo(s.view); openCard(id); });
  labelBox.append(el);
  return { id, el, p: new THREE.Vector3(...s.at) };
});

const card = document.getElementById("card");
function openCard(id) {
  const [title, body] = t().spots[id];
  document.getElementById("card-title").textContent = title;
  document.getElementById("card-body").textContent = body;
  card.setAttribute("aria-hidden", "false");
}
function closeCard() { card.setAttribute("aria-hidden", "true"); }  // también al cambiar de vista (C-06)
card.querySelector(".close").addEventListener("click", closeCard);
addEventListener("keydown", (e) => { if (e.key === "Escape") closeCard(); });

function applyText() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-t]").forEach((el) => (el.textContent = t()[el.dataset.t]));
  labels.forEach((l) => (l.el.querySelector("span").textContent = t().spots[l.id][0]));
  document.querySelectorAll(".lang .pill").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
  setMode(night);
  renderNav();
}
for (const l of Object.keys(T)) {
  const b = Object.assign(document.createElement("button"), { type: "button", className: "pill", textContent: l.toUpperCase() });
  b.dataset.lang = l;
  b.addEventListener("click", () => { lang = l; localStorage.setItem("aw-lang", l); applyText(); });
  document.querySelector(".lang").append(b);
}
document.getElementById("mode").addEventListener("click", () => setMode(!night));

// ---------- bucle
const v3 = new THREE.Vector3();
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w < h ? 60 : 42;           // en vertical se abre el lente
  camera.updateProjectionMatrix();
}
addEventListener("resize", resize);
resize();

// ¿hay edificio entre la cámara y la etiqueta? Se revisa cada 300 ms, no en cada cuadro.
let lastOcc = 0;
function checkOcclusion(now) {
  if (now - lastOcc < 300) return;
  lastOcc = now;
  for (const l of labels) {
    const dir = l.p.clone().sub(camera.position);
    const dist = dir.length();
    ray.set(camera.position, dir.normalize());
    ray.far = dist - 0.8;
    l.hiddenBy = ray.intersectObjects(occluders, false).length > 0;
  }
}

function placeLabels() {
  const w = innerWidth, h = innerHeight;
  for (const l of labels) {
    v3.copy(l.p).project(camera);
    const behind = v3.z > 1;
    const d = camera.position.distanceTo(l.p);
    l.el.hidden = behind || l.hiddenBy || d > 200 || d < 6;
    if (!l.el.hidden) l.el.style.transform = `translate(${(v3.x * 0.5 + 0.5) * w}px, ${(-v3.y * 0.5 + 0.5) * h}px) translate(-50%, -100%)`;
  }
}

renderer.setAnimationLoop((now) => {
  if (fly) {
    const k = Math.min(1, (now - fly.start) / fly.dur), e = ease(k);
    camera.position.lerpVectors(fly.p0, fly.p1, e);
    controls.target.lerpVectors(fly.t0, fly.t1, e);
    if (k >= 1) { const done = fly.done; fly = null; done(); }
  }
  controls.update();
  renderer.render(scene, camera);
  checkOcclusion(now);
  placeLabels();
});

applyText();
const params = new URLSearchParams(location.search);
if (params.get("mode") === "night") setMode(true);
if (params.get("view") in VIEWS) { const v = VIEWS[params.get("view")]; camera.position.set(...v.pos); controls.target.set(...v.target); setCurrent(params.get("view")); }
requestAnimationFrame(() => document.getElementById("loading").classList.add("done"));
window.__aw = { scene, camera, controls, flyTo, setMode };   // para depurar y QA
