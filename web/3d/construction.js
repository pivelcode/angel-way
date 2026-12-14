// Etapas de obra del modelo 3D: lote, cimientos, estructura, fachada y terminado.
// Es ILUSTRATIVO: muestra un proceso típico de un edificio de concreto de 3 niveles,
// no el cronograma ni el sistema constructivo real, que define la constructora.
import { P } from "./params.js";
import { Face, rng } from "./kit.js";
import { FACES, CORES, LAYOUT } from "./building.js";
import { shrub } from "./site.js";

const { R, IN_N, IN_S, IN_W } = LAYOUT;
const L = P.levels;
const SLAB = 0.3;

// las tres masas del edificio en planta: [x0, z0, x1, z1]
const BLOCKS = [[-R, -R, R, IN_N], [-R, IN_S, R, R], [-R, IN_N, IN_W, IN_S]];

// lote de obra (cerramiento): de la calle hasta el frente este
const LOT = { x0: -39, x1: R + 22, z0: -R - 9, z1: R + 9 };

/** columnas cada ~6,5 m dentro de cada masa */
export function columnGrid() {
  const out = [];
  const span = (a, b, inset) => {
    const n = Math.max(1, Math.round((b - a - 2 * inset) / 6.5));
    return Array.from({ length: n + 1 }, (_, i) => a + inset + ((b - a - 2 * inset) * i) / n);
  };
  for (const [x0, z0, x1, z1] of BLOCKS.slice(0, 2)) {
    for (const x of span(x0, x1, 0.5)) for (const z of span(z0, z1, 0.5)) out.push([x, z]);
  }
  const [x0, z0, x1, z1] = BLOCKS[2];
  for (const x of span(x0, x1, 0.5)) for (const z of span(z0 + 3, z1 - 3, 0)) out.push([x, z]);
  return out;
}

/** Lote: tierra, cerramiento con acceso desde la calle, caseta, baño, materiales. */
export function buildLot(bag) {
  const rand = rng(41);
  bag.aabb("dirt", LOT.x0, -0.01, LOT.z0, LOT.x1, 0.03, LOT.z1);
  // cerramiento: postes cada 3 m y malla con polisombra
  const fence = (ax, az, bx, bz, gap) => {
    const f = new Face(bag, [ax, az], [bx, bz]);
    for (let s = 0; s <= f.len; s += 3) {
      if (gap && s > gap[0] && s < gap[1]) continue;
      f.box("metal", s - 0.04, s + 0.04, 0, 2.2, -0.04, 0.04);
    }
    const parts = gap ? [[0, gap[0]], [gap[1], f.len]] : [[0, f.len]];
    for (const [s0, s1] of parts) f.box("fence", s0, s1, 0.05, 2.1, -0.01, 0.01);
  };
  const w = LOT.z1 - LOT.z0;
  fence(LOT.x0, LOT.z1, LOT.x0, LOT.z0, [w / 2 - 4, w / 2 + 4]);   // oeste, con portón a la calle
  fence(LOT.x0, LOT.z0, LOT.x1, LOT.z0);
  fence(LOT.x1, LOT.z0, LOT.x1, LOT.z1);
  fence(LOT.x1, LOT.z1, LOT.x0, LOT.z1);
  bag.aabb("gravel", LOT.x0, 0, -4, -R, 0.05, 4);                   // entrada de volquetas

  // caseta de obra (dos contenedores apilados), baño portátil y acopios
  const cx = R + 15, cz = R + 4;                                   // al sureste, fuera de las vistas
  bag.aabb("container", cx - 3, 0, cz - 1.25, cx + 3, 2.6, cz + 1.25);
  bag.aabb("container", cx - 3, 2.65, cz - 1.25, cx + 3, 5.25, cz + 1.25);
  for (let i = 0; i < 4; i++) bag.aabb("glass", cx - 2.4 + i * 1.5, 1.0, cz + 1.25, cx - 1.6 + i * 1.5, 1.9, cz + 1.3);
  bag.aabb("container", cx + 4, 0, cz - 0.6, cx + 5.2, 2.3, cz + 0.6);
  for (let i = 0; i < 6; i++) {
    const x = R + 6 + (i % 3) * 1.6, z = -R - 4 + Math.floor(i / 3) * 1.6;
    bag.aabb("wood", x - 0.6, 0, z - 0.6, x + 0.6, 0.15, z + 0.6);
    bag.aabb("concrete", x - 0.55, 0.15, z - 0.55, x + 0.55, 0.15 + 0.4 + rand() * 0.6, z + 0.55);
  }
  shrub(bag, R + 14, 0, -R + 4, 2.4, "dirt");                          // montón de arena
}

/** Replanteo: estacas e hilos con el contorno de la U. */
export function buildStakes(bag) {
  for (const { a, b } of FACES) {
    const f = new Face(bag, a, b);
    f.box("string", 0, f.len, 0.38, 0.41, -0.015, 0.015);
    for (let s = 0; s <= f.len + 0.01; s += f.len / Math.max(1, Math.round(f.len / 8))) {
      f.box("wood", s - 0.05, s + 0.05, 0, 0.6, -0.05, 0.05);
    }
  }
}

