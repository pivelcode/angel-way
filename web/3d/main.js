// Recorrido 3D del exterior de Angel Way (fase 1, modelo aproximado).
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { makeSky } from "./sky.js";
import { makeNatureTextures, natureMaterials } from "./nature.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { Bag, rng } from "./kit.js";
import { buildBuilding, LAYOUT } from "./building.js";
import { buildSurroundings, buildLandscape } from "./site.js";
import * as K from "./construction.js";
import { makeTextures } from "./textures.js";
import { P } from "./params.js";
let UNITS = { active: false, render() {} };   // modo apartamentos; se monta al final, después de cargar units.json
let bloom = null;     // brillo de las luces de noche (solo computador)
import { mountUnits } from "./units.js";
import { loadUnits } from "../units-data.js";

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
    unitsBtn: "Apartamentos",
    units: {
      title: "Apartamentos", levelN: (n) => `Nivel ${n}`, exit: "Volver al recorrido", unit: "Apto",
      pick: "Elige un apartamento", preview: "Vista previa", backToPlan: "Volver a la planta", tbd: "Por confirmar",
      status: { available: "Disponible", reserved: "Reservado", sold: "Vendido", tbd: "Por confirmar" },
      sides: { north: "Exterior norte", south: "Exterior sur", patio: "Patio y piscina", pool: "Frente a la piscina", street: "Calle" },
      f: { type: "Tipo", view: "Vista", area: "Área", beds: "Habitaciones" },
      corner: "Esquina con balcón envolvente", poolFront: "Frente al patio", standard: "Con balcón de vidrio",
      note: "Distribución ilustrativa: las unidades reales salen de las plantas del proyecto.",
      noteReal: "Modelo ilustrativo. La disponibilidad y las áreas pueden cambiar sin previo aviso.",
      demoNote: "Disponibilidad de ejemplo para la presentación.",
    },
    build: "Obra", play: "▶ Ver la obra",
    buildNote: "Proceso ilustrativo: las etapas reales las define la constructora.",
    stages: [
      ["Lote", "El terreno cercado, con caseta de obra y el replanteo de la U con estacas e hilos."],
      ["Cimientos", "Placa de piso, arranques de columnas y la excavación de la piscina."],
      ["Estructura", "Columnas, losas y núcleos de escaleras de los tres niveles, con la grúa torre."],
      ["Fachada", "Muros cerrados, vanos listos para la ventanería y andamios por fuera."],
      ["Terminado", "Ventanería, balcones de vidrio, piscina, cabana y paisajismo."],
    ],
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
    unitsBtn: "Residences",
    units: {
      title: "Residences", levelN: (n) => `Level ${n}`, exit: "Back to the tour", unit: "Unit",
      pick: "Choose a residence", preview: "Preview", backToPlan: "Back to the plan", tbd: "To be confirmed",
      status: { available: "Available", reserved: "Reserved", sold: "Sold", tbd: "To be confirmed" },
      sides: { north: "North exterior", south: "South exterior", patio: "Courtyard and pool", pool: "Facing the pool", street: "Street" },
      f: { type: "Type", view: "View", area: "Area", beds: "Bedrooms" },
      corner: "Corner with wraparound balcony", poolFront: "Facing the courtyard", standard: "With glass balcony",
      note: "Illustrative layout: the actual units come from the project floor plans.",
      noteReal: "Illustrative model. Availability and areas are subject to change without notice.",
      demoNote: "Sample availability for the presentation.",
    },
    build: "Construction", play: "▶ Play build",
    buildNote: "Illustrative process: the actual phases are set by the builder.",
    stages: [
      ["Site", "The fenced lot, with the site office and the U staked out with pegs and string."],
      ["Foundations", "Ground slab, column starter bars and the pool excavation."],
      ["Structure", "Columns, slabs and stair cores on all three levels, with the tower crane."],
      ["Envelope", "Walls closed, openings ready for glazing and scaffolding outside."],
      ["Complete", "Glazing, glass balconies, pool, cabana and landscaping."],
    ],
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
renderer.toneMapping = THREE.AgXToneMapping;     // AgX: blancos que no se queman y color de foto
renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 900);
const pmrem = new THREE.PMREMGenerator(renderer);
const roomEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const hemi = new THREE.HemisphereLight(0xcfe0f2, 0x6f6a55, 0.55);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffeed6, 3.8);
sun.position.set(-55, 62, 48);

