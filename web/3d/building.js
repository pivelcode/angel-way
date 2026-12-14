// Edificio paramétrico de Angel Way: planta en U, 3 niveles, torres con ranura,
// ventanas altas en pares, balcones de vidrio, esquinas con balcón envolvente,
// ojos de buey y cornisas oscuras (lista de fidelidad de docs/01).
import { P } from "./params.js";
import { Face, rng } from "./kit.js";

const L = P.levels;
const R = P.half;
const IN_N = -R + P.wing;      // cara interior del ala norte (z)
const IN_S = R - P.wing;       // cara interior del ala sur (z)
const IN_W = -R + P.lobbyDepth; // cara del lobby hacia el patio (x)

// ---------- segmentos de fachada
function fill(len) {
  const mod = P.tower + P.pair + P.bay;
  if (len < P.tower) return [["wall", len]];
  const n = Math.max(0, Math.floor((len - P.tower) / mod));
  const pad = (len - n * mod - P.tower) / 2;
  const out = [["wall", pad]];
  for (let i = 0; i < n; i++) out.push(["tower", P.tower], ["pair", P.pair], ["bay", P.bay]);
  out.push(["tower", P.tower], ["wall", pad]);
  return out;
}

function plan(len, { start, end, entry, endFace, custom }) {
  if (custom) {
    const pad = (len - custom.reduce((a, [, w]) => a + w, 0)) / 2;
    return [["wall", pad], ...custom, ["wall", pad]];
  }
  if (endFace) {
    const cw = (len - P.endDoor) / 2;
    return [["cornerA", cw], ["door", P.endDoor], ["cornerB", cw]];
  }
  const segs = [];
  let rest = len - (start ? P.corner : 0) - (end ? P.corner : 0);
  if (start) segs.push(["cornerA", P.corner]);
  if (entry) {
    const half = (rest - P.entry) / 2;
    segs.push(...fill(half), ["entry", P.entry], ...fill(half).reverse());
  } else segs.push(...fill(rest));
  if (end) segs.push(["cornerB", P.corner]);
  return segs;
}

// ---------- piezas
function narrowWindow(f, s, lv, t, rand, w = 0.62) {
  const y0 = lv.y + (lv.y === 0 ? 0.35 : 0.45);
  const y1 = lv.y + lv.h - 0.5;
  f.box("dark", s - w / 2 - 0.06, s + w / 2 + 0.06, y0 - 0.06, y1 + 0.06, t, t + 0.05);
  f.box(rand() < 0.55 ? "glassLit" : "glass", s - w / 2, s + w / 2, y0, y1, t, t + 0.08);
}

function glassWall(f, s0, s1, y0, y1, t, rand, step = 1.1) {
  f.box(rand() < 0.6 ? "glassLit" : "glass", s0, s1, y0, y1, t - 0.02, t + 0.05);
  const n = Math.max(1, Math.round((s1 - s0) / step));
  for (let i = 0; i <= n; i++) {
    const s = s0 + ((s1 - s0) * i) / n;
    f.box("dark", s - 0.04, s + 0.04, y0, y1, t, t + 0.09);
  }
  f.box("dark", s0, s1, y1, y1 + 0.08, t, t + 0.09);
  f.box("dark", s0, s1, y0 - 0.06, y0, t, t + 0.09);
}

function balcony(f, s0, s1, y, depth, { sideA = true, sideB = true } = {}) {
  f.box("stucco", s0, s1, y - 0.22, y, 0, depth);
  f.box("dark", s0, s1, y - 0.22, y - 0.02, depth, depth + 0.04); // canto oscuro
  f.box("railGlass", s0, s1, y, y + 1.05, depth - 0.06, depth - 0.02);
  f.box("dark", s0, s1, y + 1.05, y + 1.09, depth - 0.07, depth - 0.01);
  if (sideA) f.box("railGlass", s0, s0 + 0.04, y, y + 1.05, 0, depth - 0.04);
  if (sideB) f.box("railGlass", s1 - 0.04, s1, y, y + 1.05, 0, depth - 0.04);
}

function sconce(f, s, y, t) {
  f.box("dark", s - 0.09, s + 0.09, y - 0.22, y + 0.22, t, t + 0.12);
  f.box("lamp", s - 0.06, s + 0.06, y - 0.18, y + 0.18, t + 0.12, t + 0.14);
}

function tower(f, s0, s1, rand) {
  const t = P.towerOut;
  f.box("stucco", s0, s1, 0, P.towerTop, 0, t);
  f.box("dark", s0, s1, P.towerTop, P.towerTop + 0.08, -0.05, t + 0.05);
  const mid = (s0 + s1) / 2;
  f.box("slot", mid - 0.06, mid + 0.06, 0.4, P.towerTop - 0.4, t - 0.08, t + 0.005);
  for (const lv of L) narrowWindow(f, s0 + 0.8, lv, t, rand, 0.5);
}

