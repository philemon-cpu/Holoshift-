/**
 * Géométrie de la composition « hologramme » à 4 vues (Pepper's ghost).
 *
 * Repère écran : origine en haut à gauche, x vers la droite, y vers le BAS (pixels).
 * Repère image : (u, v) ∈ [0,1]², u = 0 à gauche, v = 0 en HAUT de l'image (la tête).
 *
 * La pyramide est posée pointe en bas au centre de l'écran. Chaque face, inclinée à 45°,
 * renvoie vers l'observateur la partie de l'écran qui se trouve de son côté :
 *  - plus un point est loin du centre, plus il apparaît HAUT dans le reflet ;
 *  - la direction latérale est conservée (pas d'inversion gauche/droite à l'écran),
 *    mais l'image est vue « en miroir » : il faut donc la retourner verticalement
 *    (et non la tourner de 180°) pour que le reflet soit à l'endroit.
 *
 * Copie « bas » (k = 0, observateur côté bas de l'écran) : retournement vertical.
 * Les copies k = 1, 2, 3 sont la copie « bas » tournée de 90°, 180°, 270° autour du centre.
 */

export type Side = 'bottom' | 'left' | 'top' | 'right';
export const SIDES: Side[] = ['bottom', 'left', 'top', 'right'];

export interface Vec2 { x: number; y: number }

/** Transformation affine : x = a·u + c·v + e ; y = b·u + d·v + f */
export interface Affine { a: number; b: number; c: number; d: number; e: number; f: number }

export interface LayoutSettings {
  /** Taille du sujet, en fraction du demi-côté utile R (0.1 … 1) */
  size: number;
  /** Distance entre le centre et le bord intérieur du sujet, en fraction de R (0 … 0.8) */
  gap: number;
  /** Correction miroir (recommandée : true) */
  mirror: boolean;
  /** Inverse le sens : tête vers le centre (pyramides utilisées « à l'envers ») */
  invert: boolean;
}

export interface AnimState {
  /** Décalage le long de l'axe (fraction de R), pour le flottement */
  offset: number;
  /** Facteur horizontal (-1 … 1) pour la rotation simulée autour de l'axe vertical */
  scaleX: number;
}

export const DEFAULT_SETTINGS: LayoutSettings = { size: 0.78, gap: 0.18, mirror: true, invert: false };
export const NO_ANIM: AnimState = { offset: 0, scaleX: 1 };

export interface CopyLayout {
  side: Side;
  /** Vecteur unitaire pointant du centre vers l'extérieur (côté observateur) */
  outward: Vec2;
  /** Vecteur unitaire « droite » de l'observateur placé de ce côté, regardant vers le centre */
  viewerRight: Vec2;
  /** Image (u,v) → écran (pixels) */
  transform: Affine;
}

