/**
 * Moteur de rendu WebGL de l'hologramme.
 *  1. « préparation » : image/vidéo source + masque de détourage + clé de couleur
 *     + luminosité/contraste → texture du sujet (avec marge pour la lueur)
 *  2. flou (lueur) en basse résolution
 *  3. composition : 4 copies du sujet sur fond noir pur, découpées en croix
 */
import { computeLayout, toClipMatrix, type AnimState, type LayoutSettings } from './layout';

export type KeyMode = 'none' | 'luma' | 'chroma';

export interface RenderParams extends LayoutSettings {
  brightness: number; // -0.5 … 0.5
  contrast: number; // 0.5 … 2
  glow: number; // 0 … 1.5
  clip: boolean; // découpe en croix (évite les reflets parasites)
  keyMode: KeyMode;
  keyColor: [number, number, number];
  keyThreshold: number; // 0 … 1
  keySoftness: number; // 0 … 0.5
}

export const DEFAULT_RENDER: RenderParams = {
  size: 0.78, gap: 0.18, mirror: true, invert: false,
  brightness: 0, contrast: 1, glow: 0.35, clip: true,
  keyMode: 'none', keyColor: [0, 0, 0], keyThreshold: 0.12, keySoftness: 0.08,
};

/** Source dessinable dans une texture */
export type TexSource = HTMLImageElement | HTMLVideoElement | HTMLCanvasElement | ImageBitmap;

export interface MaskData { width: number; height: number; data: Uint8Array }

const PAD = 0.14; // marge autour du sujet (fraction) pour laisser déborder la lueur

const VS_QUAD = `
attribute vec2 aPos;
varying vec2 vUv;
uniform mat3 uM;
uniform float uPad;
void main(){
  // aPos ∈ [0,1]² dans l'espace « boîte avec marge » ; uM attend l'espace « sujet »
  vUv = aPos;
  vec2 uv = mix(vec2(-uPad), vec2(1.0 + uPad), aPos);
  vec3 p = uM * vec3(uv, 1.0);
  gl_Position = vec4(p.xy, 0.0, 1.0);
}`;

const VS_FULL = `
attribute vec2 aPos;
varying vec2 vUv;
void main(){ vUv = aPos; gl_Position = vec4(aPos * 2.0 - 1.0, 0.0, 1.0); }`;

const FS_PREP = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uSrc;
uniform sampler2D uMask;
uniform float uHasMask;
uniform float uPad;
uniform int uKey;
uniform vec3 uKeyColor;
uniform float uTh;
uniform float uSoft;
uniform float uBright;
uniform float uContrast;
void main(){
  vec2 uv = (vUv * (1.0 + 2.0 * uPad)) - uPad;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) { gl_FragColor = vec4(0.0); return; }
  vec4 c = texture2D(uSrc, uv);
  float a = c.a;
  if (uHasMask > 0.5) a *= texture2D(uMask, uv).a;
  if (uKey == 1) {
    // clé de luminance : les zones proches de la couleur du fond deviennent transparentes
    float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
    float lk = dot(uKeyColor, vec3(0.299, 0.587, 0.114));
    a *= smoothstep(uTh, uTh + uSoft + 1e-3, abs(l - lk));
  } else if (uKey == 2) {
    // clé de chrominance (YCbCr)
    vec2 cc = vec2(dot(c.rgb, vec3(-0.169, -0.331, 0.5)), dot(c.rgb, vec3(0.5, -0.419, -0.081)));
    vec2 kc = vec2(dot(uKeyColor, vec3(-0.169, -0.331, 0.5)), dot(uKeyColor, vec3(0.5, -0.419, -0.081)));
    float d = distance(cc, kc) * 2.0;
    a *= smoothstep(uTh, uTh + uSoft + 1e-3, d);
    // limite le débordement de couleur (spill)
    if (a < 1.0) c.rgb = mix(vec3(dot(c.rgb, vec3(0.333))), c.rgb, a);
  }
  vec3 rgb = (c.rgb - 0.5) * uContrast + 0.5 + uBright;
  rgb = clamp(rgb, 0.0, 1.0);
  gl_FragColor = vec4(rgb * a, a);
}`;

const FS_BLUR = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uDir;
void main(){
  vec4 s = texture2D(uTex, vUv) * 0.2270270270;
  s += texture2D(uTex, vUv + uDir * 1.3846153846) * 0.3162162162;
  s += texture2D(uTex, vUv - uDir * 1.3846153846) * 0.3162162162;
  s += texture2D(uTex, vUv + uDir * 3.2307692308) * 0.0702702703;
  s += texture2D(uTex, vUv - uDir * 3.2307692308) * 0.0702702703;
  gl_FragColor = s;
}`;