// cielo de día con nubes; también da los reflejos del vidrio y del agua
const sky = makeSky(sun.position);
scene.add(sky);
const skyScene = new THREE.Scene();
skyScene.add(new THREE.Mesh(sky.geometry, sky.material));
const skyEnv = pmrem.fromScene(skyScene, 0).texture;
sun.castShadow = true;
sun.shadow.mapSize.set(small ? 2048 : 4096, small ? 2048 : 4096);
Object.assign(sun.shadow.camera, { left: -72, right: 72, top: 72, bottom: -72, near: 10, far: 240 });
sun.shadow.bias = -0.0003;
sun.shadow.normalBias = 0.035;
scene.add(sun);

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
const TX = makeTextures();
const M = {
  stucco: std(0xffffff, { roughness: 0.9, map: TX.stucco, normalMap: TX.stuccoN, normalScale: new THREE.Vector2(0.35, 0.35) }),
  roof: std(0xf2f0ea, { roughness: 0.95, map: TX.roof }),
  dark: std(0x2b2520, { roughness: 0.36, metalness: 0.65 }),            // aluminio anodizado bronce
  slot: std(0x2f2a25, { roughness: 0.6 }),
  // vidrio: refleja el cielo y deja ver un interior cálido (de día apenas; de noche es la luz de la casa)
  glass: std(0x2a3945, { roughness: 0.03, metalness: 0.9, envMapIntensity: 1.3, emissive: 0xffe4bf, emissiveMap: TX.interior, emissiveIntensity: 0.02 }),
  glassLit: std(0x2a3945, { roughness: 0.03, metalness: 0.9, envMapIntensity: 1.3, emissive: 0xffe4bf, emissiveMap: TX.interior, emissiveIntensity: 0.02 }),
  railGlass: std(0xbfd9de, { roughness: 0.02, metalness: 0.5, envMapIntensity: 1.5, transparent: true, opacity: 0.22, depthWrite: false }),
  lamp: std(0xfff3df, { emissive: 0xffcf8f, emissiveIntensity: 0.3 }),
  wood: std(0xffffff, { roughness: 0.7, map: TX.wood }),
  hedge: std(0x3f6b35), flower: std(0xe6e9e0), leaf: std(0x4e7a3b), leaf2: std(0x3b6630),
  palm: std(0x5d8c3f, { side: THREE.DoubleSide }), trunk: std(0x8a7560),
  grass: macro(std(0xffffff, { roughness: 1, map: TX.grass }), 0.045, 0.22), lawn: macro(std(0xffffff, { roughness: 0.95, map: TX.lawn }), 0.08, 0.1),
  paver: std(0xffffff, { roughness: 0.72, map: TX.paver, normalMap: TX.paverN, normalScale: new THREE.Vector2(0.6, 0.6) }),
  concrete: std(0xffffff, { roughness: 0.9, map: TX.concrete }),
  asphalt: std(0xffffff, { roughness: 1, map: TX.asphalt }),
  white: std(0xf3f0ea, { roughness: 0.6 }), canvas: std(0xebe3d3, { side: THREE.DoubleSide, roughness: 0.95 }),
  water: std(0x1ea6c6, { roughness: 0.02, metalness: 0.1, envMapIntensity: 1.0, normalMap: TX.waterN, normalScale: new THREE.Vector2(0.25, 0.25), emissive: 0x0aa3c2, emissiveIntensity: 0.3 }),
  // obra
  dirt: std(0xffffff, { roughness: 1, map: TX.dirt }), gravel: std(0xa39a8c, { roughness: 1, map: TX.roof }),
  pit: std(0x6e5238, { roughness: 1 }), shell: std(0xb3aea4, { roughness: 0.95 }),
  rebar: std(0x5a4a3c, { roughness: 0.6, metalness: 0.5 }), string: std(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.2 }),
  metal: std(0x9aa0a6, { roughness: 0.45, metalness: 0.7 }), plank: std(0xb48a58, { roughness: 0.9 }),
  safety: std(0xff7a1a, { roughness: 0.6 }), crane: std(0xf2b705, { roughness: 0.5, metalness: 0.3 }),
  cab: std(0xeeeeea, { roughness: 0.6 }), container: std(0x2f6fa3, { roughness: 0.7, metalness: 0.2 }),
  fence: std(0x22392c, { roughness: 1, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }),
  opening: std(0x3b3e42, { roughness: 0.95 }),
  mulch: std(0x4a3526, { roughness: 1 }),
  cushion: std(0xe4dccd, { roughness: 0.95 }),
  ...natureMaterials(makeNatureTextures(rng(11))),
};

