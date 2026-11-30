import type { AnimKind } from './layout';
import { DEFAULT_RENDER, type RenderParams } from './renderer';
import type { VideoMasks } from './segment';

export type CutMode = 'ai' | 'key' | 'none';

export interface Media {
  kind: 'image' | 'video';
  name: string;
  url: string;
  /** Photo : image réduite (max 1600 px) */
  image?: HTMLCanvasElement;
  /** Vidéo : élément de lecture */
  video?: HTMLVideoElement;
  width: number;
  height: number;
  duration: number;
  start: number;
  end: number;
  demo?: 'photo' | 'video';
}

export interface State {
  media: Media | null;
  cut: CutMode;
  videoAi: 'person' | 'hq';
  photoMask: HTMLCanvasElement | null;
  videoMasks: VideoMasks | null;
  videoMasksKey: string;
  params: RenderParams;
  anim: AnimKind;
  keyHex: string;
}

export const state: State = {
  media: null,
  cut: 'ai',
  videoAi: 'person',
  photoMask: null,
  videoMasks: null,
  videoMasksKey: '',
  params: { ...DEFAULT_RENDER },
  anim: 'none',
  keyHex: '#000000',
};

export function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return [0, 0, 0];
  return [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255];
}

/** Couleur « grise » (noir, blanc, gris) → clé de luminance ; sinon clé de chrominance. */
export function isGray(rgb: [number, number, number]): boolean {
  const max = Math.max(...rgb);
  const min = Math.min(...rgb);
  return max - min < 0.12;
}
