// Copie les modèles d'IA et les moteurs WebAssembly dans public/ai/
// pour que le site les serve lui-même (aucun appel à un serveur tiers,
// fonctionnement hors ligne après le premier chargement).
import { mkdirSync, readFileSync, writeFileSync, copyFileSync, existsSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const nm = join(root, 'node_modules');
const out = join(root, 'public', 'ai');
const CHUNK = 4 * 1024 * 1024;

const marker = join(out, '.version');
const VERSION = 'v4';
if (existsSync(marker) && readFileSync(marker, 'utf8') === VERSION) {
  console.log('[prepare-models] déjà prêt');
  process.exit(0);
}
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'imgly'), { recursive: true });
mkdirSync(join(out, 'mediapipe'), { recursive: true });

// --- 1. Détourage photo (@imgly/background-removal) ---
const resources = {};
function addChunked(key, buf, mime) {
  const chunks = [];
  for (let off = 0; off < buf.length; off += CHUNK) {
    const part = buf.subarray(off, Math.min(off + CHUNK, buf.length));
    const name = createHash('sha256').update(part).digest('hex');
    writeFileSync(join(out, 'imgly', name), part);
    chunks.push({ name, offsets: [off, off + part.length] });
  }
  resources[key] = { chunks, size: buf.length, mime };
}

// Modèle "isnet_quint8" (= "small" dans le paquet de données)
const dataDir = join(nm, '@imgly', 'background-removal-data', 'dist');
const dataRes = JSON.parse(readFileSync(join(dataDir, 'resources.json'), 'utf8'));
const small = dataRes['/models/small'];
const model = Buffer.concat(small.chunks.map((c) => readFileSync(join(dataDir, c.hash ?? c.name))));
if (model.length !== small.size) throw new Error('taille du modèle inattendue');
addChunked('/models/isnet_quint8', model, 'application/octet-stream');

// Moteur ONNX (WebAssembly), version exacte attendue par la librairie
const ortWasm = readFileSync(join(nm, 'onnxruntime-web', 'dist', 'ort-wasm-simd-threaded.wasm'));
addChunked('/onnxruntime-web/ort-wasm-simd-threaded.wasm', ortWasm, 'application/wasm');
const ortMjs = readFileSync(join(nm, 'onnxruntime-web', 'dist', 'ort-wasm-simd-threaded.mjs'));
addChunked('/onnxruntime-web/ort-wasm-simd-threaded.mjs', ortMjs, 'text/javascript');
writeFileSync(join(out, 'imgly', 'resources.json'), JSON.stringify(resources));

// --- 2. Détourage vidéo (MediaPipe) ---
const mpWasm = join(nm, '@mediapipe', 'tasks-vision', 'wasm');
mkdirSync(join(out, 'mediapipe', 'wasm'), { recursive: true });
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm', 'vision_wasm_nosimd_internal.js', 'vision_wasm_nosimd_internal.wasm']) {
  copyFileSync(join(mpWasm, f), join(out, 'mediapipe', 'wasm', f));
}
copyFileSync(join(root, 'assets-src', 'selfie_segmenter.tflite'), join(out, 'mediapipe', 'selfie_segmenter.tflite'));

writeFileSync(marker, VERSION);
console.log('[prepare-models] OK');
