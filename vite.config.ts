import { defineConfig, type Plugin } from 'vite';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { join, relative } from 'node:path';

/** Après la compilation : génère le service worker (liste des fichiers à mettre en cache) et l'archive du code source. */
function pwaAndSource(): Plugin {
  let outDir = 'dist';
  let root = process.cwd();
  return {
    name: 'holoshift-pwa',
    apply: 'build',
    configResolved(c) { outDir = c.build.outDir; root = c.root; },
    generateBundle(_o, bundle) {
      // le moteur ONNX est servi depuis /ai/imgly (découpé) : inutile de le dupliquer ici
      for (const k of Object.keys(bundle)) if (k.endsWith('.wasm')) delete bundle[k];
    },
    closeBundle() {
      const dist = join(root, outDir);
      // 1. archive du code source (licence AGPL : le code doit être accessible)
      try {
        execFileSync('zip', ['-qr', join(dist, 'holoshift-source.zip'), '.', '-x', 'node_modules/*', 'dist/*', 'public/ai/*', '.git/*', '*.DS_Store', '.netlify/*', '.github/*'], { cwd: root });
      } catch (e) {
        console.warn('[holoshift] archive source non générée :', (e as Error).message);
      }
      // 2. service worker
      const files: string[] = [];
      const walk = (d: string) => {
        for (const f of readdirSync(d)) {
          const p = join(d, f);
          if (statSync(p).isDirectory()) walk(p);
          else files.push(relative(dist, p).split('\\').join('/'));
        }
      };
      walk(dist);
      const precache = files.filter((f) =>
        !f.startsWith('ai/') && f !== 'sw.js' && !f.endsWith('.zip') && !f.endsWith('.mp4') && !f.endsWith('.map')
        && !f.endsWith('.wasm') && f !== '_headers' && f !== '_redirects' && !f.startsWith('icons/og'));
      const hash = createHash('sha256');
      for (const f of precache) hash.update(f).update(readFileSync(join(dist, f)));
      const version = hash.digest('hex').slice(0, 12);
      const tpl = readFileSync(join(root, 'src', 'sw-template.js'), 'utf8');
      writeFileSync(join(dist, 'sw.js'), tpl
        .replace('__VERSION__', version)
        .replace('__PRECACHE__', JSON.stringify(['./', ...precache.filter((f) => f !== 'index.html')])));
      console.log(`[holoshift] sw.js : ${precache.length} fichiers, version ${version}`);
    },
  };
}

export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [pwaAndSource()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 3000,
    assetsInlineLimit: 2048,
  },
  optimizeDeps: {
    exclude: ['@imgly/background-removal', 'onnxruntime-web'],
  },
  worker: { format: 'es' },
});
