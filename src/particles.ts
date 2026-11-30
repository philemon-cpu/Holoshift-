/** Particules de lumière en arrière-plan : légères, en pause si l'onglet est caché ou si l'utilisateur préfère moins d'animations. */
export function startParticles(canvas: HTMLCanvasElement): { pause(v: boolean): void } {
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false;
  let raf = 0;
  let w = 0;
  let h = 0;
  const dpr = Math.min(2, devicePixelRatio || 1);
  const colors = ['34,230,255', '139,92,255', '255,61,242', '158,243,255'];
  type P = { x: number; y: number; r: number; vx: number; vy: number; c: string; tw: number };
  let ps: P[] = [];

  function resize() {
    w = innerWidth;
    h = innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const n = Math.round(Math.min(46, (w * h) / 16000));
    ps = Array.from({ length: n }, () => ({
      x: Math.random() * w, y: Math.random() * h, r: 0.6 + Math.random() * 1.8,
      vx: (Math.random() - 0.5) * 0.12, vy: -0.05 - Math.random() * 0.2,
      c: colors[(Math.random() * colors.length) | 0], tw: Math.random() * 6.28,
    }));
    draw(0);
  }

  function draw(t: number) {
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (const p of ps) {
      const a = 0.35 + 0.35 * Math.sin(p.tw + t * 0.0015);
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
      g.addColorStop(0, `rgba(${p.c},${a})`);
      g.addColorStop(1, `rgba(${p.c},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 5, 0, 6.283);
      ctx.fill();
    }
  }

  let last = 0;
  function loop(t: number) {
    raf = requestAnimationFrame(loop);
    if (t - last < 33) return; // ~30 i/s suffit
    last = t;
    for (const p of ps) {
      p.x += p.vx; p.y += p.vy;
      if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
      if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
    }
    draw(t);
  }

  function update() {
    cancelAnimationFrame(raf);
    if (!paused && !reduce.matches && !document.hidden) raf = requestAnimationFrame(loop);
  }

  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', update);
  reduce.addEventListener?.('change', update);
  resize();
  update();
  return { pause(v: boolean) { paused = v; update(); } };
}
