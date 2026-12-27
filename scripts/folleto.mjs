#!/usr/bin/env node
// Folleto en PDF (C-17): arma build/folleto/angel-way-es.pdf y -en.pdf con el Chrome del computador.
// Uso: node scripts/folleto.mjs            necesita Node 22 o superior y Google Chrome (o CHROME=/ruta/al/chrome)
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'build/folleto');
const chrome = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium',
  'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => p && existsSync(p));
if (!chrome) { console.error('No encuentro Google Chrome. Indícalo con CHROME=/ruta/al/chrome'); process.exit(1); }

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  const f = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  // solo web/ y media/, y nunca los textos locales con el contacto de la presentación
  const ok = [path.join(ROOT, 'web') + path.sep, path.join(ROOT, 'media') + path.sep].some((d) => f.startsWith(d)) && !f.endsWith('manifest.local.json');
  try { if (!ok) throw 0; const b = await readFile(f); res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/web/folleto/`;

const profile = await mkdtemp(path.join(tmpdir(), 'folleto-'));
const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
let code = 0;
try {
  const ws = await new Promise((ok, bad) => {
    let s = '';
    proc.stderr.on('data', (d) => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) ok(m[0]); });
    proc.on('exit', () => bad(new Error('Chrome se cerró antes de tiempo')));
    setTimeout(() => bad(new Error('Chrome no respondió')), 20000).unref();
  });
  const sock = new WebSocket(ws);
  await new Promise((r, x) => { sock.onopen = r; sock.onerror = x; });
  let id = 0; const wait = new Map();
  sock.onmessage = (e) => { const d = JSON.parse(e.data), w = wait.get(d.id); if (w) { wait.delete(d.id); d.error ? w[1](new Error(d.error.message)) : w[0](d.result); } };
  const send = (method, params = {}, sessionId) => new Promise((a, b) => { wait.set(++id, [a, b]); sock.send(JSON.stringify({ id, method, params, sessionId })); });
  await mkdir(OUT, { recursive: true });
  await Promise.all(['es', 'en'].map(async (lang) => {
    const { targetId } = await send('Target.createTarget', { url: `${base}?lang=${lang}` });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const ev = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true }, sessionId)).result.value;
    let ready; const t0 = Date.now();
    while (!(ready = await ev('document.documentElement.dataset.ready'))) {
      if (Date.now() - t0 > 40000) throw new Error(`${lang}: la página no terminó de cargar`);
      await new Promise((r) => setTimeout(r, 200));
    }
    if (ready !== 'si') throw new Error(`${lang}: ${ready}`);
    const n = await ev("document.querySelectorAll('.p').length");
    const { data } = await send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, generateTaggedPDF: true }, sessionId);
    const buf = Buffer.from(data, 'base64'), file = path.join(OUT, `angel-way-${lang}.pdf`);
    await writeFile(file, buf);
    console.log(`${path.relative(ROOT, file)}: ${n} páginas, ${(buf.length / 1e6).toFixed(1)} MB`);
  }));
  sock.close();
} catch (e) { console.error(e.message || e); code = 1; }
proc.kill(); server.close();
await new Promise((r) => (proc.exitCode !== null || proc.signalCode ? r() : proc.once('exit', r)));
await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
process.exit(code);
