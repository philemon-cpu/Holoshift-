/**
 * Patron de la pyramide (tronquée, faces à 45°) adapté à la taille du téléphone.
 * Toutes les longueurs sont en millimètres.
 */

export interface PyramidDims {
  /** Petit côté (posé sur l'écran, au centre) */
  small: number;
  /** Grand côté (en haut) */
  large: number;
  /** Hauteur de chaque trapèze (longueur de la pente) */
  slant: number;
  /** Hauteur verticale de la pyramide une fois posée */
  height: number;
}

/** Largeur (petit côté) de l'écran à partir de la diagonale (pouces) et du ratio hauteur/largeur. */
export function screenShortSideMm(diagonalInches: number, ratio: number): number {
  const r = ratio >= 1 ? ratio : 1 / ratio;
  return (diagonalInches * 25.4) / Math.sqrt(1 + r * r);
}

/**
 * Dimensions de la pyramide pour un écran de largeur `screenMm`.
 * `gap` = distance centre → sujet utilisée dans la composition (fraction du demi-côté).
 */
export function pyramidForScreen(screenMm: number, gap = 0.18): PyramidDims {
  const large = round1(screenMm * 0.95);
  const small = round1(Math.max(8, screenMm * gap));
  const height = (large - small) / 2; // faces à 45° : avancée horizontale = hauteur
  const slant = round1(height * Math.SQRT2);
  return { small, large, slant, height: round1(height) };
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export interface Pt { x: number; y: number }

/** Une face : trapèze isocèle (petit côté, grand côté, hauteur = pente). */
export function trapezoid(d: PyramidDims): Pt[] {
  const o = (d.large - d.small) / 2;
  return [
    { x: o, y: d.slant },
    { x: o + d.small, y: d.slant },
    { x: d.large, y: 0 },
    { x: 0, y: 0 },
  ];
}

/**
 * Bande de 4 faces alternées (tête-bêche) qui se plient pour former la pyramide,
 * plus une languette de collage. Renvoie les polygones des faces, la languette
 * et les lignes de pliage.
 */
export function strip(d: PyramidDims, tab = 8): { faces: Pt[][]; tab: Pt[]; folds: [Pt, Pt][]; width: number; height: number } {
  const o = (d.large - d.small) / 2;
  const faces: Pt[][] = [];
  const folds: [Pt, Pt][] = [];
  for (let i = 0; i < 4; i++) {
    const x0 = i * (o + d.small);
    // face paire : grand côté en haut ; impaire : grand côté en bas
    const up = i % 2 === 0;
    const yTop = 0;
    const yBot = d.slant;
    const face = up
      ? [
          { x: x0, y: yTop },
          { x: x0 + d.large, y: yTop },
          { x: x0 + o + d.small, y: yBot },
          { x: x0 + o, y: yBot },
        ]
      : [
          { x: x0 + o, y: yTop },
          { x: x0 + o + d.small, y: yTop },
          { x: x0 + d.large, y: yBot },
          { x: x0, y: yBot },
        ];
    faces.push(face);
    if (i > 0) {
      // arête commune avec la face précédente
      folds.push(up ? [face[0], face[3]] : [face[0], face[3]]);
    }
  }
  // languette sur l'arête droite de la dernière face
  const last = faces[3];
  const a = last[1];
  const b = last[2];
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  const nx = (dy / len) * tab;
  const ny = (-dx / len) * tab;
  // normale vers l'extérieur (droite)
  const sgn = nx < 0 ? -1 : 1;
  const tabPoly = [
    a,
    { x: a.x + sgn * nx + (dx / len) * tab * 0.6, y: a.y + sgn * ny + (dy / len) * tab * 0.6 },
    { x: b.x + sgn * nx - (dx / len) * tab * 0.6, y: b.y + sgn * ny - (dy / len) * tab * 0.6 },
    b,
  ];
  const width = Math.max(...faces.flat().map((p) => p.x), ...tabPoly.map((p) => p.x));
  return { faces, tab: tabPoly, folds: [...folds, [a, b]], width, height: d.slant };
}

/** Génère le patron imprimable en SVG (unités réelles en mm, à imprimer à 100 %). */
export function templateSvg(d: PyramidDims, labels: { title: string; cut: string; fold: string; glue: string; check: string }): string {
  const s = strip(d);
  const margin = 12;
  const rulerH = 22;
  const W = Math.ceil(Math.max(s.width, 60) + margin * 2);
  const H = Math.ceil(s.height + margin * 2 + rulerH + 14);
  const pts = (p: Pt[]) => p.map((q) => `${(q.x + margin).toFixed(2)},${(q.y + margin + 14).toFixed(2)}`).join(' ');
  const faces = s.faces.map((f) => `<polygon points="${pts(f)}" fill="none" stroke="#000" stroke-width="0.35"/>`).join('');
  const tab = `<polygon points="${pts(s.tab)}" fill="#eee" stroke="#000" stroke-width="0.35"/>`;
  const folds = s.folds
    .map(([a, b]) => `<line x1="${(a.x + margin).toFixed(2)}" y1="${(a.y + margin + 14).toFixed(2)}" x2="${(b.x + margin).toFixed(2)}" y2="${(b.y + margin + 14).toFixed(2)}" stroke="#d00" stroke-width="0.3" stroke-dasharray="2 1.5"/>`)
    .join('');
  const ry = H - rulerH + 4;
  let ruler = `<line x1="${margin}" y1="${ry}" x2="${margin + 50}" y2="${ry}" stroke="#000" stroke-width="0.4"/>`;
  for (let i = 0; i <= 50; i += 10) {
    ruler += `<line x1="${margin + i}" y1="${ry - 2}" x2="${margin + i}" y2="${ry + 2}" stroke="#000" stroke-width="0.3"/>`;
  }
  const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}" font-family="Arial, sans-serif">
<rect width="${W}" height="${H}" fill="#fff"/>
<text x="${margin}" y="${margin}" font-size="4.2" font-weight="bold">${esc(labels.title)}</text>
<text x="${margin}" y="${margin + 5}" font-size="2.8">${d.small} × ${d.large} × ${d.slant} mm — ${esc(labels.cut)} · <tspan fill="#d00">${esc(labels.fold)}</tspan> · ${esc(labels.glue)}</text>
${faces}${tab}${folds}
${ruler}
<text x="${margin}" y="${ry + 8}" font-size="2.8">${esc(labels.check)}</text>
</svg>`;
}
