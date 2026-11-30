import { describe, expect, it } from 'vitest';
import {
  animAt, apply, computeLayout, DEFAULT_SETTINGS, det, fitBox, rot90, seenByViewer, toClipMatrix,
} from '../src/layout';
import { pyramidForScreen, screenShortSideMm, strip, templateSvg, trapezoid } from '../src/pyramid';

const close = (a: number, b: number, eps = 1e-6) => expect(Math.abs(a - b)).toBeLessThan(eps);

describe('rot90', () => {
  it('fait tourner bas → gauche → haut → droite (repère écran, y vers le bas)', () => {
    expect(rot90({ x: 0, y: 1 }, 0)).toEqual({ x: 0, y: 1 });
    expect(rot90({ x: 0, y: 1 }, 1)).toEqual({ x: -1, y: 0 });
    expect(rot90({ x: 0, y: 1 }, 2)).toEqual({ x: 0, y: -1 });
    expect(rot90({ x: 0, y: 1 }, 3)).toEqual({ x: 1, y: 0 });
    expect(rot90({ x: 3, y: 4 }, 4)).toEqual({ x: 3, y: 4 });
  });
});

describe('fitBox', () => {
  it('respecte le ratio du sujet', () => {
    expect(fitBox(2, 100)).toEqual({ w: 100, h: 50 });
    expect(fitBox(0.5, 100)).toEqual({ w: 50, h: 100 });
    expect(fitBox(NaN, 100)).toEqual({ w: 100, h: 100 });
  });
});

describe('computeLayout — positions', () => {
  const L = computeLayout(1000, 2000, 0.5, DEFAULT_SETTINGS);

  it('utilise le plus petit côté de l’écran', () => {
    expect(L.radius).toBe(500);
    expect(L.center).toEqual({ x: 500, y: 1000 });
  });

  it('place 4 copies dans l’ordre bas, gauche, haut, droite', () => {
    expect(L.copies.map((c) => c.side)).toEqual(['bottom', 'left', 'top', 'right']);
    expect(L.copies.map((c) => c.outward)).toEqual([
      { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }, { x: 1, y: 0 },
    ]);
  });

  it('met les pieds au bord intérieur et la tête vers l’extérieur', () => {
    for (const c of L.copies) {
      const feet = apply(c.transform, 0.5, 1);
      const head = apply(c.transform, 0.5, 0);
      const dFeet = (feet.x - 500) * c.outward.x + (feet.y - 1000) * c.outward.y;
      const dHead = (head.x - 500) * c.outward.x + (head.y - 1000) * c.outward.y;
      close(dFeet, L.gapPx);
      close(dHead, L.gapPx + L.boxHeight);
      // centré sur l'axe
      const lat = (feet.x - 500) * c.viewerRight.x + (feet.y - 1000) * c.viewerRight.y;
      close(lat, 0);
    }
  });

  it('tourne chaque copie de 0°, 90°, 180°, 270°', () => {
    const ups = L.copies.map((c) => {
      const head = apply(c.transform, 0.5, 0);
      const feet = apply(c.transform, 0.5, 1);
      return Math.round((Math.atan2(head.y - feet.y, head.x - feet.x) * 180) / Math.PI);
    });
    // direction pieds → tête : bas (90°), gauche (180°), haut (-90°), droite (0°)
    expect(ups).toEqual([90, 180, -90, 0]);
  });

  it('applique l’effet miroir (déterminant négatif) sur toutes les copies', () => {
    for (const c of L.copies) expect(Math.sign(det(c.transform))).toBe(-1);
  });

  it('la copie du haut est l’image inversée gauche/droite, celle du bas retournée verticalement', () => {
    const [bottom, , top] = L.copies;
    // bas : la droite de l'image reste à droite de l'écran, la tête va vers le bas
    expect(apply(bottom.transform, 1, 0.5).x).toBeGreaterThan(apply(bottom.transform, 0, 0.5).x);
    expect(apply(bottom.transform, 0.5, 0).y).toBeGreaterThan(apply(bottom.transform, 0.5, 1).y);
    // haut : tête vers le haut, mais droite de l'image à gauche de l'écran (miroir)
    expect(apply(top.transform, 0.5, 0).y).toBeLessThan(apply(top.transform, 0.5, 1).y);
    expect(apply(top.transform, 1, 0.5).x).toBeLessThan(apply(top.transform, 0, 0.5).x);
  });

  it('ne déborde jamais de l’écran', () => {
    const big = computeLayout(800, 600, 1, { ...DEFAULT_SETTINGS, size: 1, gap: 0.6 });
    for (const c of big.copies) {
      for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const p = apply(c.transform, u, v);
        expect(p.x).toBeGreaterThanOrEqual(-1e-9);
        expect(p.x).toBeLessThanOrEqual(800 + 1e-9);
        expect(p.y).toBeGreaterThanOrEqual(-1e-9);
        expect(p.y).toBeLessThanOrEqual(600 + 1e-9);
      }
    }
  });

  it('s’adapte au mode paysage', () => {
    const land = computeLayout(2000, 1000, 1);
    expect(land.radius).toBe(500);
    expect(land.center).toEqual({ x: 1000, y: 500 });
  });
});