export interface Layout {
  width: number;
  height: number;
  center: Vec2;
  /** Demi-côté utile (pixels) */
  radius: number;
  /** Taille du sujet affiché (pixels, avant animation) */
  boxWidth: number;
  boxHeight: number;
  gapPx: number;
  copies: CopyLayout[];
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export function apply(t: Affine, u: number, v: number): Vec2 {
  return { x: t.a * u + t.c * v + t.e, y: t.b * u + t.d * v + t.f };
}

export function det(t: Affine): number {
  return t.a * t.d - t.b * t.c;
}

/** Rotation de k quarts de tour dans le repère écran (y vers le bas) : (0,1) → (-1,0) → (0,-1) → (1,0) */
export function rot90(p: Vec2, k: number): Vec2 {
  let { x, y } = p;
  for (let i = 0; i < ((k % 4) + 4) % 4; i++) {
    const nx = -y;
    const ny = x;
    x = nx;
    y = ny;
  }
  return { x: x + 0, y: y + 0 };
}

/** Taille (w,h) du sujet qui tient dans un carré de côté `box`, en respectant son ratio largeur/hauteur. */
export function fitBox(aspect: number, box: number): { w: number; h: number } {
  const a = aspect > 0 && Number.isFinite(aspect) ? aspect : 1;
  return a >= 1 ? { w: box, h: box / a } : { w: box * a, h: box };
}

export function computeLayout(
  width: number,
  height: number,
  aspect: number,
  settings: LayoutSettings = DEFAULT_SETTINGS,
  anim: AnimState = NO_ANIM,
): Layout {
  const R = Math.min(width, height) / 2;
  let size = clamp(settings.size, 0.1, 1);
  const gap = clamp(settings.gap, 0, 0.8);
  // Le sujet ne doit jamais dépasser du bord de l'écran
  if (gap + size > 1) size = Math.max(0.05, 1 - gap);
  const { w, h } = fitBox(aspect, size * R);
  const g = gap * R + anim.offset * R;
  const sx = clamp(anim.scaleX, -1, 1);
  const center = { x: width / 2, y: height / 2 };

  // Copie « bas » dans un repère centré (x à droite, y vers l'extérieur = bas de l'écran)
  // Pieds (v = 1) au bord intérieur, tête (v = 0) vers l'extérieur.
  let base: Affine;
  if (!settings.invert) {
    // x = (u - 0.5)·w·sx ; y = g + h·(1 - v)
    base = { a: w * sx, b: 0, c: 0, d: -h, e: -0.5 * w * sx, f: g + h };
  } else {
    // Tête vers le centre : rotation de 180° de la vignette sur place
    base = { a: -w * sx, b: 0, c: 0, d: h, e: 0.5 * w * sx, f: g };
  }
  if (!settings.mirror) {
    // Sans correction : on retourne horizontalement (image vue inversée dans la pyramide)
    base = { ...base, a: -base.a, e: -base.e };
  }

  const copies: CopyLayout[] = SIDES.map((side, k) => {
    const col0 = rot90({ x: base.a, y: base.b }, k);
    const col1 = rot90({ x: base.c, y: base.d }, k);
    const tr = rot90({ x: base.e, y: base.f }, k);
    return {
      side,
      outward: rot90({ x: 0, y: 1 }, k),
      viewerRight: rot90({ x: 1, y: 0 }, k),
      transform: { a: col0.x, b: col0.y, c: col1.x, d: col1.y, e: tr.x + center.x, f: tr.y + center.y },
    };
  });

  return { width, height, center, radius: R, boxWidth: w, boxHeight: h, gapPx: gap * R, copies };
}

/**
 * Animation des photos (optionnelle). t en secondes.
 *  - float : flottement doux le long de l'axe
 *  - swing : légère rotation (oscillation) autour de l'axe vertical
 *  - spin  : rotation complète lente
 */
export type AnimKind = 'none' | 'float' | 'swing' | 'spin';

export function animAt(kind: AnimKind, t: number): AnimState {
  switch (kind) {
    case 'float':
      return { offset: 0.025 * (1 + Math.sin(t * 1.6)), scaleX: 1 };
    case 'swing':
      return { offset: 0, scaleX: Math.cos(0.55 * Math.sin(t * 1.1)) };
    case 'spin':
      return { offset: 0, scaleX: Math.cos(t * 0.9) };
    default:
      return NO_ANIM;
  }
}

/**
 * Simule ce que voit l'observateur placé du côté `copy.side` : renvoie les coordonnées
 * (droite, haut) dans son reflet d'un point de l'image. Sert aux tests.
 */
export function seenByViewer(layout: Layout, copy: CopyLayout, u: number, v: number): { right: number; up: number } {
  const p = apply(copy.transform, u, v);
  const rel = { x: p.x - layout.center.x, y: p.y - layout.center.y };
  return {
    right: rel.x * copy.viewerRight.x + rel.y * copy.viewerRight.y,
    up: rel.x * copy.outward.x + rel.y * copy.outward.y,
  };
}

/** Matrice 3x3 (colonne par colonne, pour WebGL) qui envoie l'image (u,v) en coordonnées clip [-1,1]. */
export function toClipMatrix(t: Affine, width: number, height: number): Float32Array {
  const sx = 2 / width;
  const sy = -2 / height;
  return new Float32Array([
    t.a * sx, t.b * sy, 0,
    t.c * sx, t.d * sy, 0,
    t.e * sx - 1, t.f * sy + 1, 1,
  ]);
}
