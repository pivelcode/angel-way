// Entorno: patio con piscina, cabana de baños, deck, jardineras, palmeras,
// calle al oeste y vegetación tropical alrededor.
import * as THREE from "three";
import { P } from "./params.js";
import { LAYOUT } from "./building.js";
import { rng } from "./kit.js";
import { palm, tree, bush, hedge, tuft } from "./nature.js";
export { palm, tree };

// en celular el fondo lleva la mitad de vegetación
const LOW = typeof matchMedia !== "undefined" && matchMedia("(max-width: 900px), (pointer: coarse)").matches;

const { R, IN_N, IN_S, IN_W } = LAYOUT;

export function shrub(bag, x, y, z, r, key = "hedge") {
  const g = new THREE.IcosahedronGeometry(r, 1);
  g.scale(1, 0.8, 1);
  g.translate(x, y + r * 0.7, z);
  bag.put(key, g);
}

function disc(x, z, r) {
  const g = new THREE.CylinderGeometry(r, r, 0.05, 20);
  g.translate(x, 0.035, z);
  return g;
}

function planter(bag, x, z, rand, s = 1.2) {
  bag.box("concrete", [s, 0.6, s], [x, 0.3, z]);
  bush(bag, x, 0.5, z, s * 0.5, rand, "bloom");
}

function lounger(bag, x, z, rot) {
  // estructura de aluminio oscuro, patas y cojín de lino con espaldar inclinado
  const put = (key, g) => { g.rotateY(rot); g.translate(x, 0, z); bag.put(key, g); };
  const box = (key, sx, sy, sz, px, py, pz) => { const g = new THREE.BoxGeometry(sx, sy, sz); g.translate(px, py, pz); put(key, g); };
  box("dark", 0.68, 0.05, 1.95, 0, 0.3, 0);
  for (const [px, pz] of [[-0.3, -0.9], [0.3, -0.9], [-0.3, 0.9], [0.3, 0.9]]) box("dark", 0.05, 0.3, 0.05, px, 0.15, pz);
  box("cushion", 0.64, 0.08, 1.3, 0, 0.37, 0.3);
  const back = new THREE.BoxGeometry(0.64, 0.08, 0.68);
  back.rotateX(-0.75);
  back.translate(0, 0.58, -0.62);
  put("cushion", back);
}

function umbrella(bag, x, z) {
  bag.box("dark", [0.06, 2.4, 0.06], [x, 1.2, z]);
  const c = new THREE.ConeGeometry(1.45, 0.5, 8, 1, true);      // octogonal, como las de hotel
  c.translate(x, 2.45, z);
  bag.put("canvas", c);
  bag.box("dark", [0.14, 0.12, 0.14], [x, 2.72, z]);
}

/** Lo que está antes y después de la obra: suelo general, calle, andén y vegetación de fondo. */
export function buildSurroundings(bag) {
  const rand = rng(29);
  bag.aabb("grass", -160, -0.06, -160, 160, -0.01, 160);
  bag.aabb("asphalt", -58, -0.01, -160, -44, 0.01, 160);
  bag.aabb("concrete", -44, 0, -160, -40, 0.15, 160);         // anden de la calle
  for (let z = -150; z <= 150; z += 6) bag.aabb("white", -51.1, 0.011, z, -50.9, 0.015, z + 3); // línea de la vía

  // árboles de la calle, con su alcorque de césped
  for (let z = -80; z <= 80; z += 11) tree(bag, -42, z + rand() * 2, 1.9 + rand() * 0.5, rand);

  // bosque tropical alrededor del lote, como en los renders: palmas altas sobre una masa de árboles y arbustos
  const N = LOW ? 450 : 1100;
  for (let i = 0; i < N; i++) {
    const a = rand() * Math.PI * 2, d = 50 + Math.pow(rand(), 0.75) * 110;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (x < -36 && x > -62) continue;                      // la calle queda libre
    if (x > 34 && Math.abs(z) < 30 && d < 85) continue;    // frente al este: un claro para la vista del acceso
    if (x > 30 && z < -30 && Math.abs(x + z) < 24 && d < 90) continue;   // y un corredor para la vista de la esquina
    const k = rand();
    if (k < 0.42) palm(bag, x, z, 9 + rand() * 8, rand);
    else if (k < 0.72) tree(bag, x, z, 2.8 + rand() * 2.8, rand);
    else bush(bag, x, 0, z, 1.4 + rand() * 1.4, rand);         // sotobosque: tapa los troncos y el suelo
  }
}