function pair(f, s0, s1, rand) {
  const w = s1 - s0;
  for (const lv of L) {
    narrowWindow(f, s0 + w * 0.32, lv, 0, rand);
    narrowWindow(f, s0 + w * 0.68, lv, 0, rand);
  }
}

function bay(f, s0, s1, rand) {
  for (const lv of L) {
    glassWall(f, s0 + 0.2, s1 - 0.2, lv.y + (lv.y === 0 ? 0.05 : 0.25), lv.y + lv.h - 0.35, 0, rand);
    if (lv.y > 0) balcony(f, s0 + 0.1, s1 - 0.1, lv.y, P.balcony);
  }
  // baranda de la terraza en cubierta
  f.box("dark", s0 + 0.1, s1 - 0.1, P.roof + P.parapet, P.roof + P.parapet + 0.05, -0.3, 0);
}

/** esquina con balcón envolvente; `atEnd` = la esquina del edificio está en s1 */
function corner(f, s0, s1, atEnd, rand) {
  const w = s1 - s0;
  const edge = atEnd ? s1 : s0;
  const dir = atEnd ? -1 : 1;                  // desde la esquina hacia adentro
  const glassLen = w * 0.64;
  const g0 = Math.min(edge, edge + dir * glassLen), g1 = Math.max(edge, edge + dir * glassLen);
  const port = edge + dir * (glassLen + (w - glassLen) / 2);
  const ext = P.wrap;                           // el balcón pasa la esquina para unirse con la otra cara
  const b0 = atEnd ? s0 : s0 - ext, b1 = atEnd ? s1 + ext : s1;

  // planta baja: ventanal de piso a techo
  glassWall(f, g0 + 0.15, g1 - 0.15, 0.05, L[0].h - 0.3, 0, rand, 1.2);
  f.box("dark", port - 0.5, port + 0.5, 0.4, 2.6, 0, 0.05);
  f.box("glass", port - 0.4, port + 0.4, 0.5, 2.5, 0, 0.07);

  for (const lv of L.slice(1)) {
    glassWall(f, g0 + 0.15, g1 - 0.15, lv.y + 0.1, lv.y + lv.h - 0.3, 0, rand, 1.2);
    // ojo de buey: anillo oscuro y vidrio
    const yc = lv.y + lv.h * 0.55;
    f.ring("dark", port, yc, 0.03, 0.5, 0.07);
    f.disc(rand() < 0.5 ? "glassLit" : "glass", port, yc, 0.02, 0.46);
    // la baranda lateral va en el extremo interior; en la esquina la cierra la otra cara
    balcony(f, b0, b1, lv.y, ext, { sideA: atEnd, sideB: !atEnd });
  }
  // cornisa: losa delgada oscura con cielo raso de madera
  const c0 = atEnd ? s0 - 0.2 : s0 - ext - 0.5, c1 = atEnd ? s1 + ext + 0.5 : s1 + 0.2;
  f.box("wood", c0, c1, P.roof - 0.06, P.roof, 0, ext + 0.5);
  f.box("dark", c0, c1, P.roof, P.roof + 0.24, 0, ext + 0.5);
}

function door(f, s0, s1, rand) {
  // remate del ala: torre ancha con ranura, ventanas angostas y puerta doble
  const t = P.towerOut;
  f.box("stucco", s0, s1, 0, P.towerTop, 0, t);
  f.box("dark", s0, s1, P.towerTop, P.towerTop + 0.08, -0.05, t + 0.05);
  const mid = (s0 + s1) / 2;
  f.box("slot", mid - 0.06, mid + 0.06, 3.2, P.towerTop - 0.4, t - 0.08, t + 0.005);
  for (const lv of L.slice(1)) {
    narrowWindow(f, s0 + 0.9, lv, t, rand, 0.5);
    narrowWindow(f, s1 - 0.9, lv, t, rand, 0.5);
  }
  f.box("dark", mid - 1.0, mid + 1.0, 0, 2.85, t, t + 0.05);
  f.box("glassLit", mid - 0.9, mid + 0.9, 0.02, 2.75, t, t + 0.08);
  f.box("dark", mid - 0.03, mid + 0.03, 0.02, 2.75, t, t + 0.1);
  sconce(f, mid - 1.35, 2.2, t);
  sconce(f, mid + 1.35, 2.2, t);
}

