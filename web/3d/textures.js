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

  T.stucco = canvasTex(512, (g, s) => {
    speckle(g, s, [246, 241, 232], 5000, 10, 0.5, 2.2, r, 0.3);
    // manchas muy suaves de llana: el estuco real no es un color plano
    g.globalAlpha = 0.05;
    for (let i = 0; i < 60; i++) { g.fillStyle = r() < 0.5 ? "#e6dccb" : "#ffffff"; g.beginPath(); g.arc(r() * s, r() * s, 20 + r() * 60, 0, 7); g.fill(); }
    g.globalAlpha = 1;
  });
  T.stucco.userData = { tile: 3 };
  T.stuccoN = normalFromHeight(512, (g, s) => speckle(g, s, [128, 128, 128], 9000, 90, 0.6, 2.4, r, 0.6), 2.2);
  T.stuccoN.userData = { tile: 3 };

  T.roof = canvasTex(256, (g, s) => speckle(g, s, [196, 194, 188], 4000, 50, 0.6, 1.8, r, 0.8));
  T.roof.userData = { tile: 2 };

  // travertino en formato 60 × 120 cm, trabado, con vetas
  const trav = (g, s, height) => {
    g.fillStyle = height ? "#404040" : "#c9bda7";             // junta
    g.fillRect(0, 0, s, s);
    const rows = 4, cols = 2, h = s / rows, w = s / cols;
    for (let y = 0; y < rows; y++) for (let x = -1; x < cols + 1; x++) {
      const off = (y % 2) * w / 2, k = (r() - 0.5) * 14, x0 = x * w + off + 2, y0 = y * h + 2;
      g.fillStyle = height ? "#9a9a9a" : hex(232 + k, 223 + k, 204 + k);
      g.fillRect(x0, y0, w - 4, h - 4);
      if (height) continue;
      g.save(); g.beginPath(); g.rect(x0, y0, w - 4, h - 4); g.clip();
      for (let v = 0; v < 7; v++) {                            // vetas horizontales del travertino
        g.strokeStyle = `rgba(${170 + k},${150 + k},${120 + k},${0.12 + r() * 0.18})`;
        g.lineWidth = 0.6 + r() * 1.6;
        const yy = y0 + r() * h;
        g.beginPath(); g.moveTo(x0, yy);
        for (let xx = 0; xx <= w; xx += w / 6) g.lineTo(x0 + xx, yy + (r() - 0.5) * 6);
        g.stroke();
      }
      g.restore();
    }
    if (!height) { g.globalAlpha = 0.18; for (let i = 0; i < 2500; i++) { g.fillStyle = r() < 0.5 ? "#fff" : "#8f826c"; g.fillRect(r() * s, r() * s, 1.4, 1.4); } g.globalAlpha = 1; }
  };
  T.paver = canvasTex(1024, (g, s) => trav(g, s, false));
  T.paver.userData = { tile: 2.4 };
  T.paverN = normalFromHeight(512, (g, s) => trav(g, s, true), 3);
  T.paverN.userData = { tile: 2.4 };

  T.paverOld = canvasTex(512, (g, s) => {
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
  T.paverOld.userData = { tile: 2.4 };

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
  T.grass = grass([86, 120, 58]);
  T.grass.userData = { tile: 6 };
  // prado del proyecto: césped cuidado con franjas de corte (dos pasadas de la podadora por mosaico)
  T.lawn = canvasTex(1024, (g, s) => {
    const base = [74, 122, 48];
    speckle(g, s, base, 3000, 26, 3, 10, r, 0.3);
    g.globalAlpha = 0.55;
    for (let i = 0; i < 40000; i++) {
      const k = (r() - 0.5) * 50;
      g.fillStyle = hex(base[0] + k * 0.6, base[1] + k, base[2] + k * 0.4);
      g.fillRect(r() * s, r() * s, 1, 2.5);
    }
    g.globalAlpha = 0.09;
    g.fillStyle = "#f4ffe0"; g.fillRect(0, 0, s, s / 2);       // franja clara
    g.globalAlpha = 1;
  });
  T.lawn.userData = { tile: 5 };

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

  // ondas del agua (se desplazan en el bucle)
  T.waterN = normalFromHeight(512, (g, s) => {
    g.fillStyle = "#808080"; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      const x = r() * s, y = r() * s, rad = 6 + r() * 30;
      const grd = g.createRadialGradient(x, y, 0, x, y, rad);
      const v = r() < 0.5 ? 255 : 0;
      grd.addColorStop(0, `rgba(${v},${v},${v},.12)`); grd.addColorStop(1, `rgba(${v},${v},${v},0)`);
      g.fillStyle = grd;
      for (const [dx, dy] of [[0, 0], [s, 0], [-s, 0], [0, s], [0, -s]]) { g.save(); g.translate(dx, dy); g.fillRect(x - rad, y - rad, rad * 2, rad * 2); g.restore(); }
    }
  }, 4);
  T.waterN.userData = { tile: 4 };

  // lo que se ve detrás del vidrio: muro cálido, cortina a un lado y luz del techo.
  // Un mosaico es una ventana de 3,2 m; de día brilla poco, de noche es la luz del interior.
  T.interior = canvasTex(256, (g, s) => {
    const grd = g.createLinearGradient(0, 0, 0, s);
    grd.addColorStop(0, "#fff1d6"); grd.addColorStop(0.18, "#d9b98d"); grd.addColorStop(0.75, "#8a6a4a"); grd.addColorStop(1, "#3a2c20");
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 3; i++) {                              // cortinas de lino
      const x = r() * s, w = 18 + r() * 40;
      g.fillStyle = "rgba(250,240,222,.55)"; g.fillRect(x, s * 0.05, w, s);
      g.fillStyle = "rgba(120,96,70,.25)"; for (let k = 0; k < w; k += 6) g.fillRect(x + k, s * 0.05, 2, s);
    }
    g.fillStyle = "rgba(40,30,22,.6)"; g.fillRect(s * (0.2 + r() * 0.4), s * 0.68, s * 0.3, s * 0.32);   // un mueble
    const lamp = g.createRadialGradient(s * 0.5, 0, 0, s * 0.5, 0, s * 0.5);
    lamp.addColorStop(0, "rgba(255,236,200,.9)"); lamp.addColorStop(1, "rgba(255,236,200,0)");
    g.fillStyle = lamp; g.fillRect(0, 0, s, s * 0.5);
  });
  T.interior.userData = { tile: 3.2 };
  return T;
}

/** mapa normal desde un dibujo de alturas (gris): relieve sin geometría */
function normalFromHeight(size, draw, strength = 2) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  draw(g, size);
  const src = g.getImageData(0, 0, size, size).data;
  const out = g.createImageData(size, size), d = out.data;
  const hgt = (x, y) => src[(((y + size) % size) * size + ((x + size) % size)) * 4] / 255;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = (hgt(x + 1, y) - hgt(x - 1, y)) * strength, dy = (hgt(x, y + 1) - hgt(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
    d[i] = (-dx / l * 0.5 + 0.5) * 255; d[i + 1] = (dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** granos finos claros y oscuros encima de lo que ya hay */
function speckle2(g, s, n, r, a = 0.35) {
  g.globalAlpha = a;
  for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? "#ffffff" : "#3d3428"; g.fillRect(r() * s, r() * s, 1.3, 1.3); }
  g.globalAlpha = 1;
}
