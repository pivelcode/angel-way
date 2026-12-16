// Vegetación con aspecto de render (A-13): palmas con fronda pinnada, árboles de copa por tarjetas,
// arbustos con flor. Todo procedural: las hojas se dibujan en canvas y nada se descarga.
//
// Truco de follaje: las tarjetas llevan la normal de la copa (desde el centro hacia afuera, un poco hacia arriba),
// no la de su plano. Así la copa se ilumina como un volumen. El color de vértice oscurece el interior y la
// parte baja de cada copa: es la oclusión que en una foto da la profundidad.
import * as THREE from "three";

// ---------- texturas
function canvas(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  return c;
}
function tex(c, { srgb = true, repeat = false } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;

export function makeNatureTextures(rand) {
  const T = {};

  // fronda de palma vista desde arriba: raquis al centro (v = 0 base, v = 1 punta) y foliolos a los lados
  T.frond = tex(canvas(256, 1024, (g, w, h) => {
    for (let i = 0; i < 220; i++) {
      const v = 0.04 + (i / 220) * 0.94;
      const y = h * (1 - v);
      const side = i % 2 ? 1 : -1;
      const len = w * 0.5 * Math.sin(Math.PI * Math.min(1, v * 1.15)) * (0.85 + rand() * 0.25);
      const ang = (0.95 + rand() * 0.25) * side;               // los foliolos apuntan hacia la punta
      const ex = w / 2 + Math.sin(ang) * len, ey = y - Math.cos(Math.abs(ang)) * len * 0.55;
      const L = 30 + rand() * 18;
      g.strokeStyle = hsl(88 + rand() * 18, 38 + rand() * 18, L);
      g.lineWidth = 6 + rand() * 4;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(w / 2, y);
      g.quadraticCurveTo(w / 2 + (ex - w / 2) * 0.5, y - len * 0.1, ex, ey);
      g.stroke();
      g.strokeStyle = hsl(80, 30, L + 12, 0.5);                // brillo del nervio de cada foliolo
      g.lineWidth = 1;
      g.stroke();
    }
    g.strokeStyle = hsl(60, 25, 55);                           // raquis
    g.lineWidth = 6;
    g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, h * 0.02); g.stroke();
  }));

  // racimo de hojas anchas, con hueco transparente alrededor
  const clump = (hue, flowers) => tex(canvas(512, 512, (g, w) => {
    for (let i = 0; i < 900; i++) {
      const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * w * 0.42;
      const x = w / 2 + Math.cos(a) * d, y = w / 2 + Math.sin(a) * d * 0.9;
      const shade = 1 - d / (w * 0.42);                         // más claras en el centro del racimo
      g.save();
      g.translate(x, y);
      g.rotate(rand() * Math.PI * 2);
      const s = 13 + rand() * 12;
      g.fillStyle = hsl(hue + rand() * 22 - 8, 40 + rand() * 20, 20 + shade * 16 + rand() * 12);
      g.beginPath();
      g.ellipse(0, 0, s, s * 0.42, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = hsl(hue, 30, 55, 0.18);
      g.beginPath(); g.ellipse(-s * 0.2, -s * 0.1, s * 0.5, s * 0.15, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    if (flowers) {
      for (let i = 0; i < 260; i++) {
        const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * w * 0.4;
        const [fh, fs, fl] = flowers[(rand() * flowers.length) | 0];
        g.fillStyle = hsl(fh + rand() * 10, fs, fl + rand() * 12);
        g.beginPath();
        g.arc(w / 2 + Math.cos(a) * d, w / 2 + Math.sin(a) * d * 0.9, 3 + rand() * 5, 0, Math.PI * 2);
        g.fill();
      }
    }
  }));
  T.canopy = clump(100);
  T.bloom = clump(105, [[322, 70, 52], [330, 75, 60], [0, 0, 96], [45, 80, 72]]);   // buganvilia, blanca, amarilla

  // corteza de palma: anillos
  T.palmBark = tex(canvas(128, 512, (g, w, h) => {
    g.fillStyle = "#8b7d6b"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 10 + rand() * 6) {
      g.fillStyle = hsl(32, 14, 30 + rand() * 12, 0.75); g.fillRect(0, y, w, 2 + rand() * 2);
      g.fillStyle = hsl(35, 18, 62, 0.35); g.fillRect(0, y + 3, w, 2);
    }
    for (let i = 0; i < 1500; i++) { g.fillStyle = rand() < 0.5 ? "rgba(255,255,255,.08)" : "rgba(0,0,0,.1)"; g.fillRect(rand() * w, rand() * h, 2, 1); }
  }), { repeat: true });
  T.palmBark.wrapS = T.palmBark.wrapT = THREE.RepeatWrapping;

  T.bark = tex(canvas(128, 256, (g, w, h) => {
    g.fillStyle = "#6f6152"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { g.fillStyle = hsl(30, 12, 22 + rand() * 25, 0.6); g.fillRect(rand() * w, 0, 1 + rand() * 3, h); }
  }));
  T.bark.wrapS = T.bark.wrapT = THREE.RepeatWrapping;

  // matas de pasto para los bordes de los prados (rompen la línea recta entre césped y adoquín)
  T.tuft = tex(canvas(256, 128, (g, w, h) => {
    for (let i = 0; i < 160; i++) {
      const x = rand() * w, hh = h * (0.45 + rand() * 0.55), lean = (rand() - 0.5) * 30;
      g.strokeStyle = hsl(85 + rand() * 25, 40, 24 + rand() * 18);
      g.lineWidth = 1.5 + rand() * 1.5;
      g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + lean * 0.3, h - hh * 0.6, x + lean, h - hh); g.stroke();
    }
  }));
  return T;
}

export function natureMaterials(T) {
  const foliage = (map, o = {}) => new THREE.MeshStandardMaterial({
    map, alphaTest: 0.3, alphaToCoverage: true, side: THREE.DoubleSide, vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.45,
    emissive: 0x16240a, emissiveMap: map,          // luz que atraviesa la hoja: el follaje a contraluz no queda negro
    ...o,
  });
  return {
    frond: foliage(T.frond, { color: 0x92b874 }),
    canopy: foliage(T.canopy, { color: 0xc4d6b0 }),
    bloom: foliage(T.bloom),
    grassTuft: foliage(T.tuft, { roughness: 0.9 }),
    palmBark: new THREE.MeshStandardMaterial({ map: T.palmBark, roughness: 0.95, vertexColors: true }),
    bark: new THREE.MeshStandardMaterial({ map: T.bark, roughness: 0.95, vertexColors: true }),
    bushCore: new THREE.MeshStandardMaterial({ color: 0x1f3519, roughness: 1, vertexColors: true }),
  };
}

// ---------- geometría
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);

