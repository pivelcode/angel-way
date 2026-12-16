// Utilidades de modelado: juntar geometrías por material y ubicar piezas
// sobre una fachada con coordenadas locales (s a lo largo, y arriba, t hacia afuera).
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const m4 = new THREE.Matrix4();
const q = new THREE.Quaternion();
const up = new THREE.Vector3(0, 1, 0);

/** Junta piezas por material y al final crea una malla por material. */
export class Bag {
  constructor() { this.parts = new Map(); }

  put(key, geo) {
    if (!this.parts.has(key)) this.parts.set(key, []);
    // todo sin índice: así se pueden mezclar cajas con icosaedros en una sola malla
    this.parts.get(key).push(geo.index ? geo.toNonIndexed() : geo);
  }

  /** caja por centro y tamaño, girada `rot` alrededor de Y */
  box(key, [sx, sy, sz], [x, y, z], rot = 0) {
    const g = new THREE.BoxGeometry(sx, sy, sz);
    if (rot) g.rotateY(rot);
    g.translate(x, y, z);
    this.put(key, g);
  }

  /** caja por esquinas (sin giro) */
  aabb(key, x0, y0, z0, x1, y1, z1) {
    this.box(key, [x1 - x0, y1 - y0, z1 - z0], [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]);
  }

  /** barra (tubo de 6 caras) entre dos puntos: andamios y celosías de la grúa */
  rod(key, p1, p2, r = 0.03) {
    const a = new THREE.Vector3(...p1), b = new THREE.Vector3(...p2);
    const d = b.clone().sub(a);
    const g = new THREE.CylinderGeometry(r, r, d.length(), 6);
    q.setFromUnitVectors(up, d.normalize());
    m4.compose(a.add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
    this.geo(key, g, m4);
  }

  geo(key, g, matrix) {
    if (matrix) g.applyMatrix4(matrix);
    this.put(key, g);
  }

  build(materials, { shadows = true } = {}) {
    const group = new THREE.Group();
    for (const [key, list] of this.parts) {
      const mat = materials[key];
      if (!mat) throw new Error(`falta el material «${key}»`);
      const geo = mergeGeometries(list, false);
      const tile = (mat.map || mat.emissiveMap || mat.normalMap)?.userData?.tile;
      if (tile) worldUV(geo, tile);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.name = key;
      mesh.castShadow = shadows && !mat.transparent;
      mesh.receiveShadow = shadows;
      group.add(mesh);
    }
    return group;
  }
}

/**
 * Una fachada: segmento de A a B en planta. La normal hacia afuera es
 * n = (u.z, −u.x), con u = dirección de A a B.
 */
export class Face {
  constructor(bag, [ax, az], [bx, bz]) {
    this.bag = bag;
    this.a = new THREE.Vector2(ax, az);
    const d = new THREE.Vector2(bx - ax, bz - az);
    this.len = d.length();
    this.u = d.clone().normalize();
    this.n = new THREE.Vector2(this.u.y, -this.u.x);
    this.rot = Math.atan2(-this.u.y, this.u.x);
  }

  /** punto en planta a s metros de A y t metros hacia afuera */
  at(s, t) {
    return [this.a.x + this.u.x * s + this.n.x * t, this.a.y + this.u.y * s + this.n.y * t];
  }

  /** caja por rangos locales: s ∈ [s0,s1], y ∈ [y0,y1], t ∈ [t0,t1] */
  box(key, s0, s1, y0, y1, t0, t1) {
    if (s1 - s0 <= 0 || y1 - y0 <= 0 || t1 - t0 <= 0) return;
    const [x, z] = this.at((s0 + s1) / 2, (t0 + t1) / 2);
    this.bag.box(key, [s1 - s0, y1 - y0, t1 - t0], [x, (y0 + y1) / 2, z], this.rot);
  }

  /** disco o anillo perpendicular a la fachada (ojo de buey) */
  disc(key, s, y, t, r, depth = 0.06) {
    const g = new THREE.CylinderGeometry(r, r, depth, 28);
    g.rotateX(Math.PI / 2);
    const [x, z] = this.at(s, t);
    q.setFromAxisAngle(up, this.rot);
    m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
    this.bag.geo(key, g, m4);
  }

  ring(key, s, y, t, r, tube) {
    const g = new THREE.TorusGeometry(r, tube, 8, 32);
    const [x, z] = this.at(s, t);
    q.setFromAxisAngle(up, this.rot);
    m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
    this.bag.geo(key, g, m4);
  }
}

/**
 * UV desde la posición en el mundo (proyección por caja): cada cara toma las dos
 * coordenadas del plano en que mira, divididas por el tamaño del mosaico en metros.
 * Así una textura se ve a la misma escala en una caja de 1 m y en una de 60 m.
 */
export function worldUV(geo, tile) {
  const p = geo.attributes.position, n = geo.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); }
    else if (ax >= az) { u = p.getZ(i); v = p.getY(i); }
    else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u / tile; uv[i * 2 + 1] = v / tile;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

/** generador pseudoaleatorio con semilla: el modelo sale igual siempre */
export function rng(seed = 7) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