const FS_COMP = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uSubj;
uniform sampler2D uBlur;
uniform float uGlow;
uniform vec2 uCenter;
uniform vec2 uOut;
uniform float uClip;
void main(){
  vec4 s = texture2D(uSubj, vUv);
  vec4 b = texture2D(uBlur, vUv);
  // lueur : halo flou légèrement saturé autour du sujet
  vec3 halo = b.rgb * uGlow * 1.6;
  vec3 col = s.rgb + halo * (1.0 - s.a * 0.6);
  float a = max(s.a, clamp(max(halo.r, max(halo.g, halo.b)), 0.0, 1.0));
  if (uClip > 0.5) {
    vec2 rel = gl_FragCoord.xy - uCenter;
    float along = dot(rel, uOut);
    float across = abs(dot(rel, vec2(-uOut.y, uOut.x)));
    float m = clamp((along - across) * 0.5 + 0.5, 0.0, 1.0);
    col *= m; a *= m;
  }
  gl_FragColor = vec4(col, a);
}`;

interface Prog { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }
interface Target { fb: WebGLFramebuffer; tex: WebGLTexture; w: number; h: number }

export class Renderer {
  readonly canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext;
  private quad: WebGLBuffer;
  private prep: Prog;
  private blur: Prog;
  private comp: Prog;
  private srcTex: WebGLTexture;
  private maskTex: WebGLTexture;
  private subj: Target | null = null;
  private blurA: Target | null = null;
  private blurB: Target | null = null;
  private srcW = 1;
  private srcH = 1;
  private hasMask = false;
  private lost = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl', { alpha: false, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false })
      ?? canvas.getContext('experimental-webgl') as WebGLRenderingContext | null;
    if (!gl) throw new Error('WebGL indisponible');
    this.gl = gl;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    this.quad = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    this.prep = this.program(VS_FULL, FS_PREP, ['uSrc', 'uMask', 'uHasMask', 'uPad', 'uKey', 'uKeyColor', 'uTh', 'uSoft', 'uBright', 'uContrast']);
    this.blur = this.program(VS_FULL, FS_BLUR, ['uTex', 'uDir']);
    this.comp = this.program(VS_QUAD, FS_COMP, ['uM', 'uPad', 'uSubj', 'uBlur', 'uGlow', 'uCenter', 'uOut', 'uClip']);
    this.srcTex = this.texture();
    this.maskTex = this.texture();
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  }

  get isLost(): boolean { return this.lost; }

  private program(vs: string, fs: string, uniforms: string[]): Prog {
    const gl = this.gl;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      return s;
    };
    const p = gl.createProgram()!;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.bindAttribLocation(p, 0, 'aPos');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
    const u: Prog['u'] = {};
    for (const n of uniforms) u[n] = gl.getUniformLocation(p, n);
    return { p, u };
  }

  private texture(): WebGLTexture {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
    return t;
  }

  private target(w: number, h: number, old: Target | null): Target {
    const gl = this.gl;
    if (old && old.w === w && old.h === h) return old;
    if (old) { gl.deleteFramebuffer(old.fb); gl.deleteTexture(old.tex); }
    const tex = this.texture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fb, tex, w, h };
  }

  /** Envoie l'image courante (photo ou image de la vidéo) au GPU. */
  setSource(src: TexSource, width: number, height: number): void {
    const gl = this.gl;
    this.srcW = Math.max(1, width);
    this.srcH = Math.max(1, height);
    gl.bindTexture(gl.TEXTURE_2D, this.srcTex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    } catch {
      /* image vidéo pas encore disponible */
    }
  }

  /** Masque de détourage : canvas (canal alpha) ou tableau d'octets, ou null pour aucun. */
  setMask(mask: HTMLCanvasElement | MaskData | null): void {
    const gl = this.gl;
    this.hasMask = !!mask;
    if (!mask) return;
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    if (mask instanceof HTMLCanvasElement) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mask);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.ALPHA, mask.width, mask.height, 0, gl.ALPHA, gl.UNSIGNED_BYTE, mask.data);
    }
  }

  private bindQuad(): void {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }

  resize(cssW: number, cssH: number, dpr: number): void {
    const w = Math.max(1, Math.round(cssW * dpr));
    const h = Math.max(1, Math.round(cssH * dpr));
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
  }

  render(p: RenderParams, anim: AnimState): void {
    if (this.lost) return;
    const gl = this.gl;
    const W = this.canvas.width;
    const H = this.canvas.height;
    this.bindQuad();
    gl.disable(gl.BLEND);

    // 1. préparation du sujet (résolution adaptée à la taille affichée)
    const layout = computeLayout(W, H, this.srcW / this.srcH, p, anim);
    const scale = Math.min(1, Math.max(layout.boxWidth / this.srcW, layout.boxHeight / this.srcH) * 1.25);
    const cw = Math.max(16, Math.round(this.srcW * Math.max(scale, 0.05) * (1 + 2 * PAD)));
    const ch = Math.max(16, Math.round(this.srcH * Math.max(scale, 0.05) * (1 + 2 * PAD)));
    const maxTex = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number);
    const k = Math.min(1, maxTex / Math.max(cw, ch));
    this.subj = this.target(Math.round(cw * k), Math.round(ch * k), this.subj);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.subj.fb);
    gl.viewport(0, 0, this.subj.w, this.subj.h);
    gl.useProgram(this.prep.p);
    const u = this.prep.u;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.srcTex);
    gl.uniform1i(u.uSrc, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    gl.uniform1i(u.uMask, 1);
    gl.uniform1f(u.uHasMask, this.hasMask ? 1 : 0);
    gl.uniform1f(u.uPad, PAD);
    gl.uniform1i(u.uKey, p.keyMode === 'luma' ? 1 : p.keyMode === 'chroma' ? 2 : 0);
    gl.uniform3fv(u.uKeyColor, p.keyColor);
    gl.uniform1f(u.uTh, p.keyThreshold);
    gl.uniform1f(u.uSoft, p.keySoftness);
    gl.uniform1f(u.uBright, p.brightness);
    gl.uniform1f(u.uContrast, p.contrast);
    // la texture source a v = 0 en haut : on retourne Y dans le shader plein écran
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // 2. lueur (flou en 1/4 de résolution)
    const bw = Math.max(8, Math.round(this.subj.w / 4));
    const bh = Math.max(8, Math.round(this.subj.h / 4));
    this.blurA = this.target(bw, bh, this.blurA);
    this.blurB = this.target(bw, bh, this.blurB);
    if (p.glow > 0.001) {
      gl.useProgram(this.blur.p);
      gl.uniform1i(this.blur.u.uTex, 0);
      gl.activeTexture(gl.TEXTURE0);
      const passes: [Target, Target, number, number][] = [
        [this.subj, this.blurA, 1, 0], [this.blurA, this.blurB, 0, 1],
        [this.blurB, this.blurA, 1.8, 0], [this.blurA, this.blurB, 0, 1.8],
      ];
      for (const [from, to, dx, dy] of passes) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, to.fb);
        gl.viewport(0, 0, to.w, to.h);
        gl.bindTexture(gl.TEXTURE_2D, from.tex);
        gl.uniform2f(this.blur.u.uDir, dx / to.w, dy / to.h);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }

    // 3. composition sur fond noir pur
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(this.comp.p);
    const cu = this.comp.u;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.subj.tex);
    gl.uniform1i(cu.uSubj, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.blurB.tex);
    gl.uniform1i(cu.uBlur, 1);
    gl.uniform1f(cu.uGlow, p.glow);
    gl.uniform1f(cu.uPad, PAD);
    gl.uniform1f(cu.uClip, p.clip ? 1 : 0);
    // gl_FragCoord a l'origine en bas à gauche
    gl.uniform2f(cu.uCenter, W / 2, H / 2);
    for (const c of layout.copies) {
      gl.uniformMatrix3fv(cu.uM, false, toClipMatrix(c.transform, W, H));
      gl.uniform2f(cu.uOut, c.outward.x, -c.outward.y);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.disable(gl.BLEND);
  }

  /** Lit l'image affichée (à appeler juste après render) et la renvoie en PNG. */
  async toPng(): Promise<Blob> {
    const gl = this.gl;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const px = new Uint8Array(W * H * 4);
    gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(W, H);
    for (let y = 0; y < H; y++) {
      img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    }
    ctx.putImageData(img, 0, 0);
    return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('png'))), 'image/png'));
  }
}
