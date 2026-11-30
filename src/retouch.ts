/**
 * Retouche manuelle du masque d'une photo : gomme / restaurer, annulation.
 */
import { $, $$ } from './dom';

export function openRetouch(image: HTMLCanvasElement, mask: HTMLCanvasElement): Promise<HTMLCanvasElement | null> {
  const modal = $('#retouch');
  const view = $<HTMLCanvasElement>('#rtCanvas');
  const W = image.width;
  const H = image.height;
  view.width = W;
  view.height = H;
  const vctx = view.getContext('2d')!;

  // copie de travail du masque
  const work = document.createElement('canvas');
  work.width = W;
  work.height = H;
  const wctx = work.getContext('2d', { willReadFrequently: true })!;
  wctx.drawImage(mask, 0, 0);

  const tmp = document.createElement('canvas');
  tmp.width = W;
  tmp.height = H;
  const tctx = tmp.getContext('2d')!;

  let mode: 'erase' | 'restore' = 'erase';
  const undo: ImageData[] = [];
  let drawing = false;
  let last: { x: number; y: number } | null = null;
  let pending = false;

  const showRemoved = $<HTMLInputElement>('#rtShowRemoved');
  const sizeInput = $<HTMLInputElement>('#rtSize');

  function redraw() {
    pending = false;
    vctx.clearRect(0, 0, W, H);
    if (showRemoved.checked) {
      // image complète + voile magenta sur les zones retirées
      vctx.drawImage(image, 0, 0);
      tctx.globalCompositeOperation = 'source-over';
      tctx.clearRect(0, 0, W, H);
      tctx.fillStyle = 'rgba(255, 30, 120, 0.6)';
      tctx.fillRect(0, 0, W, H);
      tctx.globalCompositeOperation = 'destination-out';
      tctx.drawImage(work, 0, 0);
      vctx.drawImage(tmp, 0, 0);
    } else {
      // sujet détouré seul (sur damier)
      tctx.globalCompositeOperation = 'source-over';
      tctx.clearRect(0, 0, W, H);
      tctx.drawImage(image, 0, 0);
      tctx.globalCompositeOperation = 'destination-in';
      tctx.drawImage(work, 0, 0);
      vctx.drawImage(tmp, 0, 0);
    }
  }
  const schedule = () => { if (!pending) { pending = true; requestAnimationFrame(redraw); } };

  function toImage(e: PointerEvent) {
    const r = view.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H, scale: W / r.width };
  }

  function stroke(a: { x: number; y: number }, b: { x: number; y: number }, scale: number) {
    wctx.save();
    wctx.globalCompositeOperation = mode === 'erase' ? 'destination-out' : 'source-over';
    wctx.strokeStyle = '#fff';
    wctx.fillStyle = '#fff';
    wctx.lineCap = 'round';
    wctx.lineJoin = 'round';
    wctx.lineWidth = Number(sizeInput.value) * scale;
    wctx.beginPath();
    wctx.moveTo(a.x, a.y);
    wctx.lineTo(b.x + 0.01, b.y);
    wctx.stroke();
    wctx.restore();
    schedule();
  }

  const onDown = (e: PointerEvent) => {
    e.preventDefault();
    view.setPointerCapture(e.pointerId);
    drawing = true;
    undo.push(wctx.getImageData(0, 0, W, H));
    if (undo.length > 15) undo.shift();
    const p = toImage(e);
    last = p;
    stroke(p, p, p.scale);
  };
  const onMove = (e: PointerEvent) => {
    if (!drawing || !last) return;
    e.preventDefault();
    const p = toImage(e);
    stroke(last, p, p.scale);
    last = p;
  };
  const onUp = () => { drawing = false; last = null; };

  view.addEventListener('pointerdown', onDown);
  view.addEventListener('pointermove', onMove);
  view.addEventListener('pointerup', onUp);
  view.addEventListener('pointercancel', onUp);

  const modeBtns = $$('#rtMode button');
  const setMode = (m: 'erase' | 'restore') => {
    mode = m;
    modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.rt === m));
  };
  modeBtns.forEach((b) => (b.onclick = () => setMode(b.dataset.rt as 'erase' | 'restore')));
  setMode('erase');
  $('#rtUndo').onclick = () => { const d = undo.pop(); if (d) { wctx.putImageData(d, 0, 0); schedule(); } };
  showRemoved.onchange = schedule;

  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  redraw();

  return new Promise((resolve) => {
    const close = (result: HTMLCanvasElement | null) => {
      modal.classList.add('hidden');
      document.body.style.overflow = '';
      view.removeEventListener('pointerdown', onDown);
      view.removeEventListener('pointermove', onMove);
      view.removeEventListener('pointerup', onUp);
      view.removeEventListener('pointercancel', onUp);
      resolve(result);
    };
    $('#rtCancel').onclick = () => close(null);
    $('#rtDone').onclick = () => close(work);
  });
}
