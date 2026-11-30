/**
 * Parcours de création en 3 étapes : Importer → Ajuster → Projeter.
 */
import { animAt, NO_ANIM, type AnimKind } from './layout';
import { DEFAULT_RENDER, Renderer } from './renderer';
import { computeVideoMasks, maskAt, segmentPhoto } from './segment';
import { hexToRgb, isGray, state, type CutMode, type Media } from './state';
import { t } from './i18n';
import { $, $$, toast } from './dom';

const MAX_PHOTO = 1600;
const MAX_VIDEO_SECONDS = 30;

let renderer: Renderer | null = null;
let dirty = true;
let raf = 0;
let running = false;
let lastVideoTime = -1;
let lastMaskIndex = -1;
let abortCtl: AbortController | null = null;
let currentStep = 1;
const holder = document.createElement('div');

export function getRenderer(): Renderer | null { return renderer; }
export function markDirty(): void { dirty = true; }
export function getStep(): number { return currentStep; }

/** Paramètres de rendu complets (dont la clé couleur selon le mode de détourage). */
export function effectiveParams() {
  const p = { ...state.params };
  const rgb = hexToRgb(state.keyHex);
  p.keyColor = rgb;
  p.keyMode = state.cut === 'key' ? (isGray(rgb) ? 'luma' : 'chroma') : 'none';
  return p;
}

// ------------------------------------------------------------------ rendu

function ensureRenderer(): Renderer | null {
  if (renderer && !renderer.isLost) return renderer;
  try {
    const c = document.createElement('canvas');
    renderer = new Renderer(c);
    return renderer;
  } catch {
    toast(t('err.webgl'));
    return null;
  }
}

/** Remet la source et le masque courants dans le moteur (après chargement ou changement de mode). */
export function syncSource(): void {
  const r = ensureRenderer();
  const m = state.media;
  if (!r || !m) return;
  if (m.kind === 'image' && m.image) {
    r.setSource(m.image, m.width, m.height);
    r.setMask(state.cut === 'ai' ? state.photoMask : null);
  } else if (m.video) {
    r.setSource(m.video, m.width, m.height);
    lastVideoTime = -1;
    lastMaskIndex = -1;
    if (!(state.cut === 'ai' && state.videoMasks)) r.setMask(null);
  }
  dirty = true;
}

export function attachCanvas(parent: HTMLElement): void {
  const r = ensureRenderer();
  if (r && r.canvas.parentElement !== parent) parent.appendChild(r.canvas);
  dirty = true;
}

function frame(now: number): void {
  raf = requestAnimationFrame(frame);
  const r = renderer;
  const m = state.media;
  if (!r || !m) return;
  const parent = r.canvas.parentElement;
  if (!parent || !parent.isConnected) return;
  const rect = parent.getBoundingClientRect();
  if (rect.width < 2 || rect.height < 2) return;
  const dpr = Math.min(2, devicePixelRatio || 1);
  const w = Math.round(rect.width * dpr);
  const h = Math.round(rect.height * dpr);
  if (r.canvas.width !== w || r.canvas.height !== h) { r.resize(rect.width, rect.height, dpr); dirty = true; }

  if (m.kind === 'video' && m.video) {
    const v = m.video;
    if (v.currentTime >= m.end - 0.03 || v.currentTime < m.start - 0.25) {
      v.currentTime = m.start;
      if (v.paused && !videoPausedByUser) v.play().catch(() => {});
    }
    if (v.readyState >= 2 && v.currentTime !== lastVideoTime) {
      lastVideoTime = v.currentTime;
      r.setSource(v, m.width, m.height);
      if (state.cut === 'ai' && state.videoMasks) {
        const found = maskAt(state.videoMasks, v.currentTime);
        if (found && found.index !== lastMaskIndex) {
          lastMaskIndex = found.index;
          r.setMask(found.mask);
        }
      }
      dirty = true;
    }
  }
  const animate = m.kind === 'image' && state.anim !== 'none';
  if (dirty || animate) {
    r.render(effectiveParams(), animate ? animAt(state.anim, now / 1000) : NO_ANIM);
    dirty = false;
  }
}

