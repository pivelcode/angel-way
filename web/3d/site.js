// Entorno: patio con piscina, cabana de baños, deck, jardineras, palmeras,
// calle al oeste y vegetación tropical alrededor.
import * as THREE from "three";
import { P } from "./params.js";
import { LAYOUT } from "./building.js";
import { rng } from "./kit.js";

const { R, IN_N, IN_S, IN_W } = LAYOUT;

export function palm(bag, x, z, h, rand) {
  const lean = (rand() - 0.5) * 0.25, dir = rand() * Math.PI * 2;
  const trunk = new THREE.CylinderGeometry(0.16, 0.24, h, 8, 4);
  trunk.translate(0, h / 2, 0);
  trunk.rotateZ(lean);
  trunk.rotateY(dir);
  trunk.translate(x, 0, z);
  bag.put("trunk", trunk);
  const top = new THREE.Vector3(0, h, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), lean)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), dir).add(new THREE.Vector3(x, 0, z));
  const n = 9;
  for (let i = 0; i < n; i++) {
    const g = new THREE.SphereGeometry(1, 8, 4);
    g.scale(0.32, 0.05, 1.9);
    g.translate(0, 0, 1.75);
    g.rotateX(0.35 + rand() * 0.35);          // las hojas caen
    g.rotateY((i / n) * Math.PI * 2 + rand() * 0.4);
    g.translate(top.x, top.y, top.z);
    bag.put("palm", g);
  }
}

export function tree(bag, x, z, r, rand) {
  const h = r * 1.3;
  bag.box("trunk", [0.25, h, 0.25], [x, h / 2, z]);
  const g = new THREE.IcosahedronGeometry(r, 1);
  g.scale(1, 0.85 + rand() * 0.25, 1);
  g.translate(x, h + r * 0.7, z);
  bag.put(rand() < 0.5 ? "leaf" : "leaf2", g);
}

export function shrub(bag, x, y, z, r, key = "hedge") {
  const g = new THREE.IcosahedronGeometry(r, 1);
  g.scale(1, 0.8, 1);
  g.translate(x, y + r * 0.7, z);
  bag.put(key, g);
}

function planter(bag, x, z, s = 1.2) {
  bag.box("concrete", [s, 0.6, s], [x, 0.3, z]);
  shrub(bag, x, 0.55, z, s * 0.42, "flower");
}

function lounger(bag, x, z, rot) {
  bag.box("white", [0.7, 0.3, 1.9], [x, 0.3, z], rot);
  const back = new THREE.BoxGeometry(0.7, 0.08, 0.7);
  back.rotateX(-0.9);
  back.translate(0, 0.55, -0.75);
  back.rotateY(rot);
  back.translate(x, 0, z);
  bag.put("white", back);
}

function umbrella(bag, x, z) {
  bag.box("dark", [0.06, 2.4, 0.06], [x, 1.2, z]);
  const c = new THREE.ConeGeometry(1.4, 0.55, 12, 1, true);
  c.translate(x, 2.45, z);
  bag.put("canvas", c);
}

/** Lo que está antes y después de la obra: suelo general, calle, andén y vegetación de fondo. */
export function buildSurroundings(bag) {
  const rand = rng(29);
  bag.aabb("grass", -160, -0.06, -160, 160, -0.01, 160);
  bag.aabb("asphalt", -58, -0.01, -160, -44, 0.01, 160);
  bag.aabb("concrete", -44, 0, -160, -40, 0.15, 160);         // anden de la calle
  for (let z = -150; z <= 150; z += 6) bag.aabb("white", -51.1, 0.011, z, -50.9, 0.015, z + 3); // línea de la vía

  // árboles de la calle
  for (let z = -80; z <= 80; z += 11) tree(bag, -42, z + rand() * 2, 2.0 + rand() * 0.6, rand);

  // vegetación tropical alrededor del lote (fondo)
  for (let i = 0; i < 150; i++) {
    const a = rand() * Math.PI * 2, d = 50 + rand() * 70;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (x < -36 && x > -62) continue;                      // la calle queda libre
    if (x > 34 && Math.abs(z) < 55 && d < 110) continue;   // frente abierto al este: no tapa las vistas
    if (x > 34 && z < -34 && d < 95) continue;             // ni la vista de la esquina noreste
    if (rand() < 0.45) palm(bag, x, z, 8 + rand() * 5, rand);
    else tree(bag, x, z, 2.5 + rand() * 2.5, rand);
  }
}

/** El paisajismo del proyecto terminado: deck, patio, piscina, cabana, palmeras y setos. */
export function buildLandscape(bag) {
  const rand = rng(23);

  bag.aabb("paver", -R - 3.2, -0.01, -R - 3.2, R + 3.2, 0.02, R + 3.2);
  bag.aabb("lawn", -R - 2.6, 0.02, -R - 2.6, R + 2.6, 0.04, R + 2.6);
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
                        [IN_W + 3, -7], [IN_W + 3, 7], [px, -9.5], [px, 9.5], [R + 4, -5], [R + 4, 5]]) planter(bag, x, z);

  // palmeras del patio y del frente
  for (const [x, z] of [[px - 8, -8.5], [px - 2, -8.5], [px + 4, -8.5], [px + 10, -8.5],
                        [px - 8, 8.5], [px - 2, 8.5], [px + 4, 8.5], [px + 10, 8.5],
                        [IN_W + 1.5, -10], [IN_W + 1.5, 10], [R + 5, -10], [R + 5, 10], [R + 6, -18], [R + 6, 20]]) {
    palm(bag, x, z, 7 + rand() * 2.5, rand);
  }
  for (let z = -26; z <= 26; z += 13) if (Math.abs(z) > 4) palm(bag, -R - 5, z, 8 + rand() * 2, rand);

  // setos bajos y flores en el borde del lote
  for (let i = -R; i <= R; i += 2.2) {
    shrub(bag, i, 0, -R - 2.2, 0.7, rand() < 0.3 ? "flower" : "hedge");
    shrub(bag, i, 0, R + 2.2, 0.7, rand() < 0.3 ? "flower" : "hedge");
  }
}