/** Cimientos: placa de piso, arranques de columnas, excavación de la piscina. */
export function buildFoundation(bag) {
  for (const [x0, z0, x1, z1] of BLOCKS) bag.aabb("concrete", x0, 0, z0, x1, 0.25, z1);
}
export function buildRebar(bag) {
  for (const [x, z] of columnGrid()) {
    for (const [dx, dz] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) {
      bag.aabb("rebar", x + dx - 0.015, 0.25, z + dz - 0.015, x + dx + 0.015, 1.6, z + dz + 0.015);
    }
  }
}
export function buildPoolPit(bag) {
  const { x, z, l, w } = P.pool;
  bag.aabb("pit", x - l / 2, 0.03, z - w / 2, x + l / 2, 0.045, z + w / 2);
  shrub(bag, x + 2, 0, IN_N + 5, 2.2, "dirt");
}
export function buildPoolShell(bag) {
  const { x, z, l, w } = P.pool;
  bag.aabb("shell", x - l / 2, 0.03, z - w / 2, x + l / 2, 0.05, z + w / 2);
  bag.aabb("concrete", x - l / 2 - 0.3, 0.03, z - w / 2 - 0.3, x + l / 2 + 0.3, 0.2, z - w / 2);
  bag.aabb("concrete", x - l / 2 - 0.3, 0.03, z + w / 2, x + l / 2 + 0.3, 0.2, z + w / 2 + 0.3);
  bag.aabb("concrete", x - l / 2 - 0.3, 0.03, z - w / 2, x - l / 2, 0.2, z + w / 2);
  bag.aabb("concrete", x + l / 2, 0.03, z - w / 2, x + l / 2 + 0.3, 0.2, z + w / 2);
}

/**
 * Estructura del nivel i (0, 1 o 2): columnas, losa de arriba, núcleos de escaleras
 * y baranda de seguridad en el borde de la losa. Una bolsa por nivel, para que suban por turno.
 */
export function buildLevel(bag, i) {
  const y0 = i === 0 ? 0.25 : L[i].y;
  const top = i < 2 ? L[i + 1].y : P.roof;
  for (const [x, z] of columnGrid()) bag.aabb("concrete", x - 0.23, y0, z - 0.23, x + 0.23, top - SLAB, z + 0.23);
  for (const [x0, z0, x1, z1] of BLOCKS) bag.aabb("concrete", x0, top - SLAB, z0, x1, top, z1);
  // núcleos: muros de concreto huecos
  const coreTop = i < 2 ? top : P.roof + 2.6;
  for (const [x, z, w, d] of CORES) {
    const t = 0.25, a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2;
    bag.aabb("concrete", a, y0, c, b, coreTop, c + t);
    bag.aabb("concrete", a, y0, e - t, b, coreTop, e);
    bag.aabb("concrete", a, y0, c, a + t, coreTop, e);
    bag.aabb("concrete", b - t, y0, c + 1.2, b, coreTop, e);         // con vano de puerta
  }
  // baranda de seguridad en el borde de la losa
  for (const { a, b } of FACES) {
    const f = new Face(bag, a, b);
    for (let s = 0.3; s < f.len; s += 2.4) f.box("safety", s - 0.03, s + 0.03, top, top + 1.1, -0.25, -0.19);
    f.box("safety", 0, f.len, top + 1.05, top + 1.1, -0.25, -0.19);
    f.box("safety", 0, f.len, top + 0.5, top + 0.54, -0.25, -0.19);
    f.box("safety", 0, f.len, top, top + 0.15, -0.26, -0.24);       // rodapié
  }
}

/** Andamios por las fachadas exteriores, por fuera de los balcones. */
export function buildScaffold(bag) {
  const t0 = 2.4, t1 = 3.4, Ht = P.roof + P.parapet + 1;
  const ys = [0.15, 2, 4, 6, 8, 10, 12].filter((y) => y <= Ht);
  [0, 1, 2, 6, 7].forEach((fi) => {
    const { a, b } = FACES[fi];
    const f = new Face(bag, a, b);
    const skip = fi === 0 ? [f.len / 2 - 5, f.len / 2 + 5] : null;   // marquesina del acceso
    const spans = skip ? [[0, skip[0]], [skip[1], f.len]] : [[0, f.len]];
    for (const [s0, s1] of spans) {
      const n = Math.max(1, Math.round((s1 - s0) / 2.5));
      for (let k = 0; k <= n; k++) {
        const s = s0 + ((s1 - s0) * k) / n;
        for (const t of [t0, t1]) f.box("metal", s - 0.025, s + 0.025, 0, Ht, t - 0.025, t + 0.025);
        for (const y of ys) f.box("metal", s - 0.02, s + 0.02, y - 0.02, y + 0.02, t0, t1);   // travesaños
        if (k < n && k % 3 === 0) {                                      // diagonales
          const sb = s0 + ((s1 - s0) * (k + 1)) / n;
          for (let y = 0; y + 2 <= Ht; y += 4) {
            const [x1, z1] = f.at(s, t1), [x2, z2] = f.at(sb, t1);
            bag.rod("metal", [x1, y + 0.2, z1], [x2, y + 2, z2], 0.022);
          }
        }
      }
      for (const y of ys) for (const t of [t0, t1]) f.box("metal", s0, s1, y - 0.025, y + 0.025, t - 0.025, t + 0.025);
      for (const y of ys.slice(1, -1)) f.box("plank", s0, s1, y + 0.03, y + 0.08, t0 + 0.05, t1 - 0.05);
      for (const y of ys.slice(1)) f.box("safety", s0, s1, y + 0.95, y + 1.0, t1 + 0.03, t1 + 0.07);
    }
  });
}