export function startLoop(): void {
  if (running) return;
  running = true;
  raf = requestAnimationFrame(frame);
}

export function stopLoop(): void {
  running = false;
  cancelAnimationFrame(raf);
}

let videoPausedByUser = false;
export function setVideoPaused(p: boolean): void {
  videoPausedByUser = p;
  const v = state.media?.video;
  if (!v) return;
  if (p) v.pause(); else v.play().catch(() => {});
}
export function isVideoPaused(): boolean { return videoPausedByUser; }

// ------------------------------------------------------------------ étapes

export function goStep(n: number): void {
  if (n > 1 && !state.media) n = 1;
  currentStep = n;
  $$('.stepper li').forEach((li) => {
    const s = Number(li.dataset.step);
    li.classList.toggle('current', s === n);
    li.classList.toggle('done', s < n);
  });
  $$('[data-panel]').forEach((p) => p.classList.toggle('active', Number(p.dataset.panel) === n));
  if (n === 2) {
    attachCanvas($('#preview'));
    updateAdjustUi();
    startLoop();
  }
  if (n === 3) {
    attachCanvas($('#preview'));
  }
  if (n === 1) {
    abortCtl?.abort();
  }
  const v = state.media?.video;
  if (v) { if (n === 1) v.pause(); else if (!videoPausedByUser) v.play().catch(() => {}); }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ------------------------------------------------------------------ import

function disposeMedia(): void {
  const m = state.media;
  abortCtl?.abort();
  if (m?.video) { m.video.pause(); m.video.removeAttribute('src'); m.video.load(); m.video.remove(); }
  if (m && m.url.startsWith('blob:')) URL.revokeObjectURL(m.url);
  state.media = null;
  state.photoMask = null;
  state.videoMasks = null;
  state.videoMasksKey = '';
}

async function loadImage(url: string): Promise<HTMLCanvasElement> {
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  await img.decode();
  const k = Math.min(1, MAX_PHOTO / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.naturalWidth * k));
  c.height = Math.max(1, Math.round(img.naturalHeight * k));
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

async function loadVideoEl(url: string): Promise<HTMLVideoElement> {
  const v = document.createElement('video');
  v.muted = true;
  v.defaultMuted = true;
  v.loop = false;
  v.playsInline = true;
  v.setAttribute('playsinline', '');
  v.setAttribute('muted', '');
  v.preload = 'auto';
  v.crossOrigin = 'anonymous';
  holder.appendChild(v);
  v.src = url;
  await new Promise<void>((res, rej) => {
    const to = setTimeout(() => rej(new Error('timeout')), 20000);
    v.onloadeddata = () => { clearTimeout(to); res(); };
    v.onerror = () => { clearTimeout(to); rej(new Error('video')); };
    v.load();
  });
  return v;
}

export async function importFile(file: File): Promise<void> {
  const isVideo = file.type.startsWith('video/') || /\.(mp4|mov|webm|m4v|3gp)$/i.test(file.name);
  const url = URL.createObjectURL(file);
  await importUrl(url, isVideo ? 'video' : 'image', file.name);
}

export async function importUrl(url: string, kind: 'image' | 'video', name: string, demo?: 'photo' | 'video'): Promise<void> {
  disposeMedia();
  globalBusy(true);
  try {
    let media: Media;
    if (kind === 'image') {
      const image = await loadImage(url);
      media = { kind, name, url, image, width: image.width, height: image.height, duration: 0, start: 0, end: 0, demo };
    } else {
      const video = await loadVideoEl(url);
      const duration = Number.isFinite(video.duration) ? video.duration : MAX_VIDEO_SECONDS;
      media = {
        kind, name, url, video, width: video.videoWidth || 640, height: video.videoHeight || 360,
        duration, start: 0, end: Math.min(duration, MAX_VIDEO_SECONDS), demo,
      };
    }
    state.media = media;
    // Mode de détourage par défaut
    state.anim = 'none';
    if (demo === 'photo') { state.cut = 'none'; state.anim = 'swing'; }
    else if (demo === 'video') { state.cut = 'key'; state.keyHex = '#000000'; }
    else state.cut = 'ai';
    state.params = { ...state.params, ...pickLook(DEFAULT_RENDER) };
    if (demo) state.params.glow = 0.6;
    syncSource();
    globalBusy(false);
    if (media.kind === 'video' && media.duration > MAX_VIDEO_SECONDS + 0.5) {
      showTrim(media);
      return;
    }
    goStep(2);
    await applyCut();
  } catch (e) {
    console.error(e);
    globalBusy(false);
    disposeMedia();
    toast(t('err.file'));
  }
}

function pickLook(p: typeof DEFAULT_RENDER) {
  const { size, gap, brightness, contrast, glow, clip, mirror, invert, keyThreshold, keySoftness } = p;
  return { size, gap, brightness, contrast, glow, clip, mirror, invert, keyThreshold, keySoftness };
}

function globalBusy(on: boolean): void {
  document.body.style.cursor = on ? 'progress' : '';
}

// ------------------------------------------------------------------ découpe vidéo (début/fin)

function fmt(s: number): string {
  const m = Math.floor(s / 60);
  const r = s - m * 60;
  return m ? `${m} min ${r.toFixed(0).padStart(2, '0')} s` : `${r.toFixed(1)} s`;
}

function showTrim(media: Media): void {
  const box = $('#trimBox');
  box.classList.remove('hidden');
  const v = $<HTMLVideoElement>('#trimVideo');
  v.src = media.url;
  const s = $<HTMLInputElement>('#trimStart');
  const e = $<HTMLInputElement>('#trimEnd');
  for (const inp of [s, e]) { inp.max = String(media.duration); }
  s.value = '0';
  e.value = String(Math.min(media.duration, MAX_VIDEO_SECONDS));
  const update = (changed: 'start' | 'end') => {
    let a = Number(s.value);
    let b = Number(e.value);
    if (changed === 'start') {
      if (b <= a + 0.5) b = Math.min(media.duration, a + 1);
      if (b - a > MAX_VIDEO_SECONDS) b = a + MAX_VIDEO_SECONDS;
    } else {
      if (a >= b - 0.5) a = Math.max(0, b - 1);
      if (b - a > MAX_VIDEO_SECONDS) a = b - MAX_VIDEO_SECONDS;
    }
    s.value = String(a);
    e.value = String(b);
    $('#trimStartOut').textContent = fmt(a);
    $('#trimEndOut').textContent = fmt(b) + ` (${(b - a).toFixed(1)} s)`;
    v.currentTime = changed === 'start' ? a : b;
  };
  s.oninput = () => update('start');
  e.oninput = () => update('end');
  update('end');
  $('#trimOk').onclick = async () => {
    media.start = Number(s.value);
    media.end = Number(e.value);
    v.removeAttribute('src');
    v.load();
    box.classList.add('hidden');
    if (media.video) media.video.currentTime = media.start;
    goStep(2);
    await applyCut();
  };
  box.scrollIntoView({ behavior: 'smooth' });
}

// ------------------------------------------------------------------ détourage

function busy(text: string | null, fraction?: number, cancellable = false): void {
  const el = $('#busy');
  if (text === null) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  $('#busyText').textContent = text;
  const bar = $('#busyBar');
  const prog = bar.parentElement!;
  if (fraction === undefined) prog.classList.add('indeterminate');
  else { prog.classList.remove('indeterminate'); bar.style.width = `${Math.round(fraction * 100)}%`; }
  $('#busyCancel').classList.toggle('hidden', !cancellable);
}

let cutToken = 0;

export async function applyCut(): Promise<void> {
  const m = state.media;
  if (!m) return;
  const token = ++cutToken;
  abortCtl?.abort();
  abortCtl = null;
  updateAdjustUi();
  syncSource();
  busy(null);
  if (state.cut !== 'ai') return;

  if (m.kind === 'image' && m.image) {
    if (state.photoMask) { syncSource(); return; }
    try {
      busy(t('busy.loadingAi', { p: 0 }), 0);
      let phase = 'download';
      const mask = await segmentPhoto(m.image, (ph, f) => {
        if (token !== cutToken) return;
        if (ph === 'download' && phase === 'download') {
          busy(`${t('busy.loadingAi', { p: Math.round(f * 100) })}\n${t('busy.loadingAiOnce')}`, f);
          if (f >= 1) { phase = 'compute'; busy(t('busy.cutting')); }
        } else if (ph === 'compute') {
          phase = 'compute';
          busy(t('busy.cutting'));
        }
      });
      if (token !== cutToken || state.media !== m) return;
      state.photoMask = mask;
      syncSource();
      updateAdjustUi();
      busy(null);
    } catch (e) {
      console.error(e);
      if (token !== cutToken) return;
      busy(null);
      toast(t('err.ai'));
      setCut('none');
    }
    return;
  }

  // vidéo
  const key = `${state.videoAi}:${m.start}:${m.end}`;
  if (state.videoMasks && state.videoMasksKey === key) { syncSource(); return; }
  state.videoMasks = null;
  const ctl = new AbortController();
  abortCtl = ctl;
  const t0 = performance.now();
  let computeStart = 0;
  busy(t('busy.loadingAi', { p: 0 }), 0, true);
  $('#busyCancel').onclick = () => { ctl.abort(); };
  try {
    const masks = await computeVideoMasks(m.url, m.start, m.end, state.videoAi, (ph, f) => {
      if (ctl.signal.aborted) return;
      if (ph === 'download') busy(t('busy.loadingAi', { p: Math.round(f * 100) }), f, true);
      else {
        if (!computeStart) computeStart = performance.now();
        const el = (performance.now() - computeStart) / 1000;
        const eta = f > 0.03 ? Math.max(0, Math.round((el / f) * (1 - f))) : null;
        busy(t('busy.video', { p: Math.round(f * 100) }) + (eta !== null ? `\n${t('busy.videoEta', { s: eta })}` : ''), f, true);
      }
    }, ctl.signal);
    if (ctl.signal.aborted || token !== cutToken || state.media !== m) return;
    state.videoMasks = masks;
    state.videoMasksKey = key;
    console.info(`[HoloShift] masques vidéo : ${masks.frames.length} en ${((performance.now() - t0) / 1000).toFixed(1)} s`);
    syncSource();
    busy(null);
  } catch (e) {
    if (token !== cutToken) return;
    busy(null);
    if ((e as Error).name !== 'AbortError') { console.error(e); toast(t('err.ai')); }
    setCut('none');
  } finally {
    if (abortCtl === ctl) abortCtl = null;
  }
}

export function setCut(mode: CutMode): void {
  state.cut = mode;
  updateAdjustUi();
  syncSource();
}

// ------------------------------------------------------------------ interface « Ajuster »

const lookInputs: Array<[string, keyof typeof DEFAULT_RENDER]> = [
  ['#pSize', 'size'], ['#pGap', 'gap'], ['#pBright', 'brightness'], ['#pContrast', 'contrast'], ['#pGlow', 'glow'],
  ['#keyTh', 'keyThreshold'], ['#keySoft', 'keySoftness'],
];
const lookChecks: Array<[string, 'clip' | 'mirror' | 'invert']> = [['#pClip', 'clip'], ['#pMirror', 'mirror'], ['#pInvert', 'invert']];

export function updateAdjustUi(): void {
  const m = state.media;
  const isVideo = m?.kind === 'video';
  $$('#cutMode button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.cut));
  $$('#videoAi button').forEach((b) => b.classList.toggle('active', b.dataset.q === state.videoAi));
  $$('#animKind button').forEach((b) => b.classList.toggle('active', b.dataset.anim === state.anim));
  $$('#keySwatches button').forEach((b) => b.classList.toggle('active', b.dataset.color === state.keyHex));
  $('[data-cut="ai-video"]').classList.toggle('hidden', !(isVideo && state.cut === 'ai'));
  $('[data-cut="key"]').classList.toggle('hidden', state.cut !== 'key');
  $('[data-cut="retouch"]').classList.toggle('hidden', !(m?.kind === 'image' && state.cut === 'ai' && state.photoMask));
  $('#tabAnimBtn').classList.toggle('hidden', isVideo);
  const hint = state.cut === 'ai' ? (isVideo ? 'cut.hintAiVideo' : 'cut.hintAiPhoto') : state.cut === 'key' ? 'cut.hintKey' : 'cut.hintNone';
  $('#cutHint').textContent = t(hint);
  for (const [sel, k] of lookInputs) $<HTMLInputElement>(sel).value = String(state.params[k]);
  for (const [sel, k] of lookChecks) $<HTMLInputElement>(sel).checked = state.params[k];
  $<HTMLInputElement>('#keyColor').value = state.keyHex;
  // ratio de l'aperçu = ratio de l'écran du téléphone (portrait)
  const ar = Math.min(innerWidth, innerHeight) / Math.max(innerWidth, innerHeight);
  $('#preview').style.setProperty('--ar', String(innerWidth < 820 ? ar : 9 / 19.5));
  dirty = true;
}

export function initCreate(): void {
  holder.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none;overflow:hidden;z-index:-1';
  document.body.appendChild(holder);

  for (const id of ['#fileGallery', '#fileCamera', '#fileVideo']) {
    const inp = $<HTMLInputElement>(id);
    inp.addEventListener('change', () => {
      const f = inp.files?.[0];
      inp.value = '';
      if (f) importFile(f);
    });
  }
  $$('[data-demo]').forEach((b) => b.addEventListener('click', () => loadDemo(b.dataset.demo as 'photo' | 'video')));
  $$('[data-goto]').forEach((b) => b.addEventListener('click', () => goStep(Number(b.dataset.goto))));

  $$('.tab').forEach((tab) => tab.addEventListener('click', () => {
    $$('.tab').forEach((x) => x.classList.toggle('active', x === tab));
    $$('[data-tabpanel]').forEach((p) => p.classList.toggle('hidden', p.dataset.tabpanel !== tab.dataset.tab));
  }));

  $$('#cutMode button').forEach((b) => b.addEventListener('click', () => {
    state.cut = b.dataset.mode as CutMode;
    applyCut();
  }));
  $$('#videoAi button').forEach((b) => b.addEventListener('click', () => {
    state.videoAi = b.dataset.q as 'person' | 'hq';
    applyCut();
  }));
  $$('#animKind button').forEach((b) => b.addEventListener('click', () => {
    state.anim = b.dataset.anim as AnimKind;
    updateAdjustUi();
  }));
  $$('#keySwatches button').forEach((b) => b.addEventListener('click', () => {
    state.keyHex = b.dataset.color!;
    updateAdjustUi();
  }));
  $<HTMLInputElement>('#keyColor').addEventListener('input', (e) => {
    state.keyHex = (e.target as HTMLInputElement).value;
    updateAdjustUi();
  });
  for (const [sel, k] of lookInputs) {
    $<HTMLInputElement>(sel).addEventListener('input', (e) => {
      (state.params as unknown as Record<string, number>)[k] = Number((e.target as HTMLInputElement).value);
      dirty = true;
    });
  }
  for (const [sel, k] of lookChecks) {
    $<HTMLInputElement>(sel).addEventListener('change', (e) => {
      state.params[k] = (e.target as HTMLInputElement).checked;
      dirty = true;
    });
  }
  $('#resetLook').addEventListener('click', () => {
    state.params = { ...state.params, ...pickLook(DEFAULT_RENDER) };
    updateAdjustUi();
  });
  addEventListener('resize', () => { if (state.media) updateAdjustUi(); });
}

export async function loadDemo(which: 'photo' | 'video'): Promise<void> {
  const base = import.meta.env.BASE_URL;
  if (which === 'photo') await importUrl(`${base}demo/crystal.png`, 'image', 'crystal.png', 'photo');
  else await importUrl(`${base}demo/orbit.mp4`, 'video', 'orbit.mp4', 'video');
}