/** malla desde arreglos; color de vértice obligatorio para que todas las piezas de un material se puedan unir */
function mesh(pos, nor, uv, col, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

/** tubo cónico a lo largo de una curva, con UV en metros (la corteza no se estira) */
function taperTube(curve, r0, r1, segs, sides, color, vTile = 1) {
  const pos = [], nor = [], uv = [], col = [], idx = [];
  const frames = curve.computeFrenetFrames(segs, false);
  const len = curve.getLength();
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, p = curve.getPointAt(t);
    const r = r0 + (r1 - r0) * t + (t < 0.08 ? (0.08 - t) * 2.2 * r0 : 0);   // ensanche en la base
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const n = frames.normals[i].clone().multiplyScalar(Math.cos(a)).add(frames.binormals[i].clone().multiplyScalar(Math.sin(a)));
      pos.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r);
      nor.push(n.x, n.y, n.z);
      uv.push(j / sides, (t * len) / vTile);
      const k = color * (0.75 + 0.25 * t);                      // la base más oscura
      col.push(k, k, k);
    }
  }
  for (let i = 0; i < segs; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, b = a + sides + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  return mesh(pos, nor, uv, col, idx);
}

/**
 * Palma real: tronco curvo con anillos y corona de frondas arqueadas, plegadas en V.
 * Firma igual a la anterior para no tocar site.js.
 */
