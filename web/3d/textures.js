// Texturas procedurales (canvas): estuco, adoquín, césped, tierra, concreto, asfalto,
// grava de cubierta y madera. No se descarga ninguna imagen.
// Cada textura dice cuántos metros mide un mosaico (`tile`); kit.js calcula las UV
// desde la posición en el mundo para que no se estiren en cajas de distinto tamaño.
import * as THREE from "three";
import { rng } from "./kit.js";

function canvasTex(size, draw, { srgb = true } = {}) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const hex = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;

/** ruido de puntos: base + n manchas de tamaño y tono variables */
function speckle(g, s, base, n, spread, rmin, rmax, rand, alpha = 0.5) {
  g.fillStyle = hex(...base);
  g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) {
    const k = (rand() - 0.5) * spread;
    g.globalAlpha = alpha * rand();
    g.fillStyle = hex(base[0] + k, base[1] + k, base[2] + k);
    const r = rmin + rand() * (rmax - rmin), x = rand() * s, y = rand() * s;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    // repetir en los bordes para que el mosaico no tenga costura
    if (x < r) { g.beginPath(); g.arc(x + s, y, r, 0, Math.PI * 2); g.fill(); }
    if (y < r) { g.beginPath(); g.arc(x, y + s, r, 0, Math.PI * 2); g.fill(); }
  }
  g.globalAlpha = 1;
}

export function makeTextures() {
  const r = rng(5);
  const T = {};

  T.stucco = canvasTex(512, (g, s) => speckle(g, s, [242, 237, 227], 5000, 16, 0.5, 2.2, r, 0.35));
  T.stucco.userData = { tile: 3 };

  T.roof = canvasTex(256, (g, s) => speckle(g, s, [196, 194, 188], 4000, 50, 0.6, 1.8, r, 0.8));
  T.roof.userData = { tile: 2 };

  T.paver = canvasTex(512, (g, s) => {
    g.fillStyle = "#bdb4a3";                         // junta
    g.fillRect(0, 0, s, s);
    const rows = 8, cols = 4, h = s / rows, w = s / cols;
    for (let y = 0; y < rows; y++) {
      for (let x = -1; x < cols; x++) {
        const off = (y % 2) * w / 2, k = (r() - 0.5) * 18;
        g.fillStyle = hex(220 + k, 212 + k, 196 + k);
        g.fillRect(x * w + off + 2, y * h + 2, w - 4, h - 4);
      }
    }
    g.globalAlpha = 0.25;
    for (let i = 0; i < 1500; i++) { g.fillStyle = r() < 0.5 ? "#fff" : "#9c9384"; g.fillRect(r() * s, r() * s, 1.5, 1.5); }
    g.globalAlpha = 1;
  });
  T.paver.userData = { tile: 2.4 };

  const grass = (base) => canvasTex(512, (g, s) => {
    speckle(g, s, base, 2500, 40, 4, 16, r, 0.35);
    g.globalAlpha = 0.5;
    for (let i = 0; i < 9000; i++) {               // briznas
      const k = (r() - 0.5) * 60;
      g.fillStyle = hex(base[0] + k * 0.6, base[1] + k, base[2] + k * 0.4);
      g.fillRect(r() * s, r() * s, 1.2, 3);
    }
    g.globalAlpha = 1;
  });
  T.grass = grass([118, 150, 84]);
  T.grass.userData = { tile: 6 };
  T.lawn = grass([104, 152, 70]);
  T.lawn.userData = { tile: 4 };

  T.dirt = canvasTex(512, (g, s) => {
    speckle(g, s, [150, 120, 88], 1800, 50, 6, 26, r, 0.35);
    speckle2(g, s, 6000, r);
  });
  T.dirt.userData = { tile: 7 };

  T.concrete = canvasTex(512, (g, s) => {
    speckle(g, s, [190, 186, 178], 900, 26, 10, 40, r, 0.25);
    speckle2(g, s, 3000, r, 0.2);
    g.strokeStyle = "rgba(120,116,108,.35)";       // juntas de encofrado
    g.lineWidth = 2;
    g.strokeRect(1, 1, s - 2, s - 2);
  });
  T.concrete.userData = { tile: 2.4 };

  T.asphalt = canvasTex(256, (g, s) => speckle(g, s, [62, 64, 68], 4000, 40, 0.5, 1.6, r, 0.7));
  T.asphalt.userData = { tile: 3 };

  T.wood = canvasTex(256, (g, s) => {
    g.fillStyle = "#a5734a";
    g.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 2) {
      g.globalAlpha = 0.25 * r();
      g.fillStyle = r() < 0.5 ? "#7d5233" : "#c08a5c";
      g.fillRect(0, y, s, 1 + r() * 2);
    }
    g.globalAlpha = 0.6;
    g.fillStyle = "#5e3c24";
    for (let y = 0; y < s; y += s / 8) g.fillRect(0, y, s, 2);   // tablillas
    g.globalAlpha = 1;
  });
  T.wood.userData = { tile: 1.6 };

  return T;
}

/** granos finos claros y oscuros encima de lo que ya hay */
function speckle2(g, s, n, r, a = 0.35) {
  g.globalAlpha = a;
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? "#ffffff" : "#3d3428"; g.fillRect(r() * s, r() * s, 1.3, 1.3); }
  g.globalAlpha = 1;
}
