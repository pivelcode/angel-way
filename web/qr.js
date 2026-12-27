// C-18 · Código QR sin librerías ni servicios externos: el enlace no sale del navegador.
// Modo byte, corrección M (aguanta un 15 % tapado), versiones 1 a 6: hasta 106 bytes, de sobra para un enlace de la web.
const TOTAL = [0, 26, 44, 70, 100, 134, 172];   // palabras por versión
const EC = [0, 10, 16, 26, 18, 24, 16];         // de corrección por bloque
const BLOCKS = [0, 1, 1, 1, 2, 2, 4];

const EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 0x11d; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

function correction(data, n) {
  let gen = [1];
  for (let i = 0; i < n; i++) {
    const next = Array(gen.length + 1).fill(0);
    gen.forEach((g, k) => { next[k] ^= g; next[k + 1] ^= mul(g, EXP[i]); });
    gen = next;
  }
  const rem = [...data, ...Array(n).fill(0)];
  for (let i = 0; i < data.length; i++) { const f = rem[i]; if (f) gen.forEach((g, k) => { rem[i + k] ^= mul(g, f); }); }
  return rem.slice(data.length);
}

const MASKS = [
  (r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3,
  (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2, (r, c) => ((r * c) % 2) + ((r * c) % 3),
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2,
];

// cuánto cuesta leerlo: tramos largos, cuadros llenos, falsas esquinas y desbalance
function penalty(m) {
  const n = m.length, lines = [...m, ...m.map((_, c) => m.map((row) => row[c]))].map((l) => l.map(Number).join(''));
  let p = 0;
  for (const l of lines) {
    for (const run of l.match(/0{5,}|1{5,}/g) || []) p += run.length - 2;
    for (const bad of ['10111010000', '00001011101']) for (let i = l.indexOf(bad); i >= 0; i = l.indexOf(bad, i + 1)) p += 40;
  }
  for (let r = 1; r < n; r++) for (let c = 1; c < n; c++) if (m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) p += 3;
  const dark = m.flat().filter(Boolean).length / (n * n);
  return p + Math.floor(Math.abs(dark - 0.5) * 20) * 10;
}

/** Cuadrícula del código (true = oscuro), o null si el texto no cabe. @param {string} text */
export function qrMatrix(text) {
  const bytes = [...new TextEncoder().encode(text)];
  const v = TOTAL.findIndex((t, i) => i && bytes.length + 2 <= t - EC[i] * BLOCKS[i]);
  if (v < 0) return null;
  const room = TOTAL[v] - EC[v] * BLOCKS[v];
  const bits = (n, len) => n.toString(2).padStart(len, '0');
  const stream = `0100${bits(bytes.length, 8)}${bytes.map((b) => bits(b, 8)).join('')}0000`;
  const words = stream.match(/.{8}/g).map((b) => parseInt(b, 2));
  for (let pad = 0xec; words.length < room; pad ^= 0xec ^ 0x11) words.push(pad);
  const size = room / BLOCKS[v];             // en estas versiones todos los bloques miden lo mismo
  const blocks = Array.from({ length: BLOCKS[v] }, (_, i) => words.slice(i * size, (i + 1) * size));
  const weave = (list) => list[0].flatMap((_, i) => list.map((b) => b[i]));
  const payload = [...weave(blocks), ...weave(blocks.map((b) => correction(b, EC[v])))].map((w) => bits(w, 8)).join('');

  const n = 17 + 4 * v;
  const m = Array.from({ length: n }, () => Array(n).fill(null));   // null = todavía libre para datos
  const square = (r0, c0, half, on) => {
    for (let r = -half; r <= half; r++) for (let c = -half; c <= half; c++) if (m[r0 + r]?.[c0 + c] !== undefined) m[r0 + r][c0 + c] = on(Math.max(Math.abs(r), Math.abs(c)));
  };
  for (const [r, c] of [[3, 3], [3, n - 4], [n - 4, 3]]) square(r, c, 4, (d) => d !== 2 && d !== 4);
  if (v > 1) square(n - 7, n - 7, 2, (d) => d !== 1);
  for (let i = 8; i < n - 8; i++) m[6][i] = m[i][6] = i % 2 === 0;
  const format = (g, mask) => {
    let e = mask << 10;                       // corrección M = 00
    for (let i = 14; i >= 10; i--) if ((e >> i) & 1) e ^= 0x537 << (i - 10);
    const f = ((mask << 10) | e) ^ 0x5412;
    for (let i = 0; i < 15; i++) {
      const on = !!((f >> i) & 1);
      if (i < 6) g[i][8] = on; else if (i < 8) g[i + 1][8] = on; else if (i === 8) g[8][7] = on; else g[8][14 - i] = on;
      if (i < 8) g[8][n - 1 - i] = on; else g[n - 15 + i][8] = on;
    }
    g[n - 8][8] = true;
  };
  format(m, 0);                              // aparta el sitio; cada máscara escribe luego el suyo
  const free = [];
  for (let right = n - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right--;
    for (let k = 0; k < n; k++) for (const c of [right, right - 1]) { const r = up ? n - 1 - k : k; if (m[r][c] === null) free.push([r, c]); }
  }
  let best = null, low = Infinity;
  MASKS.forEach((flip, i) => {
    const g = m.map((row) => [...row]);
    free.forEach(([r, c], k) => { g[r][c] = (payload[k] === '1') !== (flip(r, c) === 0); });
    format(g, i);
    const p = penalty(g);
    if (p < low) { low = p; best = g; }
  });
  return best;
}

/** El código como SVG con su margen blanco, o null si no cabe. @param {string} text @param {string} label */
export function qrSvg(text, label) {
  const m = qrMatrix(text);
  if (!m) return null;
  const NS = 'http://www.w3.org/2000/svg', n = m.length + 8;
  const svg = document.createElementNS(NS, 'svg'), bg = document.createElementNS(NS, 'path'), fg = document.createElementNS(NS, 'path');
  svg.setAttribute('viewBox', `0 0 ${n} ${n}`);
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', label);
  bg.setAttribute('fill', '#fff'); bg.setAttribute('d', `M0 0h${n}v${n}H0z`);
  fg.setAttribute('fill', '#0b0d12');
  fg.setAttribute('d', m.flatMap((row, r) => row.map((on, c) => (on ? `M${c + 4} ${r + 4}h1v1h-1z` : ''))).join(''));
  svg.append(bg, fg);
  return svg;
}

/** Dirección pública de la web, aunque la pantalla la abra desde otra. */
export const siteUrl = () => document.querySelector('link[rel=canonical]')?.href || location.origin + location.pathname;