export function palm(bag, x, z, h, rand) {
  const lean = 0.25 + rand() * 0.9, dir = rand() * Math.PI * 2;
  const top = V(x + Math.cos(dir) * lean, h, z + Math.sin(dir) * lean);
  const curve = new THREE.QuadraticBezierCurve3(V(x, 0, z), V(x + Math.cos(dir) * lean * 0.1, h * 0.55, z + Math.sin(dir) * lean * 0.1), top);
  bag.put("palmBark", taperTube(curve, 0.2, 0.15, 10, 8, 0.85 + rand() * 0.25, 1.6));
  // cabeza: el capitel verde donde nacen las frondas
  const crown = taperTube(new THREE.LineCurve3(top.clone().add(V(0, -0.6, 0)), top.clone().add(V(0, 0.15, 0))), 0.17, 0.22, 2, 8, 0.7, 1);
  bag.put("palmBark", crown);

  const n = 15 + ((rand() * 6) | 0), L = 2.8 + h * 0.15 + rand() * 0.5;
  for (let i = 0; i < n; i++) {
    const az = (i / n) * Math.PI * 2 + rand() * 0.5;
    const old = i % 3 === 0 && rand() < 0.6;                    // algunas frondas viejas, más caídas y amarillas
    const rise = old ? -0.35 - rand() * 0.4 : 0.15 + rand() * 0.75;
    bag.put("frond", frond(top, az, rise, L * (old ? 0.9 : 1), old, rand));
  }
}

function frond(origin, az, rise, L, old, rand) {
  const segs = 9, W = 0.85 + rand() * 0.2, fold = 0.22;
  const d = V(Math.cos(az), 0, Math.sin(az)), side = V(-d.z, 0, d.x);
  const pos = [], nor = [], uv = [], col = [], idx = [];
  let p = origin.clone(), ang = rise;
  const tint = old ? [1.05, 0.92, 0.55] : [0.9 + rand() * 0.15, 1, 0.85 + rand() * 0.15];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    if (i > 0) {
      const step = L / segs;
      p = p.clone().add(d.clone().multiplyScalar(Math.cos(ang) * step)).add(V(0, Math.sin(ang) * step, 0));
      ang -= (old ? 0.24 : 0.17) * (0.8 + t);                   // la gravedad arquea la fronda hacia la punta
    }
    const w = W * Math.min(1, t * 3.2 + 0.08);
    const droop = fold * w;
    const tangent = d.clone().multiplyScalar(Math.cos(ang)).add(V(0, Math.sin(ang), 0));
    const n0 = tangent.clone().cross(side).negate().normalize();  // normal del plano de la fronda, hacia arriba
    const nn = n0.clone().multiplyScalar(0.5).add(UP.clone().multiplyScalar(0.6)).add(d.clone().multiplyScalar(0.25)).normalize();
    for (const [s, u, dy] of [[-1, 0, -droop], [0, 0.5, 0], [1, 1, -droop]]) {
      const q = p.clone().add(side.clone().multiplyScalar(s * w)).add(V(0, dy, 0));
      pos.push(q.x, q.y, q.z);
      nor.push(nn.x, nn.y, nn.z);
      uv.push(u, t);
      const k = 0.55 + 0.45 * Math.min(1, t * 1.6);              // la base de la fronda, a la sombra de la corona
      col.push(tint[0] * k, tint[1] * k, tint[2] * k);
    }
  }
  for (let i = 0; i < segs; i++) {
    const a = i * 3;
    idx.push(a, a + 3, a + 1, a + 3, a + 4, a + 1, a + 1, a + 4, a + 2, a + 4, a + 5, a + 2);
  }
  return mesh(pos, nor, uv, col, idx);
}

