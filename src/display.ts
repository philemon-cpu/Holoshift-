/**
 * Mode affichage : plein écran, écran toujours allumé, interface masquable.
 */
import { attachCanvas, isVideoPaused, markDirty, setVideoPaused, startLoop } from './create';
import { state } from './state';
import { t } from './i18n';
import { $, isIos, isStandalone, toast } from './dom';

let wakeLock: { release(): Promise<void> } | null = null;
let noSleep: HTMLVideoElement | null = null;
let hideTimer = 0;
let open = false;

async function requestWakeLock(): Promise<void> {
  try {
    const wl = (navigator as Navigator & { wakeLock?: { request(t: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock;
    if (wl) { wakeLock = await wl.request('screen'); return; }
  } catch { /* refusé : on tente la solution de secours */ }
  // Solution de secours : une minuscule vidéo muette en boucle empêche la mise en veille
  if (!noSleep) {
    noSleep = document.createElement('video');
    noSleep.src = `${import.meta.env.BASE_URL}media/keepawake.mp4`;
    noSleep.muted = true;
    noSleep.loop = true;
    noSleep.playsInline = true;
    noSleep.setAttribute('playsinline', '');
    noSleep.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none';
    document.body.appendChild(noSleep);
  }
  noSleep.play().catch(() => {});
}

function releaseWakeLock(): void {
  wakeLock?.release().catch(() => {});
  wakeLock = null;
  noSleep?.pause();
}

function showUi(autoHide = true): void {
  const ui = $('#displayUi');
  ui.classList.remove('off');
  clearTimeout(hideTimer);
  if (autoHide) hideTimer = window.setTimeout(() => ui.classList.add('off'), 3500);
}

function toggleUi(): void {
  const ui = $('#displayUi');
  if (ui.classList.contains('off')) showUi(); else { clearTimeout(hideTimer); ui.classList.add('off'); }
}

function updateButtons(): void {
  const v = state.media?.video;
  $('#dPlay').classList.toggle('hidden', !v);
  $('#dSound').classList.toggle('hidden', !v);
  $('#dPlay').textContent = isVideoPaused() ? '▶' : '⏸';
  $('#dSound').textContent = v && !v.muted ? '🔊' : '🔇';
  const canFs = !!document.documentElement.requestFullscreen || !!(document.documentElement as HTMLElement & { webkitRequestFullscreen?: unknown }).webkitRequestFullscreen;
  $('#dFull').classList.toggle('hidden', !canFs || isStandalone());
  $<HTMLInputElement>('#dSize').value = String(state.params.size);
  $<HTMLInputElement>('#dGap').value = String(state.params.gap);
}

async function enterFullscreen(): Promise<void> {
  const el = $('#display') as HTMLElement & { webkitRequestFullscreen?: () => Promise<void> };
  try {
    if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
    else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
  } catch { /* non disponible (ex. iPhone) */ }
}

function exitFullscreen(): void {
  const d = document as Document & { webkitExitFullscreen?: () => void; webkitFullscreenElement?: Element };
  if (d.fullscreenElement) d.exitFullscreen().catch(() => {});
  else if (d.webkitFullscreenElement) d.webkitExitFullscreen?.();
}

export function openDisplay(): void {
  if (!state.media || open) return;
  open = true;
  const d = $('#display');
  d.classList.remove('hidden');
  d.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  attachCanvas($('#displayStage'));
  startLoop();
  enterFullscreen();
  requestWakeLock();
  history.pushState({ display: true }, '');
  updateButtons();
  showUi();
  const iosNoFs = isIos() && !isStandalone();
  const msg = t('display.bright') + (iosNoFs ? `\n${t('display.iosNoFs')}` : '');
  const tEl = $('#toast');
  tEl.style.whiteSpace = 'pre-line';
  toast(msg, 4500, tEl);
  markDirty();
}

export function closeDisplay(fromPop = false): void {
  if (!open) return;
  open = false;
  const d = $('#display');
  d.classList.add('hidden');
  d.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  exitFullscreen();
  releaseWakeLock();
  attachCanvas($('#preview'));
  const v = state.media?.video;
  if (v && !v.muted) { v.muted = true; }
  if (!fromPop && history.state?.display) history.back();
}

export function initDisplay(): void {
  $('#launch').addEventListener('click', openDisplay);
  $('#dExit').addEventListener('click', (e) => { e.stopPropagation(); closeDisplay(); });
  $('#dFull').addEventListener('click', (e) => { e.stopPropagation(); enterFullscreen(); showUi(); });
  $('#dPlay').addEventListener('click', (e) => {
    e.stopPropagation();
    setVideoPaused(!isVideoPaused());
    updateButtons();
    showUi();
  });
  $('#dSound').addEventListener('click', (e) => {
    e.stopPropagation();
    const v = state.media?.video;
    if (v) { v.muted = !v.muted; if (!v.muted) v.volume = 1; if (v.paused && !isVideoPaused()) v.play().catch(() => {}); }
    updateButtons();
    showUi();
  });
  for (const [id, k] of [['#dSize', 'size'], ['#dGap', 'gap']] as const) {
    const inp = $<HTMLInputElement>(id);
    inp.addEventListener('input', () => { state.params[k] = Number(inp.value); markDirty(); showUi(); });
    inp.addEventListener('click', (e) => e.stopPropagation());
  }
  $('.display-bottom').addEventListener('click', (e) => { if (e.target !== e.currentTarget) e.stopPropagation(); });
  $('#display').addEventListener('click', toggleUi);
  addEventListener('popstate', () => { if (open) closeDisplay(true); });
  document.addEventListener('visibilitychange', () => {
    if (open && document.visibilityState === 'visible') requestWakeLock();
  });
  document.addEventListener('keydown', (e) => { if (open && e.key === 'Escape') closeDisplay(); });
}