describe('Reflet dans la pyramide (ce que voit chaque observateur)', () => {
  for (const aspect of [0.5, 1, 1.7]) {
    const L = computeLayout(1080, 1920, aspect);
    for (const c of L.copies) {
      it(`côté ${c.side} (ratio ${aspect}) : image à l’endroit et non inversée`, () => {
        const head = seenByViewer(L, c, 0.5, 0);
        const feet = seenByViewer(L, c, 0.5, 1);
        const left = seenByViewer(L, c, 0, 0.5);
        const right = seenByViewer(L, c, 1, 0.5);
        expect(head.up).toBeGreaterThan(feet.up); // la tête en haut
        expect(right.right).toBeGreaterThan(left.right); // la droite à droite
      });
    }
  }

  it('sans correction miroir, le reflet est inversé gauche/droite', () => {
    const L = computeLayout(1000, 1000, 1, { ...DEFAULT_SETTINGS, mirror: false });
    for (const c of L.copies) {
      expect(seenByViewer(L, c, 1, 0.5).right).toBeLessThan(seenByViewer(L, c, 0, 0.5).right);
      expect(det(c.transform)).toBeGreaterThan(0);
    }
  });

  it('en mode inversé, la tête pointe vers le centre', () => {
    const L = computeLayout(1000, 1000, 1, { ...DEFAULT_SETTINGS, invert: true });
    for (const c of L.copies) {
      expect(seenByViewer(L, c, 0.5, 0).up).toBeLessThan(seenByViewer(L, c, 0.5, 1).up);
      close(seenByViewer(L, c, 0.5, 0).up, L.gapPx);
    }
  });

  it('les 4 copies sont identiques à une rotation près (vidéo synchronisée = même image)', () => {
    const L = computeLayout(900, 1600, 0.8);
    const ref = L.copies.map((c) => seenByViewer(L, c, 0.3, 0.7));
    for (const r of ref) {
      close(r.right, ref[0].right);
      close(r.up, ref[0].up);
    }
  });
});

describe('Animations', () => {
  it('reste dans des bornes raisonnables', () => {
    for (let t = 0; t < 20; t += 0.37) {
      for (const k of ['none', 'float', 'swing', 'spin'] as const) {
        const a = animAt(k, t);
        expect(Math.abs(a.scaleX)).toBeLessThanOrEqual(1);
        expect(a.offset).toBeGreaterThanOrEqual(0);
        expect(a.offset).toBeLessThan(0.06);
      }
    }
    expect(animAt('none', 3)).toEqual({ offset: 0, scaleX: 1 });
  });

  it('le flottement déplace le sujet le long de son axe', () => {
    const a = computeLayout(1000, 1000, 1, DEFAULT_SETTINGS, { offset: 0.05, scaleX: 1 });
    const b = computeLayout(1000, 1000, 1, DEFAULT_SETTINGS);
    const fa = seenByViewer(a, a.copies[0], 0.5, 1).up;
    const fb = seenByViewer(b, b.copies[0], 0.5, 1).up;
    close(fa - fb, 0.05 * 500);
  });
});

describe('toClipMatrix', () => {
  it('envoie les coins de l’écran sur [-1, 1]', () => {
    const t = { a: 100, b: 0, c: 0, d: 50, e: 0, f: 0 }; // (u,v) → (100u, 50v)
    const m = toClipMatrix(t, 100, 50);
    const map = (u: number, v: number) => [m[0] * u + m[3] * v + m[6], m[1] * u + m[4] * v + m[7]];
    expect(map(0, 0)).toEqual([-1, 1]);
    expect(map(1, 1)).toEqual([1, -1]);
  });
});

describe('Patron de pyramide', () => {
  it('calcule la largeur d’écran depuis la diagonale', () => {
    // 6.1" en 19.5:9 → ≈ 64.5 mm
    const w = screenShortSideMm(6.1, 19.5 / 9);
    expect(w).toBeGreaterThan(63);
    expect(w).toBeLessThan(66);
  });

  it('a des faces inclinées à 45°', () => {
    const d = pyramidForScreen(68);
    expect(d.large).toBeLessThanOrEqual(68);
    close((d.large - d.small) / 2, d.height, 0.06);
    close(d.slant, d.height * Math.SQRT2, 0.15);
  });

  it('le trapèze a les bonnes dimensions', () => {
    const d = pyramidForScreen(70);
    const t = trapezoid(d);
    close(t[1].x - t[0].x, d.small);
    close(t[2].x - t[3].x, d.large);
    close(t[0].y - t[3].y, d.slant);
  });

  it('les 4 faces de la bande partagent leurs arêtes', () => {
    const d = pyramidForScreen(70);
    const s = strip(d);
    expect(s.faces).toHaveLength(4);
    for (let i = 1; i < 4; i++) {
      const prev = s.faces[i - 1];
      const cur = s.faces[i];
      // arête droite de la précédente = arête gauche de la suivante
      expect(prev[1]).toEqual(cur[0]);
      expect(prev[2]).toEqual(cur[3]);
    }
    expect(s.folds).toHaveLength(4);
  });

  it('produit un SVG en millimètres réels', () => {
    const svg = templateSvg(pyramidForScreen(70), { title: 'T', cut: 'c', fold: 'f', glue: 'g', check: '5 cm' });
    expect(svg).toMatch(/width="\d+mm"/);
    expect(svg.match(/<polygon/g)).toHaveLength(5);
  });
});