/** variación de color a escala de metros (manchas más secas o más verdes): el césped deja de ser un mosaico */
function macro(mat, scale, amt) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vMacro;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvMacro = (modelMatrix * vec4(transformed, 1.0)).xz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
varying vec2 vMacro;
float mHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float mNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mHash(i), mHash(i + vec2(1, 0)), f.x), mix(mHash(i + vec2(0, 1)), mHash(i + vec2(1, 1)), f.x), f.y); }`)
      .replace("#include <map_fragment>", `#include <map_fragment>
float mn = mNoise(vMacro * ${scale.toFixed(4)}) * 0.6 + mNoise(vMacro * ${(scale * 3.7).toFixed(4)}) * 0.4;
diffuseColor.rgb *= mix(${(1 - amt).toFixed(3)}, ${(1 + amt * 0.5).toFixed(3)}, mn);
float dry = smoothstep(0.62, 0.9, mNoise(vMacro * ${(scale * 0.45).toFixed(4)} + 7.0));
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.12, 1.02, 0.72), dry * ${(amt * 2.2).toFixed(3)});`);
  };
  mat.customProgramCacheKey = () => `macro${scale}${amt}`;
  return mat;
}

// cada parte del modelo es un grupo aparte, para mostrarlo según la etapa de obra
const part = (fill) => { const b = new Bag(); fill(b); const g = b.build(M); scene.add(g); return g; };
const G = {
  surroundings: part(buildSurroundings),
  building: part(buildBuilding),
  landscape: part(buildLandscape),
  lot: part(K.buildLot),
  stakes: part(K.buildStakes),
  foundation: part(K.buildFoundation),
  rebar: part(K.buildRebar),
  pit: part(K.buildPoolPit),
  shell: part(K.buildPoolShell),
  levels: [0, 1, 2].map((i) => part((b) => K.buildLevel(b, i))),
  scaffold: part(K.buildScaffold),
  craneMast: part(K.buildCraneMast),
  craneTop: part(K.buildCraneTop),
};
G.craneTop.position.set(K.CRANE.x, K.CRANE.h, K.CRANE.z);
// ---------- showroom (A-13): la misma geometría, con la oclusión horneada en Blender
// models/angel-way.glb sale de scripts/3d/build.sh (docs/06-showroom-3d.md). Cada malla se llama como su
// material; se cambia la geometría de la malla del mismo nombre (que trae las UV de luz) y se le pone
// una copia de su material con el aoMap. Si el archivo no carga, queda el modelo de siempre.
const baked = [];
// meshopt guarda posiciones, normales y UV como enteros normalizados; para transformarlos hay que volverlos float
function toFloat(geo) {
  for (const [name, a] of Object.entries(geo.attributes)) {
    if (a.array instanceof Float32Array) continue;
    const f = new Float32Array(a.count * a.itemSize);
    const get = ["getX", "getY", "getZ", "getW"];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) f[i * a.itemSize + k] = a[get[k]](i);
    geo.setAttribute(name, new THREE.BufferAttribute(f, a.itemSize));
  }
  return geo;
}                 // [material de main.js, su copia con aoMap]
async function loadShowroom() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const small = matchMedia("(max-width: 900px), (pointer: coarse)").matches;
  const gltf = await loader.loadAsync(small ? "models/angel-way-m.glb" : "models/angel-way.glb");
  gltf.scene.updateMatrixWorld(true);
  for (const group of ["building", "landscape"]) {
    const src = gltf.scene.getObjectByName(group);
    if (!src) continue;
    src.traverse((o) => {
      const ao = o.isMesh && o.material.aoMap;
      if (!ao) return;
      const key = o.name.replace(/\d+$/, "");             // «dark001» → «dark» (el cargador quita el punto)
      const dst = G[group].children.find((m) => m.name === key);
      if (!dst || !M[key]) return;
      const mat = M[key].clone();
      mat.onBeforeCompile = M[key].onBeforeCompile;           // clone() no copia el shader propio (césped)
      if (M[key].customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey) mat.customProgramCacheKey = M[key].customProgramCacheKey;
      mat.aoMap = ao;
      mat.aoMapIntensity = 1;
      baked.push([M[key], mat]);
      dst.geometry.dispose();
      dst.geometry = toFloat(o.geometry).applyMatrix4(o.matrixWorld);  // el nodo trae escala y posición
      dst.material = mat;
      dst.userData.mat = mat;
    });
  }
  setMode(night);
  setStage(stage, false);
}

// solo las mallas sólidas tapan etiquetas (no el vidrio de barandas ni la vegetación)
const occluders = G.building.children.filter((m) => ["stucco", "roof", "dark", "glass", "glassLit"].includes(m.name));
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
  scene.background = n ? s.tex : null;
  sky.visible = !n;
  scene.environment = n ? roomEnv : skyEnv;
  scene.fog = new THREE.Fog(n ? s.fog : 0xa9c0d6, 260, 1100);
  hemi.intensity = n ? 0.14 : 0.55;
  hemi.color.set(n ? 0x8ea6d8 : 0xcfe0f2);
  sun.intensity = n ? 0.16 : 3.8;
  sun.color.set(n ? 0x9fb4ff : 0xffeed6);
  scene.environmentIntensity = n ? 0.15 : 0.8;
  M.glassLit.emissiveIntensity = n ? 1.7 : 0.02;
  M.glass.emissiveIntensity = n ? 0.04 : 0.02;
  M.lamp.emissiveIntensity = n ? 3 : 0.3;
  M.water.emissiveIntensity = n ? 0.9 : 0.3;
  renderer.toneMappingExposure = n ? 1.15 : 1.0;
  if (bloom) bloom.strength = n ? 0.55 : 0.06;
  for (const [src, copy] of baked) { copy.emissiveIntensity = src.emissiveIntensity; copy.envMapIntensity = src.envMapIntensity; }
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
canvas.addEventListener("pointerdown", () => { stopTour(); stopBuild(); });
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
  renderBuild();
  if (typeof unitsBtn !== "undefined" && unitsBtn) { unitsBtn.textContent = t().unitsBtn; UNITS.render(); }
}
for (const l of Object.keys(T)) {
  const b = Object.assign(document.createElement("button"), { type: "button", className: "pill", textContent: l.toUpperCase() });
  b.dataset.lang = l;
  b.addEventListener("click", () => { lang = l; localStorage.setItem("aw-lang", l); applyText(); });
  document.querySelector(".lang").append(b);
}
document.getElementById("mode").addEventListener("click", () => setMode(!night));

// ---------- etapas de obra (0 lote · 1 cimientos · 2 estructura · 3 fachada · 4 terminado)
const ON = {                      // en qué etapas se ve cada grupo
  landscape: [4], lot: [0, 1, 2, 3], stakes: [0], foundation: [1, 2], rebar: [1], pit: [1, 2],
  shell: [3], scaffold: [3], craneMast: [2, 3], craneTop: [2, 3], building: [3, 4],
};
const FINISH_ONLY = ["railGlass", "lamp", "hedge", "flower"];   // en fachada aún no están
let stage = 4;
let grow = null;                  // animación de los niveles de la estructura
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

function setStage(n, animate = true) {
  const from = stage;
  stage = n;
  for (const [k, list] of Object.entries(ON)) G[k].visible = list.includes(n);
  // fachada: el edificio cerrado, sin vidrio ni barandas; los vanos quedan en gris
  const facade = n === 3;
  for (const m of G.building.children) {
    if (FINISH_ONLY.includes(m.name)) m.visible = !facade;
    if (m.name === "glass" || m.name === "glassLit") m.material = facade ? M.opening : (m.userData.mat || M[m.name]);
  }
  // estructura: los niveles suben uno tras otro
  const show = n === 2;
  G.levels.forEach((g) => (g.visible = show));
  if (show && animate && from < 2 && !reduced) grow = { start: performance.now() };
  else { grow = null; G.levels.forEach((g) => { g.scale.y = 1; g.position.y = 0; }); }
  labels.forEach((l) => (l.off = n !== 4));
  renderBuild();
}

const LEVEL_BASE = [0.25, P.levels[1].y, P.levels[2].y];
function stepGrow(now) {
  if (!grow) return;
  let done = true;
  G.levels.forEach((g, i) => {
    const k = Math.min(1, Math.max(0, (now - grow.start - i * 650) / 900));
    const e = 1 - Math.pow(1 - k, 3);
    g.visible = k > 0;
    g.scale.y = Math.max(0.001, e);
    g.position.y = LEVEL_BASE[i] * (1 - e);     // crece desde su propia base
    if (k < 1) done = false;
  });
  if (done) grow = null;
}

let building = false;
async function playBuild() {
  stopTour();
  building = true; closeCard(); renderBuild();
  if (current !== "aerial") await flyTo("aerial", 2000);
  for (let i = 0; i <= 4 && building; i++) {
    setStage(i);
    await new Promise((r) => setTimeout(r, i === 2 ? 3600 : 2600));
  }
  building = false; renderBuild();
}
const stopBuild = () => { if (building) { building = false; renderBuild(); } };

const buildBox = document.querySelector(".build");
function renderBuild() {
  const T_ = t();
  buildBox.querySelector(".build__k").textContent = T_.build;
  const row = buildBox.querySelector(".build__stages");
  row.replaceChildren();
  T_.stages.forEach(([name], i) => {
    const b = Object.assign(document.createElement("button"), { type: "button", className: "pill", textContent: name });
    b.setAttribute("aria-pressed", String(i === stage));
    b.addEventListener("click", () => { stopBuild(); setStage(i); });
    row.append(b);
  });
  const p = Object.assign(document.createElement("button"), { type: "button", className: "pill play", textContent: building ? T_.stop : T_.play });
  p.addEventListener("click", () => (building ? stopBuild() : playBuild()));
  row.append(p);
  const [name, desc] = T_.stages[stage];
  buildBox.querySelector(".build__n").textContent = name;
  buildBox.querySelector(".build__d").textContent = stage === 4 ? desc : `${desc} ${T_.buildNote}`;
}

// ---------- bucle
const v3 = new THREE.Vector3();
// oclusión ambiental (sombras de contacto) en computador; en celular se omite por rendimiento
let composer = null, gtao = null;
// gradación final: un poco de saturación y contraste, calidez y viñeta, como un render de arquitectura
const GRADE = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv); vec3 col = c.rgb;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, 1.2);
      col = (col - 0.5) * 1.14 + 0.5;
      col *= vec3(1.015, 1.0, 0.975);
      vec2 q = vUv - 0.5; col *= 1.0 - dot(q, q) * 0.42;
      gl_FragColor = vec4(col, c.a);
    }`,
};
if (!small) {
  const rt = new THREE.WebGLRenderTarget(1, 1, { samples: 4, type: THREE.HalfFloatType });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  gtao = new GTAOPass(scene, camera, 1, 1);
  gtao.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1.4, thickness: 1.2, scale: 1.1, samples: 16 });
  gtao.blendIntensity = 0.85;
  // el vidrio, la malla del cerramiento y el cielo no generan sombra de contacto
  const ov = gtao.overrideVisibility.bind(gtao);
  gtao.overrideVisibility = () => {
    ov();
    scene.traverse((o) => { if (o.userData.noAO || (o.isMesh && (o.material.transparent || o.material.alphaTest > 0))) o.visible = false; });   // ni follaje (tarjetas con alfa)
  };
  composer.addPass(gtao);
  bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.06, 0.55, 0.88);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  composer.addPass(new ShaderPass(GRADE));
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  if (composer) composer.setSize(w, h);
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
    l.el.hidden = l.off || behind || l.hiddenBy || d > 200 || d < 6;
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
  stepGrow(now);
  M.water.normalMap?.offset.set(now * 0.000018, now * 0.000011);
  if (G.craneTop.visible) G.craneTop.rotation.y = 0.7 + 0.35 * Math.sin(now / 9000);
  if (composer && !UNITS.active) composer.render(); else renderer.render(scene, camera);
  checkOcclusion(now);
  placeLabels();
});

