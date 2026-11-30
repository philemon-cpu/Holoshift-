// Vérification de bout en bout dans un navigateur (téléphone simulé).
// Usage : npm run build && npx vite preview --port 4173 &  puis  node scripts/e2e-check.mjs [dossier-captures]
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] || 'e2e-shots';
mkdirSync(out, { recursive: true });
const BASE = process.env.BASE_URL || 'http://localhost:4173/';

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await browser.newContext({ ...devices['Pixel 7'], locale: 'fr-FR' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); else if (m.text().includes('[HoloShift]')) console.log(m.text()); });

const step = async (name, fn) => {
  const t0 = Date.now();
  try { await fn(); console.log(`✓ ${name} (${((Date.now() - t0) / 1000).toFixed(1)} s)`); }
  catch (e) { console.log(`✗ ${name} : ${e.message}`); errors.push(name + ': ' + e.message); await page.screenshot({ path: join(out, `fail-${name.replace(/\W+/g, '_')}.png`) }); }
};

// Vérifie que l'aperçu affiche bien quelque chose (pixels non noirs) dans les 4 branches de la croix.
const crossStats = async () => {
  // capture d'écran réelle de la zone d'affichage, analysée dans la page
  const el = page.locator('#display:not(.hidden) #displayStage, #preview').first();
  const png = (await el.screenshot()).toString('base64');
  return page.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const W = img.width, H = img.height, R = Math.min(W, H) / 2;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const zone = (dx, dy) => {
      // bande le long de l'axe, du bord intérieur vers l'extérieur
      let lit = 0, n = 0;
      for (let k = 0.2; k <= 0.95; k += 0.05) for (let l = -0.15; l <= 0.15; l += 0.05) {
        const x = Math.round(W / 2 + (dx * k + dy * l) * R), y = Math.round(H / 2 + (dy * k + dx * l) * R);
        const d = g.getImageData(x, y, 1, 1).data; n++;
        if (d[0] + d[1] + d[2] > 60) lit++;
      }
      return +(lit / n).toFixed(3);
    };
    const corner = g.getImageData(Math.round(W * 0.1), Math.round(H * 0.1), 1, 1).data;
    return { bottom: zone(0, 1), left: zone(-1, 0), top: zone(0, -1), right: zone(1, 0), corner: Array.from(corner.slice(0, 3)) };
  }, png);
};

await step('accueil', async () => {
  await page.goto(BASE);
  await page.waitForSelector('[data-view="home"].active');
  await page.waitForTimeout(600);
  await page.screenshot({ path: join(out, '01-accueil.png') });
});

await step('démo photo', async () => {
  await page.click('a[href="#/create"]');
  await page.waitForSelector('[data-panel="1"].active');
  await page.screenshot({ path: join(out, '02-importer.png') });
  await page.click('[data-demo="photo"]');
  await page.waitForSelector('[data-panel="2"].active');
  await page.waitForTimeout(800);
  const s = await crossStats();
  console.log('   croix :', JSON.stringify(s));
  if (!s || Math.min(s.bottom, s.left, s.top, s.right) < 0.05) throw new Error('croix vide');
  if (s.corner.some((v) => v > 3)) throw new Error('fond non noir');
  await page.screenshot({ path: join(out, '03-ajuster-demo-photo.png') });
});

await step('réglages', async () => {
  await page.click('[data-tab="look"]');
  await page.fill('#pGlow', '1.2');
  await page.dispatchEvent('#pGlow', 'input');
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(out, '04-reglages.png') });
});

await step('détourage photo IA', async () => {
  // photo de test : sujet (cristal) sur un fond chargé
  const png = await page.evaluate(async () => {
    const img = new Image(); img.src = '/demo/crystal.png'; await img.decode();
    const c = document.createElement('canvas'); c.width = 900; c.height = 1200;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 900, 1200); gr.addColorStop(0, '#c8b89a'); gr.addColorStop(1, '#6d7f5a'); g.fillStyle = gr; g.fillRect(0, 0, 900, 1200);
    for (let i = 0; i < 40; i++) { g.fillStyle = `hsl(${i * 37},30%,${40 + (i % 5) * 8}%)`; g.fillRect((i * 97) % 900, (i * 53) % 1200, 120, 60); }
    g.drawImage(img, 0, 0);
    return c.toDataURL('image/png').split(',')[1];
  });
  await page.click('[data-goto="1"]');
  await page.setInputFiles('#fileGallery', { name: 'test.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await page.waitForSelector('[data-panel="2"].active');
  await page.waitForSelector('#busy:not(.hidden)', { timeout: 10000 });
  await page.screenshot({ path: join(out, '05-chargement-ia.png') });
  await page.waitForSelector('#busy.hidden', { state: 'attached', timeout: 240000 });
  await page.waitForTimeout(500);
  await page.click('[data-tab="cut"]');
  const retouchVisible = await page.isVisible('#retouchBtn');
  if (!retouchVisible) throw new Error('masque non produit (bouton retouche absent)');
  const s = await crossStats();
  console.log('   croix :', JSON.stringify(s));
  await page.screenshot({ path: join(out, '06-detourage-ia.png') });
});

await step('retouche', async () => {
  await page.click('#retouchBtn');
  await page.waitForSelector('#retouch:not(.hidden)');
  const box = await page.locator('#rtCanvas').boundingBox();
  await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.5, { steps: 8 });
  await page.mouse.up();
  await page.screenshot({ path: join(out, '07-retouche.png') });
  await page.click('#rtDone');
  await page.waitForSelector('#retouch.hidden', { state: 'attached' });
});

