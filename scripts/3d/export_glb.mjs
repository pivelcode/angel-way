// F1 · Exporta el edificio paramétrico de web/3d a build/3d/raw.glb (docs/06-showroom-3d.md).
// Abre el visor en Chrome sin ventana, en la etapa «Terminado», y exporta con GLTFExporter
// el edificio, el paisajismo y el entorno. Cada malla y su material se llaman como la clave
// del material en main.js (stucco, glass, dark…): así Blender sabe qué material ponerle.
// Uso: node scripts/3d/export_glb.mjs
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const OUT = resolve(ROOT, "build/3d/raw.glb");
const PORT = 8097;

const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], { cwd: ROOT, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 700));

const browser = await chromium.launch({ channel: "chrome", args: ["--use-angle=metal"] });
try {
  const page = await browser.newPage();
  // se exporta el modelo paramétrico, nunca el ya horneado (si no, cada build lo volvería a meter)
  await page.route("**/models/*.glb", (r) => r.abort());
  page.on("pageerror", (e) => console.error("página:", e.message));
  await page.goto(`http://127.0.0.1:${PORT}/web/3d/?stage=4`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.__aw?.G?.building);
  const b64 = await page.evaluate(async () => {
    const THREE = await import("three");
    const { GLTFExporter } = await import("three/addons/exporters/GLTFExporter.js");
    const { G } = window.__aw;
    const root = new THREE.Group();
    for (const key of ["building", "landscape", "surroundings"]) {
      const g = G[key].clone(true);
      g.name = key;
      g.traverse((o) => {
        if (!o.isMesh) return;
        // material propio con el nombre de la clave y sin texturas de canvas: Blender pone las suyas
        const m = new THREE.MeshStandardMaterial({ color: o.material.color, roughness: o.material.roughness, metalness: o.material.metalness });
        m.name = o.name;
        o.material = m;
      });
      root.add(g);
    }
    const buf = await new GLTFExporter().parseAsync(root, { binary: true, onlyVisible: false });
    let s = "";
    const u8 = new Uint8Array(buf);
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
    return btoa(s);
  });
  mkdirSync(dirname(OUT), { recursive: true });
  const bytes = Buffer.from(b64, "base64");
  writeFileSync(OUT, bytes);
  console.log(`raw.glb: ${(bytes.length / 1048576).toFixed(1)} MB`);
} finally {
  await browser.close();
  server.kill();
}