/** nube de tarjetas dentro de un elipsoide, con normal de volumen y oscurecimiento interior */
function cards(center, rx, ry, rz, count, size, rand, hueJitter = 0.1, lift = 0.25) {
  const pos = [], nor = [], uv = [], col = [], idx = [];
  const e = new THREE.Euler(), m = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    // más tarjetas cerca de la superficie: la copa es una cáscara, no un bloque
    const u = rand() * 2 - 1, a = rand() * Math.PI * 2, r = 0.55 + 0.45 * Math.cbrt(rand());
    const s = Math.sqrt(1 - u * u);
    const off = V(Math.cos(a) * s * rx * r, u * ry * r, Math.sin(a) * s * rz * r);
    const c = center.clone().add(off);
    const nn = V(off.x / rx, off.y / ry + lift, off.z / rz).normalize();
    const k = 0.42 + 0.38 * (u * 0.5 + 0.5) + 0.2 * r;          // abajo y adentro, más oscuro
    const j = 1 + (rand() - 0.5) * hueJitter;
    e.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
    m.makeRotationFromEuler(e);
    const sz = size * (0.75 + rand() * 0.5);
    const base = pos.length / 3;
    for (const [qx, qy, tu, tv] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) {
      const q = V(qx * sz / 2, qy * sz / 2, 0).applyMatrix4(m).add(c);
      pos.push(q.x, q.y, q.z);
      nor.push(nn.x, nn.y, nn.z);
      uv.push(tu, tv);
      col.push(k * j * 0.96, k, k * (2 - j) * 0.92);
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return mesh(pos, nor, uv, col, idx);
}

/** árbol de copa redonda (calle y fondo): tronco, tres ramas y copa por tarjetas */
export function tree(bag, x, z, r, rand) {
  const h = r * 1.15;
  const lean = V((rand() - 0.5) * 0.4, 0, (rand() - 0.5) * 0.4);
  const top = V(x, h, z).add(lean);
  bag.put("bark", taperTube(new THREE.QuadraticBezierCurve3(V(x, 0, z), V(x, h * 0.5, z), top), 0.12 + r * 0.03, 0.08, 5, 6, 1, 1.2));
  for (let i = 0; i < 3; i++) {
    const a = rand() * Math.PI * 2;
    const end = top.clone().add(V(Math.cos(a) * r * 0.55, r * 0.5, Math.sin(a) * r * 0.55));
    bag.put("bark", taperTube(new THREE.LineCurve3(top, end), 0.07, 0.03, 2, 5, 1, 1.2));
  }
  const c = top.clone().add(V(0, r * 0.62, 0));
  bag.put("canopy", cards(c, r, r * 0.78, r, Math.round(16 + r * r * 5), 1.5 + r * 0.25, rand));
  // núcleo oscuro: tapa el cielo que se vería entre tarjetas
  const core = new THREE.IcosahedronGeometry(r * 0.62, 1);
  core.scale(1, 0.75, 1);
  core.translate(c.x, c.y, c.z);
  paint(core, 0.55);
  bag.put("bushCore", core);
}

/** arbusto o mata con flor; y es la altura del suelo donde se apoya */
export function bush(bag, x, y, z, r, rand, kind = "canopy") {
  const c = V(x, y + r * 0.62, z);
  bag.put(kind, cards(c, r * 1.05, r * 0.7, r * 1.05, Math.round(7 + r * r * 14), 0.55 + r * 0.45, rand, 0.12, 0.45));
  const core = new THREE.IcosahedronGeometry(r * 0.8, 1);
  core.scale(1, 0.62, 1);
  core.translate(c.x, c.y - r * 0.08, c.z);
  paint(core, 0.6);
  bag.put("bushCore", core);
}

/** seto recortado: bloque redondeado y, encima, tarjetas para romper la arista */
export function hedge(bag, x0, z0, x1, z1, hgt, wid, rand) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 0.9));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
    bag.put("canopy", cards(V(x, hgt * 0.6, z), 0.55, hgt * 0.45, 0.55, 9, 0.6, rand, 0.06, 0.5));
  }
  const g = new THREE.BoxGeometry(Math.abs(x1 - x0) || wid, hgt * 0.85, Math.abs(z1 - z0) || wid, Math.max(1, n), 1, 1);
  g.translate((x0 + x1) / 2, hgt * 0.42, (z0 + z1) / 2);
  paint(g, 0.75);
  bag.put("bushCore", g);
}

/** matas de pasto: dos tarjetas cruzadas, para los bordes */
export function tuft(bag, x, z, s, rand) {
  for (let k = 0; k < 2; k++) {
    const g = new THREE.PlaneGeometry(s * 1.6, s * 0.7);
    g.translate(0, s * 0.35, 0);
    g.rotateY(rand() * Math.PI + k * Math.PI / 2);
    g.translate(x, 0, z);
    const n = g.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    paint(g, 0.85);
    bag.put("grassTuft", g);
  }
}

function paint(g, k) {
  const n = g.attributes.position.count, col = new Float32Array(n * 3).fill(k);
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
}
