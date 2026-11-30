/**
 * Détourage, 100 % dans le navigateur.
 *  - Photos : @imgly/background-removal (modèle ISNet, haute qualité, tout sujet)
 *  - Vidéos : MediaPipe Image Segmenter (rapide, personnes) ou ISNet image par image (lent, tout sujet)
 * Les modèles sont servis par le site lui-même (dossier /ai/), rien n'est envoyé sur Internet.
 */
import type { MaskData } from './renderer';

const BASE = new URL(import.meta.env.BASE_URL, location.href).href;
const IMGLY_PATH = BASE + 'ai/imgly/';
const MP_PATH = BASE + 'ai/mediapipe/';

export type Progress = (phase: 'download' | 'compute', fraction: number) => void;

type Imgly = typeof import('@imgly/background-removal');
let imglyMod: Promise<Imgly> | null = null;

function imglyConfig(onProgress?: Progress) {
  return {
    publicPath: IMGLY_PATH,
    model: 'isnet_quint8' as const,
    device: 'cpu' as const,
    output: { format: 'image/png' as const, quality: 1 },
    progress: (key: string, cur: number, total: number) => {
      if (key.startsWith('fetch:/models') && total > 0) onProgress?.('download', cur / total);
    },
  };
}

/** Charge le modèle photo (téléchargé une fois, ensuite en cache). */
export async function preloadPhotoModel(onProgress?: Progress): Promise<void> {
  imglyMod ??= import('@imgly/background-removal');
  const m = await imglyMod;
  await m.preload(imglyConfig(onProgress));
}

/** Détoure une image. Renvoie un canvas de même taille dont le canal alpha est le masque. */
export async function segmentPhoto(src: HTMLCanvasElement, onProgress?: Progress): Promise<HTMLCanvasElement> {
  imglyMod ??= import('@imgly/background-removal');
  const m = await imglyMod;
  const blob = await new Promise<Blob>((res, rej) => src.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), 'image/png'));
  onProgress?.('compute', 0);
  const out = await m.segmentForeground(blob, imglyConfig(onProgress));
  const bmp = await createImageBitmap(out);
  const mask = document.createElement('canvas');
  mask.width = src.width;
  mask.height = src.height;
  const ctx = mask.getContext('2d')!;
  ctx.drawImage(bmp, 0, 0, src.width, src.height);
  bmp.close?.();
  return mask;
}

// ---------------------------------------------------------------- vidéo

export interface VideoMasks {
  fps: number;
  start: number;
  frames: MaskData[];
}

export function maskAt(m: VideoMasks, time: number): { index: number; mask: MaskData } | null {
  if (!m.frames.length) return null;
  const i = Math.min(m.frames.length - 1, Math.max(0, Math.round((time - m.start) * m.fps)));
  return { index: i, mask: m.frames[i] };
}

function seek(video: HTMLVideoElement, t: number): Promise<void> {
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      video.removeEventListener('seeked', finish);
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(finish, 3000);
    video.addEventListener('seeked', finish);
    video.currentTime = t;
  });
}

async function loadVideo(url: string): Promise<HTMLVideoElement> {
  const v = document.createElement('video');
  v.muted = true;
  v.playsInline = true;
  v.setAttribute('playsinline', '');
  v.preload = 'auto';
  v.src = url;
  await new Promise<void>((res, rej) => {
    v.onloadeddata = () => res();
    v.onerror = () => rej(new Error('video'));
    v.load();
  });
  // iOS : une lecture brève « réveille » le décodeur pour permettre les déplacements
  try { await v.play(); v.pause(); } catch { /* pas grave */ }
  return v;
}

/**
 * Pré-calcule un masque par image (à `fps` images/s) entre start et end.
 * method = 'person' (MediaPipe, rapide) ou 'hq' (ISNet, lent, tout sujet).
 */
