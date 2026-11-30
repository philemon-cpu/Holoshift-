/**
 * Export : image PNG, vidéo (MediaRecorder, MP4 si possible sinon WebM) et partage (Web Share API).
 */
import { animAt, NO_ANIM } from './layout';
import { Renderer } from './renderer';
import { effectiveParams } from './create';
import { maskAt } from './segment';
import { state } from './state';
import { t } from './i18n';
import { $, downloadBlob, toast } from './dom';

let exporting = false;

function exportSize(): { w: number; h: number } {
  const ar = Math.min(innerWidth, innerHeight) / Math.max(innerWidth, innerHeight);
  const r = innerWidth < 820 ? ar : 9 / 16;
  const w = 1080;
  const h = Math.min(2340, Math.round(w / r / 2) * 2);
  return { w, h };
}

function makeRenderer(w: number, h: number): { r: Renderer; dispose(): void } {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.style.cssText = 'position:fixed;left:-99999px;top:0;width:10px;height:10px;pointer-events:none';
  document.body.appendChild(c);
  const r = new Renderer(c);
  const m = state.media!;
  if (m.kind === 'image' && m.image) {
    r.setSource(m.image, m.width, m.height);
    r.setMask(state.cut === 'ai' ? state.photoMask : null);
  }
  return {
    r,
    dispose() {
      const gl = c.getContext('webgl');
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      c.remove();
    },
  };
}

function stamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

/** Affiche le fichier prêt avec « Partager » (si possible) et « Télécharger » : il faut un nouvel appui pour partager. */
function offerFile(blob: Blob, name: string): void {
  const hint = $('#exportHint');
  hint.innerHTML = '';
  const file = new File([blob], name, { type: blob.type });
  const p = document.createElement('p');
  p.textContent = `${t('export.saved')} (${(blob.size / 1e6).toFixed(1)} Mo)`;
  const row = document.createElement('div');
  row.className = 'export-row';
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    const share = document.createElement('button');
    share.className = 'btn btn-primary';
    share.textContent = '📤 ' + (document.documentElement.lang === 'fr' ? 'Partager' : 'Share');
    share.onclick = () => navigator.share({ files: [file], title: 'HoloShift', text: t('export.shareText') }).catch(() => {});
    row.appendChild(share);
  }
  const dl = document.createElement('button');
  dl.className = 'btn btn-ghost';
  dl.textContent = '⬇️ ' + (document.documentElement.lang === 'fr' ? 'Télécharger' : 'Download');
  dl.onclick = () => downloadBlob(blob, name);
  row.appendChild(dl);
  hint.append(p, row);
}

export async function exportPng(): Promise<void> {
  if (!state.media || exporting) return;
  exporting = true;
  try {
    const { w, h } = exportSize();
    const { r, dispose } = makeRenderer(w, h);
    if (state.media.kind === 'video' && state.media.video) {
      r.setSource(state.media.video, state.media.width, state.media.height);
      if (state.cut === 'ai' && state.videoMasks) {
        const f = maskAt(state.videoMasks, state.media.video.currentTime);
        r.setMask(f?.mask ?? null);
      }
    }
    r.render(effectiveParams(), NO_ANIM);
    const blob = await r.toPng();
    dispose();
    offerFile(blob, `holoshift-${stamp()}.png`);
  } catch (e) {
    console.error(e);
    toast(String(e));
  } finally {
    exporting = false;
  }
}

export function pickMime(): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const list = [
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const m of list) if (MediaRecorder.isTypeSupported?.(m)) return m;
  return null;
}

export async function exportVideo(): Promise<void> {
  const m = state.media;
  if (!m || exporting) return;
  const mime = pickMime();
  const hint = $('#exportHint');
  if (!mime) { hint.textContent = t('export.noVideo'); return; }
  exporting = true;
  const btns = [$<HTMLButtonElement>('#exportPng'), $<HTMLButtonElement>('#exportVideo')];
  btns.forEach((b) => (b.disabled = true));
  const { w, h } = exportSize();
  const vw = Math.round((w * 2) / 3 / 2) * 2; // 720 px de large : fluide sur téléphone
  const vh = Math.round((h * 2) / 3 / 2) * 2;
  const { r, dispose } = makeRenderer(vw, vh);
  try {
    const params = effectiveParams();
    const stream = (r.canvas as HTMLCanvasElement & { captureStream(fps?: number): MediaStream }).captureStream(30);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    const stopped = new Promise<void>((res) => (rec.onstop = () => res()));

    const v = m.video;
    const duration = m.kind === 'video' ? m.end - m.start : state.anim === 'spin' ? (2 * Math.PI) / 0.9 : 6;
    if (v) {
      v.pause();
      v.currentTime = m.start;
      await new Promise((res) => v.addEventListener('seeked', res, { once: true }));
    }
    rec.start(250);
    if (v) await v.play().catch(() => {});
    const t0 = performance.now();
    let lastMask = -1;
    let maxEl = 0;
    await new Promise<void>((resolve) => {
      const step = () => {
        const el = v ? v.currentTime - m.start : (performance.now() - t0) / 1000;
        // fin : durée atteinte, vidéo terminée, ou retour au début (boucle)
        if (el >= duration - 0.06 || (v && v.ended) || el < maxEl - 0.5) { resolve(); return; }
        maxEl = Math.max(maxEl, el);
        if (v) {
          r.setSource(v, m.width, m.height);
          if (state.cut === 'ai' && state.videoMasks) {
            const f = maskAt(state.videoMasks, v.currentTime);
            if (f && f.index !== lastMask) { lastMask = f.index; r.setMask(f.mask); }
          } else r.setMask(null);
          r.render(params, NO_ANIM);
        } else {
          r.render(params, state.anim !== 'none' ? animAt(state.anim, el) : NO_ANIM);
        }
        hint.textContent = t('export.recording', { p: Math.min(100, Math.round((el / duration) * 100)) });
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    rec.stop();
    await stopped;
    const type = mime.split(';')[0];
    const blob = new Blob(chunks, { type });
    offerFile(blob, `holoshift-${stamp()}.${type === 'video/mp4' ? 'mp4' : 'webm'}`);
  } catch (e) {
    console.error(e);
    hint.textContent = t('export.noVideo');
  } finally {
    dispose();
    btns.forEach((b) => (b.disabled = false));
    exporting = false;
    m.video?.play().catch(() => {});
  }
}

export function initExport(): void {
  $('#exportPng').addEventListener('click', exportPng);
  $('#exportVideo').addEventListener('click', exportVideo);
  const share = $('#shareSite');
  if (navigator.share) {
    share.classList.remove('hidden');
    share.addEventListener('click', () => {
      navigator.share({ title: 'HoloShift', text: t('home.tagline'), url: location.origin + import.meta.env.BASE_URL }).catch(() => {});
    });
  }
}