/** El paisajismo del proyecto terminado: deck, patio, piscina, cabana, palmeras y setos. */
export function buildLandscape(bag) {
  const rand = rng(23);

  // prado cuidado alrededor del edificio, con un sendero perimetral de travertino (como en los renders)
  const E = R + 12;                                            // borde del lote paisajístico
  bag.aabb("lawn", -R - 2.6, 0.0, -E, E, 0.03, E);
  for (const zs of [-1, 1]) bag.aabb("paver", -R - 2.6, 0.03, zs > 0 ? R + 6.2 : -R - 8, E - 1, 0.045, zs > 0 ? R + 8 : -R - 6.2);
  bag.aabb("paver", R + 7.2, 0.03, -R - 8, R + 9, 0.045, R + 8);
  bag.aabb("paver", -R - 3.2, 0.02, -R - 3.2, R + 3.2, 0.035, R + 3.2);
  bag.aabb("lawn", -R - 2.6, 0.035, -R - 2.6, R + 2.6, 0.05, R + 2.6);
  bag.aabb("paver", -40, 0, -3.5, -R, 0.05, 3.5);             // acceso desde la calle

  // patio: deck en adoquín claro con franjas de césped junto a las alas
  bag.aabb("paver", IN_W, 0.02, IN_N, R + 3.2, 0.06, IN_S);
  bag.aabb("lawn", IN_W + 2, 0.06, IN_N + 0.6, R - 2, 0.08, IN_N + 3.2);
  bag.aabb("lawn", IN_W + 2, 0.06, IN_S - 3.2, R - 2, 0.08, IN_S - 0.6);
  bag.aabb("paver", R, 0, -3, R + 8, 0.05, 3);                 // acceso este, escalinata
  for (let i = 0; i < 3; i++) bag.aabb("paver", R + 3.2 + i * 0.4, 0, -3, R + 3.6 + i * 0.4, 0.06 - i * 0.02, 3);

  // piscina con borde blanco
  const { x: px, z: pz, l, w } = P.pool;
  // el agua y el borde quedan por encima del deck del patio (que llega a 0,06 m)
  bag.aabb("water", px - l / 2, 0.06, pz - w / 2, px + l / 2, 0.09, pz + w / 2);
  bag.aabb("white", px - l / 2 - 0.5, 0.06, pz - w / 2 - 0.5, px + l / 2 + 0.5, 0.16, pz - w / 2);
  bag.aabb("white", px - l / 2 - 0.5, 0.06, pz + w / 2, px + l / 2 + 0.5, 0.16, pz + w / 2 + 0.5);
  bag.aabb("white", px - l / 2 - 0.5, 0.06, pz - w / 2, px - l / 2, 0.16, pz + w / 2);
  bag.aabb("white", px + l / 2, 0.06, pz - w / 2, px + l / 2 + 0.5, 0.16, pz + w / 2);

  // camastros y sombrillas a los dos lados
  for (let i = 0; i < 6; i++) {
    const x = px - l / 2 + 1.5 + i * 3;
    lounger(bag, x, pz - w / 2 - 2.0, 0);
    lounger(bag, x, pz + w / 2 + 2.0, Math.PI);
    if (i % 2 === 0) { umbrella(bag, x + 1.5, pz - w / 2 - 2.6); umbrella(bag, x + 1.5, pz + w / 2 + 2.6); }
  }

  // cabana de baños: dos cubos unidos por una losa
  const c = P.cabana, half = c.gap / 2;
  for (const sgn of [-1, 1]) {
    const z0 = sgn * half, z1 = sgn * (half + c.cubeW);
    bag.aabb("stucco", c.x - c.cubeD / 2, 0, Math.min(z0, z1), c.x + c.cubeD / 2, c.cubeH, Math.max(z0, z1));
    bag.aabb("dark", c.x - c.cubeD / 2 - 0.05, c.cubeH, Math.min(z0, z1) - 0.05, c.x + c.cubeD / 2 + 0.05, c.cubeH + 0.1, Math.max(z0, z1) + 0.05);
    // ojo de buey hacia afuera y ventana alta hacia la piscina
    const zf = sgn * (half + c.cubeW + 0.03);
    const ring = new THREE.TorusGeometry(0.42, 0.06, 8, 28);
    ring.translate(c.x, 2.3, zf);
    bag.put("dark", ring);
    const disc = new THREE.CylinderGeometry(0.38, 0.38, 0.05, 24);
    disc.rotateX(Math.PI / 2);
    disc.translate(c.x, 2.3, zf);
    bag.put("glass", disc);
    bag.aabb("glass", c.x - c.cubeD / 2 - 0.04, 1.1, Math.min(z0, z1) + 0.6, c.x - c.cubeD / 2, 2.7, Math.max(z0, z1) - 0.6);
    bag.aabb("lamp", c.x - c.cubeD / 2 - 0.12, 2.6, sgn * (half + 0.2) - 0.08, c.x - c.cubeD / 2 - 0.05, 3.0, sgn * (half + 0.2) + 0.08);
  }
  bag.aabb("stucco", c.x - c.cubeD / 2, c.beamY, -half, c.x + c.cubeD / 2, c.beamY + 0.35, half);

  // jardineras cuadradas de concreto
  for (const [x, z] of [[c.x - 5, -7], [c.x - 5, 7], [c.x + 3, -7], [c.x + 3, 7], [px - 12, -7], [px - 12, 7],
                        [IN_W + 3, -7], [IN_W + 3, 7], [px, -9.5], [px, 9.5], [R + 4, -5], [R + 4, 5]]) planter(bag, x, z, rand);

  // palmeras del patio y del frente
  for (const [x, z] of [[px - 8, -8.5], [px - 2, -8.5], [px + 4, -8.5], [px + 10, -8.5],
                        [px - 8, 8.5], [px - 2, 8.5], [px + 4, 8.5], [px + 10, 8.5],
                        [IN_W + 1.5, -10], [IN_W + 1.5, 10], [R + 5, -10], [R + 5, 10], [R + 6, -18], [R + 6, 20]]) {
    palm(bag, x, z, 7 + rand() * 2.5, rand);
  }
  for (let z = -26; z <= 26; z += 13) if (Math.abs(z) > 4) palm(bag, -R - 5, z, 8 + rand() * 2, rand);

  // seto recortado al pie de las fachadas norte y sur, con arbustos en flor delante cada tanto
  for (const zs of [-1, 1]) {
    hedge(bag, -R, zs * (R + 1.0), R, zs * (R + 1.0), 0.9, 0.8, rand);
    for (let x = -R + 2; x <= R - 2; x += 3.1 + rand() * 1.5) {
      if (rand() < 0.55) bush(bag, x, 0.04, zs * (R + 2.1), 0.55 + rand() * 0.3, rand, rand() < 0.5 ? "bloom" : "canopy");
    }
    // borde del prado: matas de pasto ornamental
    for (let x = -R - 2; x <= R + 2; x += 1.6) tuft(bag, x + rand() * 0.6, zs * (R + 2.45), 0.55 + rand() * 0.3, rand);
  }
  // árboles ornamentales en hilera junto al sendero, cada uno con su alcorque
  const orn = (x, z) => {
    bag.put("mulch", disc(x, z, 1.1));
    tree(bag, x, z, 1.7 + rand() * 0.4, rand);
    for (let k = 0; k < 5; k++) { const a = rand() * 6.28; bush(bag, x + Math.cos(a) * 0.8, 0.04, z + Math.sin(a) * 0.8, 0.28, rand, "bloom"); }
  };
  for (let x = -R + 2; x <= R + 6; x += 10.5) { orn(x, -R - 10.2); orn(x, R + 10.2); }
  for (let z = -R + 4; z <= R - 4; z += 10.5) if (Math.abs(z) > 6) orn(R + 11, z);

  // frente a la calle: setos a los lados del acceso
  for (const zs of [-1, 1]) {
    hedge(bag, -R - 1.0, zs * 4.2, -R - 1.0, zs * (R - 1), 0.9, 0.8, rand);
    for (let z = 6; z < R - 2; z += 3.4) bush(bag, -R - 2.2, 0.04, zs * z, 0.6 + rand() * 0.3, rand, "bloom");
  }
  // franjas de césped del patio: arbustos bajos entre las palmeras
  for (const zs of [-1, 1]) for (let x = IN_W + 3; x < R - 3; x += 2.6) bush(bag, x, 0.08, zs * (IN_S - 1.9), 0.45 + rand() * 0.25, rand, rand() < 0.4 ? "bloom" : "canopy");
}