await step('projeter + plein écran', async () => {
  await page.click('#toProject');
  await page.waitForSelector('[data-panel="3"].active');
  await page.screenshot({ path: join(out, '08-projeter.png'), fullPage: true });
  await page.click('#launch');
  await page.waitForSelector('#display:not(.hidden)');
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(out, '09-affichage.png') });
  await page.mouse.click(200, 400);
  await page.waitForTimeout(500);
  const off = await page.evaluate(() => document.querySelector('#displayUi').classList.contains('off'));
  if (!off) throw new Error('interface non masquée au toucher');
  await page.screenshot({ path: join(out, '10-affichage-sans-ui.png') });
  await page.keyboard.press('Escape');
  await page.evaluate(() => document.querySelector('#dExit').click());
  await page.waitForSelector('#display.hidden', { state: 'attached' });
});

await step('export PNG', async () => {
  await page.click('#exportPng');
  await page.waitForSelector('#exportHint .export-row', { timeout: 15000 });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#exportHint .btn-ghost')]);
  const p = join(out, 'export.png');
  await dl.saveAs(p);
  console.log('   fichier :', dl.suggestedFilename());
});

await step('démo vidéo', async () => {
  await page.click('[data-goto="2"]');
  await page.click('[data-goto="1"]');
  await page.click('[data-demo="video"]');
  await page.waitForSelector('[data-panel="2"].active');
  await page.waitForTimeout(1500);
  const s = await crossStats();
  console.log('   croix :', JSON.stringify(s));
  if (!s || Math.min(s.bottom, s.left, s.top, s.right) < 0.05) throw new Error('croix vide');
  await page.screenshot({ path: join(out, '11-demo-video.png') });
});

await step('détourage vidéo rapide (MediaPipe)', async () => {
  await page.click('[data-tab="cut"]');
  await page.click('#cutMode [data-mode="ai"]');
  await page.waitForSelector('#busy:not(.hidden)', { timeout: 10000 });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: join(out, '12-video-progress.png') });
  await page.waitForSelector('#busy.hidden', { state: 'attached', timeout: 240000 });
  const cut = await page.evaluate(() => document.querySelector('#cutMode .active')?.dataset.mode);
  if (cut !== 'ai') throw new Error('le détourage vidéo a échoué (mode = ' + cut + ')');
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(out, '13-video-ia.png') });
});

await step('export vidéo', async () => {
  await page.click('[data-tab="cut"]');
  await page.click('#cutMode [data-mode="key"]');
  await page.click('#toProject');
  await page.click('#exportVideo');
  await page.waitForSelector('#exportHint .export-row', { timeout: 60000 });
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#exportHint .btn-ghost')]);
  await dl.saveAs(join(out, dl.suggestedFilename()));
  console.log('   fichier :', dl.suggestedFilename());
});

await step('guide pyramide', async () => {
  await page.goto(BASE + '#/guide');
  await page.waitForSelector('#templatePreview svg');
  await page.screenshot({ path: join(out, '14-guide.png'), fullPage: true });
});

await step('anglais', async () => {
  await page.click('#langBtn');
  await page.goto(BASE + '#/');
  const txt = await page.textContent('.tagline');
  if (!/float/i.test(txt)) throw new Error('traduction absente : ' + txt);
  await page.screenshot({ path: join(out, '15-english.png') });
});

await step('légal', async () => {
  await page.goto(BASE + '#/privacy');
  await page.screenshot({ path: join(out, '16-privacy.png'), fullPage: true });
});

writeFileSync(join(out, 'errors.txt'), errors.join('\n'));
console.log(errors.length ? `\n${errors.length} erreur(s) :\n` + errors.join('\n') : '\nAucune erreur');
await browser.close();
process.exit(errors.length ? 1 : 0);
