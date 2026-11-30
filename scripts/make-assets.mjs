// Génère les icônes, les démos (photo + vidéo) et la petite vidéo « anti-veille ».
// Usage : node scripts/make-assets.mjs   (nécessite Playwright + ffmpeg, déjà fait une fois)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');
mkdirSync(join(pub, 'icons'), { recursive: true });
mkdirSync(join(pub, 'demo'), { recursive: true });
mkdirSync(join(pub, 'media'), { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();
const iconSvg = readFileSync(join(pub, 'icons', 'icon.svg'), 'utf8');

async function shot(html, w, h, file, type = 'png', omitBackground = false) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<html><body style="margin:0;background:${omitBackground ? 'transparent' : '#03040b'}">${html}</body></html>`);
  await page.waitForTimeout(100);
  const buf = await page.screenshot({ type: 'png', omitBackground, clip: { x: 0, y: 0, width: w, height: h } });
  writeFileSync(file, buf);
}

// ---------- icônes
const svgImg = (size) => `<img src="data:image/svg+xml;base64,${Buffer.from(iconSvg).toString('base64')}" width="${size}" height="${size}" style="display:block">`;
await shot(svgImg(192), 192, 192, join(pub, 'icons', 'icon-192.png'), 'png', true);
await shot(svgImg(512), 512, 512, join(pub, 'icons', 'icon-512.png'), 'png', true);
const squareSvg = iconSvg.replace('rx="112"', 'rx="0"');
const sq = (size, scale) => `<div style="width:${size}px;height:${size}px;background:#03040b;display:grid;place-items:center"><img src="data:image/svg+xml;base64,${Buffer.from(squareSvg).toString('base64')}" width="${Math.round(size * scale)}" height="${Math.round(size * scale)}"></div>`;
await shot(sq(180, 1), 180, 180, join(pub, 'icons', 'apple-touch-icon.png'));
await shot(sq(512, 1), 512, 512, join(pub, 'icons', 'maskable-512.png'));
await shot(`<div style="width:1200px;height:630px;display:flex;align-items:center;gap:48px;padding:0 90px;box-sizing:border-box;
  background:radial-gradient(800px 400px at 80% 0%,rgba(139,92,255,.35),transparent 60%),#03040b;font-family:sans-serif">
  ${svgImg(300)}<div><div style="font-size:104px;font-weight:900;letter-spacing:2px;background:linear-gradient(90deg,#9ef3ff,#22e6ff 30%,#8b5cff 65%,#ff3df2);-webkit-background-clip:text;color:transparent">HoloShift</div>
  <div style="color:#e9f2ff;font-size:38px;margin-top:10px">Photos &amp; vidéos → hologrammes 3D</div></div></div>`, 1200, 630, join(pub, 'icons', 'og.png'));

// ---------- démo photo : cristal (fond transparent)
const crystalJs = `
const c = document.createElement('canvas'); c.width = 900; c.height = 1200; document.body.appendChild(c);
const g = c.getContext('2d');
function gem(cx, baseY, w, h, hue) {
  const top = baseY - h, mid = baseY - h * 0.28;
  const pts = [[cx, top], [cx + w*0.5, mid], [cx + w*0.32, baseY], [cx - w*0.32, baseY], [cx - w*0.5, mid]];
  const facets = [
    [[cx, top], [cx + w*0.5, mid], [cx + w*0.08, mid + h*0.06]],
    [[cx, top], [cx + w*0.08, mid + h*0.06], [cx - w*0.5, mid]],
    [[cx - w*0.5, mid], [cx + w*0.08, mid + h*0.06], [cx - w*0.32, baseY]],
    [[cx + w*0.08, mid + h*0.06], [cx + w*0.5, mid], [cx + w*0.32, baseY]],
    [[cx + w*0.08, mid + h*0.06], [cx + w*0.32, baseY], [cx - w*0.32, baseY]],
  ];
  const light = [72, 52, 40, 60, 30];
  facets.forEach((f, i) => {
    const gr = g.createLinearGradient(f[0][0], f[0][1], f[2][0], f[2][1]);
    gr.addColorStop(0, 'hsla(' + (hue + i*14) + ',100%,' + (light[i] + 12) + '%,0.96)');
    gr.addColorStop(1, 'hsla(' + (hue + 40 + i*10) + ',100%,' + light[i] + '%,0.92)');
    g.fillStyle = gr; g.beginPath(); f.forEach((p, j) => j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill();
  });
  g.strokeStyle = 'rgba(230,255,255,0.9)'; g.lineWidth = 3; g.shadowColor = 'hsl(' + hue + ',100%,70%)'; g.shadowBlur = 18;
  g.beginPath(); pts.forEach((p, j) => j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke();
  facets.forEach((f) => { g.beginPath(); f.forEach((p, j) => j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.lineWidth = 1.2; g.stroke(); });
  g.shadowBlur = 0;
}
gem(250, 1000, 230, 520, 280);
gem(660, 1010, 230, 480, 300);
gem(450, 1050, 360, 900, 185);
// éclats
function star(x, y, r) {
  g.save(); g.translate(x, y); g.fillStyle = '#fff'; g.shadowColor = '#9ef3ff'; g.shadowBlur = 20;
  g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const rr = i % 2 ? r * 0.18 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); g.restore();
}
star(360, 330, 46); star(610, 520, 30); star(230, 640, 24); star(520, 800, 20);
// socle lumineux + texte (montre la correction miroir)
const base = g.createLinearGradient(140, 0, 760, 0);
['#ff3d6e','#ffb03d','#f6ff3d','#3dff8b','#22e6ff','#8b5cff','#ff3df2'].forEach((col, i, a) => base.addColorStop(i / (a.length - 1), col));
g.fillStyle = base; g.shadowColor = '#22e6ff'; g.shadowBlur = 30;
g.beginPath(); g.ellipse(450, 1080, 330, 34, 0, 0, Math.PI * 2); g.fill();
g.shadowBlur = 24; g.font = '900 92px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#e9fbff';
g.fillText('HOLO', 450, 1190);
window.__png = c.toDataURL('image/png');
`;
await page.setViewportSize({ width: 900, height: 1200 });
await page.setContent('<html><body style="margin:0;background:transparent"></body></html>');
await page.evaluate(crystalJs);
const crystal = await page.evaluate(() => window.__png);
writeFileSync(join(pub, 'demo', 'crystal.png'), Buffer.from(crystal.split(',')[1], 'base64'));

// ---------- démo vidéo : atome lumineux (fond noir, 6 s en boucle)
const frames = join(tmpdir(), 'holoshift-frames');
rmSync(frames, { recursive: true, force: true });
mkdirSync(frames, { recursive: true });
await page.setViewportSize({ width: 720, height: 720 });
await page.setContent('<html><body style="margin:0;background:#000"></body></html>');
await page.evaluate(`
window.__c = document.createElement('canvas'); __c.width = 720; __c.height = 720; document.body.appendChild(__c);
window.__draw = (t) => {
  const g = __c.getContext('2d'); const W = 720, cx = 360, cy = 380;
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, W);
  g.globalCompositeOperation = 'lighter';
  const orbits = [{ rx: 270, ry: 82, rot: 0, hue: 190, sp: 1 }, { rx: 270, ry: 82, rot: Math.PI / 3, hue: 285, sp: 2 }, { rx: 270, ry: 82, rot: -Math.PI / 3, hue: 320, sp: 3 }];
  const T = 6;
  for (const o of orbits) {
    g.save(); g.translate(cx, cy); g.rotate(o.rot);
    g.strokeStyle = 'hsla(' + o.hue + ',100%,65%,0.55)'; g.lineWidth = 5; g.shadowColor = 'hsl(' + o.hue + ',100%,60%)'; g.shadowBlur = 22;
    g.beginPath(); g.ellipse(0, 0, o.rx, o.ry, 0, 0, Math.PI * 2); g.stroke();
    for (let k = 0; k < 14; k++) {
      const a = 2 * Math.PI * (o.sp * t / T) - k * 0.05 + o.sp;
      const x = Math.cos(a) * o.rx, y = Math.sin(a) * o.ry;
      const r = k === 0 ? 20 : 15 * (1 - k / 14);
      const gr = g.createRadialGradient(x, y, 0, x, y, r * 2.2);
      gr.addColorStop(0, k === 0 ? '#ffffff' : 'hsla(' + o.hue + ',100%,70%,0.6)'); gr.addColorStop(1, 'hsla(' + o.hue + ',100%,50%,0)');
      g.fillStyle = gr; g.shadowBlur = 0; g.beginPath(); g.arc(x, y, r * 2.2, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  }
  const pulse = 1 + 0.08 * Math.sin(2 * Math.PI * t / 1.5);
  const n = g.createRadialGradient(cx, cy, 0, cx, cy, 95 * pulse);
  n.addColorStop(0, '#ffffff'); n.addColorStop(0.25, '#ffe2ff'); n.addColorStop(0.55, 'rgba(255,61,242,0.65)'); n.addColorStop(1, 'rgba(139,92,255,0)');
  g.fillStyle = n; g.beginPath(); g.arc(cx, cy, 95 * pulse, 0, Math.PI * 2); g.fill();
  g.globalCompositeOperation = 'source-over';
  return __c.toDataURL('image/png');
};`);
const FPS = 30;
for (let i = 0; i < 6 * FPS; i++) {
  const data = await page.evaluate((t) => window.__draw(t), i / FPS);
  writeFileSync(join(frames, `f${String(i).padStart(4, '0')}.png`), Buffer.from(data.split(',')[1], 'base64'));
}
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', join(frames, 'f%04d.png'),
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-profile:v', 'baseline', '-level', '3.1', '-crf', '24', '-movflags', '+faststart',
  join(pub, 'demo', 'orbit.mp4')]);

// ---------- vignettes
await shot(`<div style="width:400px;height:400px;background:#000;display:grid;place-items:center"><img src="data:image/png;base64,${crystal.split(',')[1]}" style="height:360px"></div>`, 400, 400, join(frames, 'crystal-thumb.png'));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(frames, 'crystal-thumb.png'), '-c:v', 'libwebp', '-quality', '80', join(pub, 'demo', 'crystal-thumb.webp')]);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(frames, 'f0045.png'), '-vf', 'scale=400:400', '-c:v', 'libwebp', '-quality', '80', join(pub, 'demo', 'orbit-thumb.webp')]);

// ---------- vidéo anti-veille (noire, muette, minuscule)
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=16x16:r=5:d=2',
  '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-profile:v', 'baseline', '-movflags', '+faststart', join(pub, 'media', 'keepawake.mp4')]);

await browser.close();
console.log('assets OK');