export async function computeVideoMasks(
  url: string,
  start: number,
  end: number,
  method: 'person' | 'hq',
  onProgress: Progress,
  signal: AbortSignal,
): Promise<VideoMasks> {
  const fps = method === 'person' ? 15 : 6;
  const video = await loadVideo(url);
  const vw = video.videoWidth || 640;
  const vh = video.videoHeight || 360;
  const maxSide = method === 'person' ? 320 : 512;
  const k = Math.min(1, maxSide / Math.max(vw, vh));
  const cw = Math.max(16, Math.round(vw * k));
  const ch = Math.max(16, Math.round(vh * k));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

  const count = Math.max(1, Math.ceil((end - start) * fps));
  const frames: MaskData[] = [];

  if (method === 'person') {
    onProgress('download', 0);
    const { FilesetResolver, ImageSegmenter } = await import('@mediapipe/tasks-vision');
    const fileset = await FilesetResolver.forVisionTasks(MP_PATH + 'wasm');
    const make = (delegate: 'GPU' | 'CPU') => ImageSegmenter.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MP_PATH + 'selfie_segmenter.tflite', delegate },
      runningMode: 'IMAGE',
      outputConfidenceMasks: true,
      outputCategoryMask: false,
    });
    let seg: Awaited<ReturnType<typeof make>>;
    try { seg = await make('GPU'); } catch { seg = await make('CPU'); }
    onProgress('download', 1);
    try {
      for (let i = 0; i < count; i++) {
        if (signal.aborted) throw new DOMException('abort', 'AbortError');
        await seek(video, Math.min(end - 0.001, start + i / fps));
        ctx.drawImage(video, 0, 0, cw, ch);
        const res = seg.segment(canvas);
        const masks = res.confidenceMasks ?? [];
        // selfie_segmenter : 1 masque (personne) ; modèles multi-classes : index 0 = fond
        const conf = masks.length > 1 ? masks[masks.length - 1] : masks[0];
        const data = new Uint8Array(cw * ch);
        if (conf) {
          const f = conf.getAsFloat32Array();
          const mw = conf.width;
          const mh = conf.height;
          if (mw === cw && mh === ch) {
            for (let j = 0; j < data.length; j++) data[j] = Math.min(255, Math.max(0, (f[j] - 0.15) * 1.6 * 255));
          } else {
            for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
              const sx = Math.min(mw - 1, Math.floor((x * mw) / cw));
              const sy = Math.min(mh - 1, Math.floor((y * mh) / ch));
              data[y * cw + x] = Math.min(255, Math.max(0, (f[sy * mw + sx] - 0.15) * 1.6 * 255));
            }
          }
        }
        res.close?.();
        frames.push({ width: cw, height: ch, data });
        onProgress('compute', (i + 1) / count);
      }
    } finally {
      seg.close();
    }
  } else {
    imglyMod ??= import('@imgly/background-removal');
    const m = await imglyMod;
    await m.preload(imglyConfig(onProgress));
    for (let i = 0; i < count; i++) {
      if (signal.aborted) throw new DOMException('abort', 'AbortError');
      await seek(video, Math.min(end - 0.001, start + i / fps));
      ctx.drawImage(video, 0, 0, cw, ch);
      const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('blob'))), 'image/jpeg', 0.92));
      const out = await m.segmentForeground(blob, imglyConfig());
      const bmp = await createImageBitmap(out);
      const tmp = document.createElement('canvas');
      tmp.width = cw;
      tmp.height = ch;
      const tctx = tmp.getContext('2d', { willReadFrequently: true })!;
      tctx.drawImage(bmp, 0, 0, cw, ch);
      bmp.close?.();
      const px = tctx.getImageData(0, 0, cw, ch).data;
      const data = new Uint8Array(cw * ch);
      for (let j = 0; j < data.length; j++) data[j] = px[j * 4 + 3];
      frames.push({ width: cw, height: ch, data });
      onProgress('compute', (i + 1) / count);
    }
  }
  video.removeAttribute('src');
  video.load();
  return { fps, start, frames };
}
