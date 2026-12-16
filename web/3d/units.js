// Apartamentos por piso (A-13, docs/06-showroom-3d.md).
//
// DISTRIBUCIÓN ILUSTRATIVA. El PDF de Baena no trae plantas ni número de unidades (docs/01).
// Mientras lleguen (C-02), la distribución sale de las medidas de params.js:
//   · solo los niveles 2 y 3 son residenciales (elevación sur); el 1 es el lobby
//   · cada ala tiene pasillo central: unidades al exterior y unidades al patio
//   · el bloque del lobby tiene unidades a la calle y al patio; las esquinas interiores son núcleos de escaleras
// Los datos de cada unidad (estado, área, habitaciones) van en units.json. Cuando lleguen las plantas
// se cambia unitLayout() y units.json, y nada más.
import * as THREE from "three";
import { P } from "./params.js";
import { LAYOUT } from "./building.js";

const { R, IN_N, IN_S, IN_W } = LAYOUT;
const HALL = 1.8;                         // ancho del pasillo central
export const UNIT_LEVELS = [1, 2];        // índices de P.levels: nivel 2 y nivel 3

function split(a0, a1, n) {
  const w = (a1 - a0) / n;
  return Array.from({ length: n }, (_, i) => [a0 + i * w, a0 + (i + 1) * w]);
}

/** Unidades de un nivel: id, rectángulo en planta [x0, z0, x1, z1], lado al que miran y si es esquina */
export function unitLayout(li) {
  const lvl = li + 1;                     // 1 → «2xx», 2 → «3xx»
  const out = [];
  const add = (x0, z0, x1, z1, side, corner = false) =>
    out.push({ id: `${lvl}${String(out.length + 1).padStart(2, "0")}`, level: lvl, li, rect: [x0, z0, x1, z1], side, corner });
  const nMid = (-R + IN_N) / 2, sMid = (R + IN_S) / 2, wMid = (-R + IN_W) / 2;

  // ala norte: exterior de oeste a este, patio de este a oeste
  split(-R, R, 6).forEach(([a, b], i) => add(a, -R, b, nMid - HALL / 2, "north", i === 0 || i === 5));
  split(IN_W, R, 4).reverse().forEach(([a, b]) => add(a, nMid + HALL / 2, b, IN_N, "patio"));
  // bloque del lobby, hacia el patio (frente a la piscina), de norte a sur
  split(IN_N, IN_S, 2).forEach(([a, b]) => add(wMid + HALL / 2, a, IN_W, b, "pool"));
  // ala sur: patio de oeste a este, exterior de este a oeste
  split(IN_W, R, 4).forEach(([a, b]) => add(a, IN_S, b, sMid - HALL / 2, "patio"));
  split(-R, R, 6).reverse().forEach(([a, b], i) => add(a, sMid + HALL / 2, b, R, "south", i === 0 || i === 5));
  // bloque del lobby, hacia la calle, de sur a norte
  split(IN_N, IN_S, 2).reverse().forEach(([a, b]) => add(-R, a, wMid - HALL / 2, b, "street"));
  return out;
}

// estado de ejemplo, fijo por id: solo para presentaciones (localhost o ?demo=1)
function demoStatus(id) {
  let h = 2166136261;
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const r = ((h >>> 0) % 100) / 100;
  return r < 0.55 ? "available" : r < 0.75 ? "reserved" : "sold";
}

const COLORS = { available: 0x2fb37a, reserved: 0xe0a53a, sold: 0x8a8f98, tbd: 0xd9d4c7 };

/**
 * Monta el modo «Apartamentos». ctx: { scene, camera, canvas, flyToPose, clipMaterials, onMode, t, demo, data }
 * - flyToPose(pos, target, dur) mueve la cámara
 * - clipMaterials(plane | null) aplica o quita el corte a los materiales del edificio
 * - onMode(active) para que main.js oculte o muestre su interfaz
 */