function entry(f, s0, s1, rand) {
  const mid = (s0 + s1) / 2;
  // portal de doble altura en vidrio con marco oscuro
  f.box("dark", s0 + 0.4, s1 - 0.4, 0, 3.55, 0, 0.06);
  glassWall(f, s0 + 0.55, s1 - 0.55, 0.02, 3.4, 0.02, () => 0, 1.0);
  f.box("stucco", s0 - 0.2, s1 + 0.2, 3.6, 3.85, 0, 2.6); // marquesina
  f.box("dark", s0 - 0.2, s1 + 0.2, 3.6, 3.85, 2.6, 2.64);
  for (const lv of L.slice(1)) glassWall(f, s0 + 0.5, s1 - 0.5, lv.y + 0.3, lv.y + lv.h - 0.35, 0, rand);
  sconce(f, s0 + 0.15, 2.4, 0);
  sconce(f, s1 - 0.15, 2.4, 0);
  f.box("lamp", mid - 2.0, mid + 2.0, 3.58, 3.6, 0.6, 2.0); // luz bajo la marquesina
}

// ---------- caras del edificio (en orden, recorren el contorno de la U)
export const FACES = [
  { a: [-R, R], b: [-R, -R], o: { start: true, end: true, entry: true } },        // oeste, calle
  { a: [-R, -R], b: [R, -R], o: { start: true, end: true } },                      // norte exterior
  { a: [R, -R], b: [R, IN_N], o: { endFace: true } },                              // remate ala norte
  { a: [R, IN_N], b: [IN_W, IN_N], o: { start: true } },                           // ala norte, al patio
  { a: [IN_W, IN_N], b: [IN_W, IN_S], o: {                                         // lobby, al patio
    custom: [["bay", P.bay], ["tower", P.tower], ["entry", P.entry], ["tower", P.tower], ["bay", P.bay]] } },
  { a: [IN_W, IN_S], b: [R, IN_S], o: { end: true } },                             // ala sur, al patio
  { a: [R, IN_S], b: [R, R], o: { endFace: true } },                               // remate ala sur
  { a: [R, R], b: [-R, R], o: { start: true, end: true } },                        // sur exterior
];

// núcleos de escaleras y equipos: en la obra suben desde el suelo, terminados asoman en la cubierta
export const CORES = [[-20, -22, 5, 4], [12, -23, 4, 4], [-20, 22, 5, 4], [12, 23, 4, 4], [-25, 0, 4, 6]];

export function buildBuilding(bag) {
  const rand = rng(11);

  // volúmenes: alas y lobby
  bag.aabb("stucco", -R, 0, -R, R, P.roof, IN_N);
  bag.aabb("stucco", -R, 0, IN_S, R, P.roof, R);
  bag.aabb("stucco", -R, 0, IN_N, IN_W, P.roof, IN_S);
  // cubierta
  bag.aabb("roof", -R + 0.2, P.roof, -R + 0.2, R - 0.2, P.roof + 0.03, IN_N - 0.2);
  bag.aabb("roof", -R + 0.2, P.roof, IN_S + 0.2, R - 0.2, P.roof + 0.03, R - 0.2);
  bag.aabb("roof", -R + 0.2, P.roof, IN_N - 0.3, IN_W - 0.2, P.roof + 0.03, IN_S + 0.3);
  // volúmenes técnicos y de escaleras en cubierta
  for (const [x, z, w, d] of CORES) {
    bag.aabb("stucco", x - w / 2, P.roof, z - d / 2, x + w / 2, P.roof + 2.6, z + d / 2);
    bag.aabb("dark", x - w / 2 - 0.05, P.roof + 2.6, z - d / 2 - 0.05, x + w / 2 + 0.05, P.roof + 2.7, z + d / 2 + 0.05);
  }

  for (const { a, b, o } of FACES) {
    const f = new Face(bag, a, b);
    // pretil con remate oscuro
    f.box("stucco", 0, f.len, P.roof, P.roof + P.parapet, -0.25, 0);
    f.box("dark", 0, f.len, P.roof + P.parapet, P.roof + P.parapet + 0.08, -0.3, 0.03);
    let s = 0;
    for (const [type, w] of plan(f.len, o)) {
      const s0 = s, s1 = s + w;
      if (type === "tower") tower(f, s0, s1, rand);
      else if (type === "pair") pair(f, s0, s1, rand);
      else if (type === "bay") bay(f, s0, s1, rand);
      else if (type === "cornerA") corner(f, s0, s1, false, rand);
      else if (type === "cornerB") corner(f, s0, s1, true, rand);
      else if (type === "door") door(f, s0, s1, rand);
      else if (type === "entry") entry(f, s0, s1, rand);
      // setos al pie de los paños con ventanas
      if (type === "pair" || type === "wall") f.box("hedge", s0 + 0.3, s1 - 0.3, 0, 0.85, 0.15, 1.1);
      s = s1;
    }
  }
}

export const LAYOUT = { R, IN_N, IN_S, IN_W };
