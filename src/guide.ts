/** Page « Guide pyramide » : patron sur mesure, téléchargement et impression. */
import { pyramidForScreen, screenShortSideMm, templateSvg } from './pyramid';
import { state } from './state';
import { t, onLangChange } from './i18n';
import { $, downloadBlob } from './dom';

function screenRatio(): number {
  const a = Math.max(screen.width, screen.height);
  const b = Math.min(screen.width, screen.height);
  const r = a / b;
  // sur ordinateur, on suppose un téléphone récent (19,5:9)
  return matchMedia('(pointer: coarse)').matches && r > 1.4 ? r : 19.5 / 9;
}

function currentSvg(): { svg: string; mm: number } {
  const diag = Math.min(13, Math.max(3.5, Number($<HTMLInputElement>('#diag').value.replace(',', '.')) || 6.1));
  const mm = screenShortSideMm(diag, screenRatio());
  const d = pyramidForScreen(mm, state.params.gap);
  const svg = templateSvg(d, { title: t('tpl.title'), cut: t('tpl.cut'), fold: t('tpl.fold'), glue: t('tpl.glue'), check: t('tpl.check') });
  $('#dims').innerHTML = `
    <div><b>${(d.small / 10).toFixed(1)} cm</b><small>${t('guide.small')}</small></div>
    <div><b>${(d.large / 10).toFixed(1)} cm</b><small>${t('guide.large')}</small></div>
    <div><b>${(d.slant / 10).toFixed(1)} cm</b><small>${t('guide.slant')}</small></div>`;
  return { svg, mm };
}

const stripXml = (svg: string) => svg.replace(/^<\?xml[^>]*>\s*/, '');

function refresh() {
  $('#templatePreview').innerHTML = stripXml(currentSvg().svg);
}

export function initGuide(): void {
  const input = $<HTMLInputElement>('#diag');
  try { const saved = localStorage.getItem('holoshift.diag'); if (saved) input.value = saved; } catch { /* ignore */ }
  input.addEventListener('input', () => {
    try { localStorage.setItem('holoshift.diag', input.value); } catch { /* ignore */ }
    refresh();
  });
  $('#dlTemplate').addEventListener('click', () => {
    downloadBlob(new Blob([currentSvg().svg], { type: 'image/svg+xml' }), 'holoshift-pyramide.svg');
  });
  $('#printTemplate').addEventListener('click', () => {
    const svg = stripXml(currentSvg().svg);
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
    document.body.appendChild(frame);
    const doc = frame.contentDocument!;
    doc.open();
    doc.write(`<!doctype html><html><head><meta charset="utf-8"><title>HoloShift</title><style>@page{size:A4;margin:10mm}body{margin:0}svg{display:block}</style></head><body>${svg}</body></html>`);
    doc.close();
    setTimeout(() => {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
      setTimeout(() => frame.parentNode?.removeChild(frame), 60000);
    }, 250);
  });
  onLangChange(refresh);
  refresh();
}