// ---------- apartamentos por piso (A-13)
// «pose» no se enumera: no sale como botón de vista
Object.defineProperty(VIEWS, "pose", { value: { pos: [0, 0, 0], target: [0, 0, 0] }, writable: true, enumerable: false });
function flyToPose(pos, target, dur) { VIEWS.pose = { pos, target }; stopTour(); return flyTo("pose", dur); }
renderer.localClippingEnabled = true;
function clipMaterials(plane) {
  const mats = new Set();
  for (const g of [G.building, G.landscape]) g.traverse((o) => o.isMesh && mats.add(o.material));
  Object.values(M).forEach((m) => mats.add(m));
  for (const m of mats) { m.clippingPlanes = plane ? [plane] : null; m.needsUpdate = true; }
}
const params = new URLSearchParams(location.search);
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
// C-15: los datos reales solo se usan si la numeración del modelo ya se revisó con las plantas
const unitData = await loadUnits("units.json");
UNITS = mountUnits({
  scene, camera, canvas, flyToPose, clipMaterials, t, real: unitData.plan3d, data: unitData.plan3d ? unitData.units : {}, lang: () => lang,
  demo: !unitData.confirmed && (LOCAL || params.get("demo") === "1"),
  onMode: (on) => {
    document.body.classList.toggle("is-units", on);
    unitsBtn.setAttribute("aria-pressed", String(on));
    if (on) { stopBuild(); closeCard(); setStage(4, false); }
    else flyTo("aerial", 2000);
  },
});
const unitsBtn = Object.assign(document.createElement("button"), { type: "button", className: "pill", id: "units" });
unitsBtn.addEventListener("click", () => (UNITS.active ? UNITS.exit() : UNITS.enter()));
document.getElementById("mode").before(unitsBtn);

applyText();
if (params.get("mode") === "night") setMode(true);
setStage(/^[0-4]$/.test(params.get("stage") || "") ? +params.get("stage") : 4, false);
if (params.get("units") === "1") UNITS.open(params.get("unit"));
if (params.get("view") in VIEWS) { const v = VIEWS[params.get("view")]; camera.position.set(...v.pos); controls.target.set(...v.target); setCurrent(params.get("view")); }
requestAnimationFrame(() => document.getElementById("loading").classList.add("done"));
loadShowroom().catch((e) => console.warn("[A-13] showroom sin GLB, queda el modelo paramétrico:", e.message));
// enlace «Ver la obra en 3D» de la secuencia: arranca cuando ya se pintaron los primeros cuadros y se fue el aviso de carga
if (params.get("play") === "1") {
  let go = () => { go = null; setTimeout(playBuild, 900); };
  document.getElementById("loading").addEventListener("transitionend", () => go?.(), { once: true });
  setTimeout(() => go?.(), 5000);
}
window.__aw = { scene, camera, controls, flyTo, setMode, setStage, G, UNITS, get composer() { return composer; } };   // para depurar y QA
