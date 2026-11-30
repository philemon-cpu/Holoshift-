import '@fontsource/orbitron/600.css';
import '@fontsource/orbitron/800.css';
import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import './style.css';
import { applyI18n, detectLang, getLang, onLangChange, setLang } from './i18n';
import { $, $$, isIos, isStandalone } from './dom';
import { startParticles } from './particles';
import { getStep, goStep, initCreate, loadDemo, markDirty, startLoop, stopLoop, syncSource, updateAdjustUi } from './create';
import { initDisplay } from './display';
import { initExport } from './export';
import { initGuide } from './guide';
import { openRetouch } from './retouch';
import { state } from './state';

const particles = startParticles($<HTMLCanvasElement>('#particles'));

// ---------- langue
setLang(detectLang(), false);
const syncLangBtn = () => { $('#langBtn').textContent = getLang() === 'fr' ? 'EN' : 'FR'; };
$('#langBtn').addEventListener('click', () => setLang(getLang() === 'fr' ? 'en' : 'fr'));
onLangChange(() => { syncLangBtn(); if (state.media) updateAdjustUi(); });
syncLangBtn();

// ---------- modules
initCreate();
initDisplay();
initExport();
initGuide();
applyI18n(document);

$('#retouchBtn').addEventListener('click', async () => {
  const m = state.media;
  if (!m?.image || !state.photoMask) return;
  const res = await openRetouch(m.image, state.photoMask);
  if (res) {
    state.photoMask = res;
    syncSource();
    markDirty();
  }
});

// ---------- iPhone : tutoriel « écran d'accueil »
if (isIos() && !isStandalone()) $('#iosTip').classList.remove('hidden');

// ---------- installation (Android / ordinateur)
let deferredPrompt: (Event & { prompt(): Promise<void> }) | null = null;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e as typeof deferredPrompt;
  $('#installBox').classList.remove('hidden');
});
$('#installBtn').addEventListener('click', async () => {
  if (!deferredPrompt) return;
  await deferredPrompt.prompt();
  deferredPrompt = null;
  $('#installBox').classList.add('hidden');
});

// ---------- navigation (#/…)
const VIEWS: Record<string, string> = { '/': 'home', '/create': 'create', '/guide': 'guide', '/legal': 'legal', '/privacy': 'privacy' };

function route(): void {
  const hash = location.hash || '#/';
  const [path, query] = hash.slice(1).split('?');
  const name = VIEWS[path] ?? 'home';
  $$('.view').forEach((v) => v.classList.toggle('active', v.dataset.view === name));
  if (name === 'create') {
    particles.pause(true);
    if (query === 'demo') {
      history.replaceState(null, '', '#/create');
      loadDemo('video');
    } else {
      goStep(state.media ? Math.max(getStep(), 1) : 1);
    }
    startLoop();
  } else {
    particles.pause(false);
    stopLoop();
    state.media?.video?.pause();
    window.scrollTo({ top: 0 });
  }
}
addEventListener('hashchange', route);
route();

// ---------- service worker (hors ligne)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
  });
}