/** Grúa torre: mástil fijo y la parte que gira (pluma, contrapluma, cabina, gancho). */
export const CRANE = { x: 2, z: -7.5, h: 30 };
export function buildCraneMast(bag) {
  const { x, z, h } = CRANE, a = 0.8, seg = 1.6;
  bag.aabb("concrete", x - 2.2, 0, z - 2.2, x + 2.2, 1.0, z + 2.2);
  const c = [[-a, -a], [a, -a], [a, a], [-a, a]];
  for (const [dx, dz] of c) bag.rod("crane", [x + dx, 1, z + dz], [x + dx, h, z + dz], 0.07);
  for (let y = 1; y < h; y += seg) {
    for (let i = 0; i < 4; i++) {
      const [ax, az] = c[i], [bx, bz] = c[(i + 1) % 4];
      bag.rod("crane", [x + ax, y, z + az], [x + bx, y, z + bz], 0.035);
      bag.rod("crane", [x + ax, y, z + az], [x + bx, Math.min(h, y + seg), z + bz], 0.03);
    }
  }
}
export function buildCraneTop(bag) {
  // coordenadas locales: (0,0,0) = eje del mástil en su punta; la pluma apunta a +x
  bag.aabb("crane", -1.1, 0, -1.1, 1.1, 1.0, 1.1);                        // corona de giro
  bag.aabb("cab", 0.4, 0.2, 1.1, 2.2, 2.2, 2.7);                           // cabina
  bag.aabb("glass", 2.2, 0.9, 1.25, 2.24, 2.0, 2.55);
  const apex = [0, 7, 0];
  for (const [dx, dz] of [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]]) bag.rod("crane", [dx, 1, dz], apex, 0.06);
  // pluma: sección triangular de 46 m
  const J = 46, s = 2;
  const lo = (x, sg) => [x, 1.0, sg * 0.6], hi = (x) => [x, 2.2, 0];
  bag.rod("crane", lo(1, -1), lo(J, -1), 0.06);
  bag.rod("crane", lo(1, 1), lo(J, 1), 0.06);
  bag.rod("crane", hi(1), hi(J - 1), 0.06);
  for (let x = 1; x + s <= J; x += s) {
    bag.rod("crane", lo(x, -1), lo(x, 1), 0.03);
    bag.rod("crane", lo(x, -1), hi(x + s / 2), 0.03);
    bag.rod("crane", lo(x, 1), hi(x + s / 2), 0.03);
    bag.rod("crane", hi(x + s / 2), lo(x + s, -1), 0.03);
    bag.rod("crane", hi(x + s / 2), lo(x + s, 1), 0.03);
  }
  // contrapluma con contrapeso
  bag.rod("crane", [-1, 1.0, -0.7], [-13, 1.0, -0.7], 0.07);
  bag.rod("crane", [-1, 1.0, 0.7], [-13, 1.0, 0.7], 0.07);
  for (let x = -1; x >= -13; x -= 2) bag.rod("crane", [x, 1.0, -0.7], [x, 1.0, 0.7], 0.03);
  bag.aabb("plank", -12, 1.06, -0.7, -1, 1.12, 0.7);
  bag.aabb("concrete", -13, -1.4, -1.1, -10, 1.0, 1.1);
  // tirantes desde la punta de la torre
  bag.rod("metal", apex, hi(22), 0.03);
  bag.rod("metal", apex, hi(J - 1), 0.025);
  bag.rod("metal", apex, [-13, 1.0, 0], 0.035);
  // carro, cable y gancho con una carga de varilla
  const tx = 30;
  bag.aabb("crane", tx - 0.7, 0.7, -0.6, tx + 0.7, 1.0, 0.6);
  bag.rod("metal", [tx, 0.7, 0], [tx, -15, 0], 0.02);
  bag.aabb("crane", tx - 0.35, -15.8, -0.25, tx + 0.35, -15, 0.25);
  bag.rod("metal", [tx, -15.8, 0], [tx - 1.6, -17.5, 0], 0.012);
  bag.rod("metal", [tx, -15.8, 0], [tx + 1.6, -17.5, 0], 0.012);
  for (let i = 0; i < 6; i++) bag.aabb("rebar", tx - 2, -17.6 - i * 0.05, -0.3 + i * 0.1, tx + 2, -17.55 - i * 0.05, -0.27 + i * 0.1);
}