export function mountUnits(ctx) {
  const group = new THREE.Group();
  group.visible = false;
  ctx.scene.add(group);

  const units = [];
  const slabMat = new THREE.MeshStandardMaterial({ color: 0xe9e5dc, roughness: 0.9 });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
  for (const li of UNIT_LEVELS) {
    const lv = P.levels[li];
    const lg = new THREE.Group();
    lg.userData.li = li;
    // losa del nivel: deja ver pasillos y núcleos entre las unidades
    for (const [x0, z0, x1, z1] of [[-R, -R, R, IN_N], [-R, IN_S, R, R], [-R, IN_N, IN_W, IN_S]]) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.12, z1 - z0), slabMat);
      s.position.set((x0 + x1) / 2, lv.y + 0.06, (z0 + z1) / 2);
      s.receiveShadow = true;
      lg.add(s);
    }
    for (const u of unitLayout(li)) {
      const d = ctx.data[u.id] || {};
      u.status = d.estado && d.estado !== "por-confirmar" ? d.estado : ctx.demo ? demoStatus(u.id) : "tbd";
      u.area = d.area_m2 ?? null;
      u.beds = d.habitaciones ?? null;
      const [x0, z0, x1, z1] = u.rect, inset = 0.18, h = lv.h - 0.45;
      const geo = new THREE.BoxGeometry(x1 - x0 - inset * 2, h, z1 - z0 - inset * 2);
      const mat = new THREE.MeshStandardMaterial({
        color: COLORS[u.status], roughness: 0.55, metalness: 0, transparent: true, opacity: 0.86,
        emissive: COLORS[u.status], emissiveIntensity: 0.08,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set((x0 + x1) / 2, lv.y + 0.12 + h / 2, (z0 + z1) / 2);
      mesh.castShadow = true;
      mesh.userData.unit = u;
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat);
      mesh.add(edges);
      u.mesh = mesh;
      u.center = mesh.position.clone();
      lg.add(mesh);
      units.push(u);
    }
    group.add(lg);
  }

  // ---------- interfaz
  const T = () => ctx.t().units;
  const bar = document.createElement("section");
  bar.className = "units";
  bar.hidden = true;
  bar.setAttribute("aria-label", "Apartamentos");
  bar.innerHTML = `<p class="units__cap"><span class="units__k"></span><span class="units__legend"></span></p>
    <div class="units__row"><div class="units__levels" role="group"></div><button type="button" class="pill units__exit"></button></div>`;
  document.body.append(bar);

  const panel = document.createElement("aside");
  panel.className = "card unit-card";
  panel.setAttribute("aria-hidden", "true");
  panel.setAttribute("role", "dialog");
  panel.innerHTML = `<button class="pill close" type="button"></button>
    <p class="unit-card__k"></p><h2></h2><span class="chip"></span>
    <dl class="unit-card__dl"></dl>
    <div class="unit-card__acts"><button type="button" class="pill dark unit-card__view"></button></div>
    <p class="unit-card__note"></p>
    <div class="unit-card__grid" role="group"></div>`;
  document.body.append(panel);

  const tip = document.createElement("div");
  tip.className = "unit-tip";
  tip.hidden = true;
  document.body.append(tip);

  let active = false, li = UNIT_LEVELS[0], hover = null, selected = null;

  const statusName = (s) => T().status[s];
  const sideName = (u) => T().sides[u.side];
  const name = (u) => `${T().unit} ${u.id}`;

  let previewing = false;
  function paint(u) {
    const on = u === hover || u === selected, m = u.mesh.material;
    const xray = previewing && u === selected;
    m.color.setHex(xray ? 0xc8a46a : COLORS[u.status]);        // dorado de la marca: se lee sobre la fachada blanca
    m.emissive.setHex(xray ? 0xc8a46a : COLORS[u.status]);
    m.emissiveIntensity = xray ? 1.2 : u === selected ? 0.9 : on ? 0.5 : 0.08;
    m.opacity = previewing ? 0.55 : selected && !on ? 0.28 : 0.88;
    m.depthTest = !(previewing && u === selected);      // en la vista previa se ve a través de la fachada
    u.mesh.renderOrder = previewing && u === selected ? 10 : 0;
    u.mesh.visible = !previewing || u === selected;
    u.mesh.scale.y = u === selected && !previewing ? 1.08 : 1;
  }
  const paintAll = () => units.forEach(paint);

  function renderBar() {
    bar.querySelector(".units__k").textContent = `${T().title} · ${T().levelN(li + 1)}`;
    const here = units.filter((u) => u.li === li);
    const counts = {};
    here.forEach((u) => (counts[u.status] = (counts[u.status] || 0) + 1));
    bar.querySelector(".units__legend").innerHTML = Object.keys(COLORS).filter((s) => counts[s])
      .map((s) => `<span class="lg"><i style="background:#${COLORS[s].toString(16).padStart(6, "0")}"></i>${statusName(s)} <b>${counts[s]}</b></span>`).join("");
    const row = bar.querySelector(".units__levels");
    row.replaceChildren(...UNIT_LEVELS.map((l) => {
      const b = Object.assign(document.createElement("button"), { type: "button", className: "pill", textContent: T().levelN(l + 1) });
      b.setAttribute("aria-pressed", String(l === li));
      b.addEventListener("click", () => setLevel(l));
      return b;
    }));
    bar.querySelector(".units__exit").textContent = T().exit;
    renderPanel();
  }

  function renderPanel() {
    panel.querySelector(".close").textContent = ctx.t().close;
    panel.querySelector(".unit-card__note").textContent = T().note + (ctx.demo ? ` ${T().demoNote}` : "");
    const grid = panel.querySelector(".unit-card__grid");
    grid.setAttribute("aria-label", T().pick);
    grid.replaceChildren(...units.filter((u) => u.li === li).map((u) => {
      const b = Object.assign(document.createElement("button"), { type: "button", textContent: u.id });
      b.className = `ub s-${u.status}`;
      b.title = `${name(u)} · ${statusName(u.status)}`;
      b.setAttribute("aria-pressed", String(u === selected));
      b.addEventListener("click", () => select(u, true));
      return b;
    }));
    const u = selected;
    panel.classList.toggle("has-unit", !!u);
    panel.querySelector(".unit-card__k").textContent = u ? `${T().levelN(u.level)} · ${sideName(u)}` : T().levelN(li + 1);
    panel.querySelector("h2").textContent = u ? name(u) : T().pick;
    const chip = panel.querySelector(".chip");
    chip.hidden = !u;
    if (u) { chip.textContent = statusName(u.status); chip.className = `chip s-${u.status}`; }
    const tbd = T().tbd;
    panel.querySelector(".unit-card__dl").innerHTML = u ? [
      [T().f.type, u.corner ? T().corner : u.side === "pool" ? T().poolFront : T().standard],
      [T().f.view, sideName(u)],
      [T().f.area, u.area ? `${u.area} m²` : tbd],
      [T().f.beds, u.beds ?? tbd],
    ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("") : "";
    const view = panel.querySelector(".unit-card__view");
    view.hidden = !u;
    view.textContent = previewing ? T().backToPlan : T().preview;
  }

  // vista previa: la cámara se para afuera, frente a la fachada de la unidad
  function previewPose(u) {
    const [x0, z0, x1, z1] = u.rect;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y = P.levels[u.li].y + 1.6;
    const out = { north: [0, -1], south: [0, 1], street: [-1, 0], patio: [0, Math.sign(cz) * -1], pool: [1, 0] }[u.side];
    const fx = u.side === "north" || u.side === "south" ? cx : u.side === "street" ? -R : IN_W;
    const fz = u.side === "north" ? -R : u.side === "south" ? R : u.side === "patio" ? (cz < 0 ? IN_N : IN_S) : cz;
    const dist = u.side === "patio" || u.side === "pool" ? 13 : 30;
    const pos = [fx + out[0] * dist + (u.corner ? Math.sign(cx) * 12 : 0), y + 5, fz + out[1] * dist];
    return { pos, target: [cx, y, cz] };
  }

  function endPreview() {
    if (!previewing) return;
    previewing = false;
    group.children.forEach((g) => g.children.forEach((c) => c.isMesh && !c.userData.unit && (c.visible = true)));
    ctx.clipMaterials(new THREE.Plane(new THREE.Vector3(0, -1, 0), P.levels[li].y + 0.05));
  }
  function startPreview() {
    previewing = true;
    group.children.forEach((g) => g.children.forEach((c) => c.isMesh && !c.userData.unit && (c.visible = false)));   // losas
    ctx.clipMaterials(null);
    paintAll();
    const { pos, target } = previewPose(selected);
    ctx.flyToPose(pos, target, 2400);
  }

  // en pantallas angostas la ficha ocupa la mitad de abajo: la cámara se aleja y el edificio sube en el cuadro
  function frame(pos, target, dur) {
    if (innerWidth < 700) {
      const dx = pos[0] - target[0], dz = pos[2] - target[2], k = 0.42;
      pos = [target[0] + dx * 1.7, pos[1] * 1.7, target[2] + dz * 1.7];
      target = [target[0] + dx * k, target[1], target[2] + dz * k];
    }
    ctx.flyToPose(pos, target, dur);
  }

  function select(u, fly) {
    const wasPreview = previewing;
    endPreview();
    if (wasPreview) { fly = true; if (innerWidth < 700) frame([62, 64, 70], [0, P.levels[li].y, 0], 1800); }
    selected = u;
    paintAll();
    renderPanel();
    panel.setAttribute("aria-hidden", "false");
    if (fly && u && innerWidth >= 700) {          // en móvil la vista general ya muestra todo el nivel
      const c = u.center;
      frame([c.x * 1.25 + 18, P.levels[u.li].y + 34, c.z * 1.25 + 26], [c.x, c.y, c.z], 1600);
    }
  }

  function setLevel(l) {
    endPreview();
    li = l;
    if (selected && selected.li !== l) selected = null;
    group.children.forEach((g) => (g.visible = g.userData.li === l));
    ctx.clipMaterials(new THREE.Plane(new THREE.Vector3(0, -1, 0), P.levels[l].y + 0.05));
    renderBar();
    paintAll();
  }

  function enter() {
    active = true;
    group.visible = true;
    bar.hidden = false;
    ctx.onMode(true);
    setLevel(li);
    selected = null;
    renderPanel();
    panel.setAttribute("aria-hidden", "false");
    frame([62, 64, 70], [0, P.levels[li].y, 0], 2200);
  }
  function exit() {
    endPreview();
    active = false;
    group.visible = false;
    bar.hidden = true;
    tip.hidden = true;
    hover = selected = null;
    paintAll();
    panel.setAttribute("aria-hidden", "true");
    ctx.clipMaterials(null);
    ctx.onMode(false);
  }

  bar.querySelector(".units__exit").addEventListener("click", exit);
  panel.querySelector(".close").addEventListener("click", () => { if (selected) { selected = null; paintAll(); renderPanel(); } else exit(); });
  panel.querySelector(".unit-card__view").addEventListener("click", () => {
    if (!selected) return;
    if (previewing) { select(selected, true); return; }   // segundo clic: volver a la planta
    startPreview();
    renderPanel();
  });

  // ---------- puntero: resaltar y elegir
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let down = null;
  function pick(e) {
    const r = ctx.canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, ctx.camera);
    const hit = ray.intersectObjects(units.filter((u) => u.li === li).map((u) => u.mesh), false)[0];
    return hit ? hit.object.userData.unit : null;
  }
  ctx.canvas.addEventListener("pointermove", (e) => {
    if (!active || previewing || e.pointerType === "touch") return;
    const u = pick(e);
    if (u !== hover) { hover = u; paintAll(); ctx.canvas.style.cursor = u ? "pointer" : ""; }
    tip.hidden = !u;
    if (u) {
      tip.innerHTML = `<b>${name(u)}</b> · ${statusName(u.status)}`;
      tip.style.transform = `translate(${e.clientX + 14}px, ${e.clientY + 14}px)`;
    }
  });
  ctx.canvas.addEventListener("pointerdown", (e) => { down = [e.clientX, e.clientY]; });
  ctx.canvas.addEventListener("pointerup", (e) => {
    if (!active || previewing || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;   // fue un giro, no un clic
    const u = pick(e);
    if (u) select(u, false);
  });

  return { enter, exit, render: () => { if (!bar.hidden) renderBar(); }, get active() { return active; }, units };
}
