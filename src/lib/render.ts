import { styleById } from './director';
import type { Project, Scene } from './types';

const FONT_SERIF = '"Instrument Serif", Georgia, serif';
const FONT_SANS = '"Schibsted Grotesk", "Helvetica Neue", sans-serif';
const FONT_MONO = '"IBM Plex Mono", "SFMono-Regular", monospace';
const FADE = 0.5;

const clamp = (value: number, min = 0, max = 1): number =>
  Math.min(max, Math.max(min, value));

const pad2 = (value: number): string => String(value).padStart(2, '0');

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let grainCanvas: HTMLCanvasElement | null = null;
const grainPatterns = new WeakMap<CanvasRenderingContext2D, CanvasPattern>();

function getGrainPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  const cached = grainPatterns.get(ctx);
  if (cached) return cached;
  if (!grainCanvas) {
    grainCanvas = document.createElement('canvas');
    grainCanvas.width = 160;
    grainCanvas.height = 160;
    const gctx = grainCanvas.getContext('2d');
    if (!gctx) return null;
    const data = gctx.createImageData(160, 160);
    for (let i = 0; i < data.data.length; i += 4) {
      const value = Math.floor(Math.random() * 255);
      data.data[i] = value;
      data.data[i + 1] = value;
      data.data[i + 2] = value;
      data.data[i + 3] = Math.random() > 0.55 ? 255 : 0;
    }
    gctx.putImageData(data, 0, 0);
  }
  const pattern = ctx.createPattern(grainCanvas, 'repeat');
  if (pattern) grainPatterns.set(ctx, pattern);
  return pattern;
}

export interface SceneState {
  scene: Scene;
  index: number;
  local: number;
  progress: number;
}

export function sceneAt(project: Project, time: number): SceneState | null {
  if (project.scenes.length === 0) return null;
  let cursor = 0;
  for (let index = 0; index < project.scenes.length; index += 1) {
    const scene = project.scenes[index];
    if (time < cursor + scene.duration || index === project.scenes.length - 1) {
      const local = clamp(time - cursor, 0, scene.duration);
      return { scene, index, local, progress: local / scene.duration };
    }
    cursor += scene.duration;
  }
  return null;
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  width: number,
  height: number,
  scale: number,
  offsetX: number,
  offsetY: number,
  trimWatermark = false,
): void {
  const source = image as unknown as {
    naturalWidth?: number;
    naturalHeight?: number;
    videoWidth?: number;
    videoHeight?: number;
  };
  const iw = source.naturalWidth || source.videoWidth || width;
  const ih = source.naturalHeight || source.videoHeight || height;
  const sw = trimWatermark ? iw * 0.88 : iw;
  const sh = trimWatermark ? ih * 0.92 : ih;
  const ratio = Math.max(width / sw, height / sh) * scale;
  const dw = sw * ratio;
  const dh = sh * ratio;
  ctx.drawImage(
    image,
    0,
    0,
    sw,
    sh,
    (width - dw) / 2 + offsetX * width,
    (height - dh) / 2 + offsetY * height,
    dw,
    dh,
  );
}

function kenBurns(move: Scene['move'], progress: number): { scale: number; x: number; y: number } {
  const p = clamp(progress);
  switch (move) {
    case 'push-in':
      return { scale: 1.04 + 0.11 * p, x: 0, y: 0 };
    case 'pull-out':
      return { scale: 1.15 - 0.11 * p, x: 0, y: 0 };
    case 'pan-left':
      return { scale: 1.13, x: 0.035 - 0.07 * p, y: 0 };
    case 'pan-right':
      return { scale: 1.13, x: -0.035 + 0.07 * p, y: 0 };
    case 'tilt-up':
      return { scale: 1.14, x: 0, y: 0.035 - 0.07 * p };
    default:
      return { scale: 1.03, x: 0, y: 0 };
  }
}

function drawProcedural(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  scene: Scene,
  project: Project,
): void {
  const style = styleById(project.styleId);
  const rng = mulberry32(scene.seed);
  const base = ctx.createLinearGradient(0, 0, width, height);
  base.addColorStop(0, style.palette[0]);
  base.addColorStop(0.62, hexToRgba(style.palette[0], 0.94));
  base.addColorStop(1, hexToRgba(style.grade[0], 1));
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, width, height);

  const blobs = 5;
  for (let i = 0; i < blobs; i += 1) {
    const cx = rng() * width;
    const cy = rng() * height;
    const radius = (0.18 + rng() * 0.34) * Math.max(width, height);
    const color = style.palette[1 + (i % 2)];
    const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
    gradient.addColorStop(0, hexToRgba(color, 0.32));
    gradient.addColorStop(0.55, hexToRgba(color, 0.1));
    gradient.addColorStop(1, hexToRgba(color, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  }

  ctx.save();
  ctx.translate(width * 0.5, height * 0.5);
  ctx.rotate(-0.38);
  const streak = ctx.createLinearGradient(-width, 0, width, 0);
  streak.addColorStop(0, 'rgba(255,255,255,0)');
  streak.addColorStop(0.5, 'rgba(255,255,255,0.07)');
  streak.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = streak;
  ctx.fillRect(-width, -height * 0.06, width * 2, height * 0.12);
  ctx.restore();

  ctx.save();
  ctx.font = `italic 400 ${Math.round(width * 0.42)}px ${FONT_SERIF}`;
  ctx.fillStyle = 'rgba(255,255,255,0.055)';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(pad2(project.scenes.indexOf(scene) + 1), width * 0.94, height * 0.78);
  ctx.restore();
}

function drawGrade(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  project: Project,
): void {
  const style = styleById(project.styleId);
  const top = ctx.createLinearGradient(0, 0, 0, height);
  top.addColorStop(0, hexToRgba(style.grade[0], 0.32));
  top.addColorStop(0.5, 'rgba(0,0,0,0)');
  top.addColorStop(1, hexToRgba(style.grade[1], 0.2));
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, width, height);

  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.28,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.78,
  );
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.52)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
}

function drawGrain(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  project: Project,
  time: number,
): void {
  const style = styleById(project.styleId);
  const pattern = getGrainPattern(ctx);
  if (!pattern) return;
  ctx.save();
  ctx.globalAlpha = style.grain;
  ctx.translate(-((time * 53) % 160), -((time * 31) % 160));
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, width + 160, height + 160);
  ctx.restore();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

function drawCaption(
  ctx: CanvasRenderingContext2D,
  project: Project,
  scene: Scene,
  index: number,
  local: number,
  width: number,
  height: number,
  letterbox: boolean,
): void {
  const style = styleById(project.styleId);
  const portrait = height > width;
  const safeX = width * (portrait ? 0.09 : 0.075);
  const bar = letterbox ? height * 0.072 : 0;
  const appear = clamp((local + 0.5) / 0.7);
  const disappear = clamp((scene.duration - local) / 0.4);
  const alpha = appear * disappear;
  if (alpha <= 0.001) return;

  const ease = 1 - Math.pow(1 - appear, 3);
  const rise = (1 - ease) * height * 0.026;

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  const labelSize = Math.max(9, width * 0.0115);
  ctx.font = `500 ${labelSize}px ${FONT_MONO}`;
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${labelSize * 0.18}px`;
  }
  ctx.fillStyle = hexToRgba(style.accent, 0.9 * alpha);
  ctx.fillText(
    `${pad2(index + 1)} / ${pad2(project.scenes.length)}  ·  ${scene.title.toUpperCase()}`,
    safeX,
    bar + height * 0.062,
  );

  const captionSize = Math.round(width * (portrait ? 0.052 : 0.05));
  const lineHeight = captionSize * 1.08;
  const maxWidth = width * (portrait ? 0.82 : 0.74);
  ctx.font =
    style.captionFont === 'serif'
      ? `italic 400 ${captionSize}px ${FONT_SERIF}`
      : `500 ${captionSize}px ${FONT_SANS}`;
  const lines = wrapText(ctx, scene.caption, maxWidth);
  const blockHeight = lines.length * lineHeight;
  const baseY = height - bar - height * 0.095 - blockHeight + lineHeight * 0.82 + rise;

  const ruleWidth = Math.max(22, width * 0.032);
  ctx.fillStyle = hexToRgba(style.accent, 0.85 * alpha);
  ctx.fillRect(safeX, baseY - lineHeight - captionSize * 0.55, ruleWidth, Math.max(1.5, width * 0.0016));

  ctx.fillStyle = `rgba(248, 243, 232, ${alpha})`;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = width * 0.018;
  ctx.shadowOffsetY = width * 0.002;
  lines.forEach((line, lineIndex) => {
    ctx.fillText(line, safeX, baseY + lineIndex * lineHeight);
  });
  ctx.restore();
}

function drawLetterbox(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): void {
  const bar = height * 0.072;
  ctx.fillStyle = '#050506';
  ctx.fillRect(0, 0, width, bar);
  ctx.fillRect(0, height - bar, width, bar);
}

export interface DrawOptions {
  watermark?: boolean;
  time?: number;
  aiScenes?: Set<string>;
}

export function drawScene(
  ctx: CanvasRenderingContext2D,
  project: Project,
  scene: Scene,
  index: number,
  local: number,
  images: Map<string, CanvasImageSource>,
  options: DrawOptions = {},
): void {
  const { width, height } = ctx.canvas;
  const style = styleById(project.styleId);
  const progress = clamp(local / scene.duration);

  ctx.fillStyle = '#070708';
  ctx.fillRect(0, 0, width, height);

  const image = images.get(scene.id);
  if (image) {
    const kb = kenBurns(scene.move, progress);
    drawCover(ctx, image, width, height, kb.scale, kb.x, kb.y, options.aiScenes?.has(scene.id));
  } else {
    drawProcedural(ctx, width, height, scene, project);
  }

  drawGrade(ctx, width, height, project);
  drawGrain(ctx, width, height, project, (options.time ?? 0) + local);
  const scrim = ctx.createLinearGradient(0, height * 0.52, 0, height);
  scrim.addColorStop(0, 'rgba(0, 0, 0, 0)');
  scrim.addColorStop(1, 'rgba(0, 0, 0, 0.52)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, height * 0.52, width, height * 0.48);
  if (style.letterbox) drawLetterbox(ctx, width, height);
  drawCaption(ctx, project, scene, index, local, width, height, style.letterbox);

  if (options.watermark) {
    ctx.save();
    const size = Math.max(9, width * 0.0105);
    ctx.font = `500 ${size}px ${FONT_MONO}`;
    if ('letterSpacing' in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${size * 0.35}px`;
    }
    ctx.fillStyle = 'rgba(248, 243, 232, 0.5)';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('LUMORA', width - width * 0.055, height - (style.letterbox ? height * 0.09 : height * 0.05));
    ctx.restore();
  }
}

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  project: Project,
  images: Map<string, CanvasImageSource>,
  time: number,
  options: DrawOptions = {},
): void {
  const state = sceneAt(project, time);
  if (!state) return;
  const { width, height } = ctx.canvas;

  if (state.index > 0 && state.local < FADE) {
    const previous = project.scenes[state.index - 1];
    drawScene(ctx, project, previous, state.index - 1, previous.duration - 0.01, images, {
      ...options,
      watermark: false,
      time,
    });
    ctx.save();
    ctx.globalAlpha = clamp(state.local / FADE);
    drawScene(ctx, project, state.scene, state.index, state.local, images, options);
    ctx.restore();
  } else {
    ctx.save();
    ctx.globalAlpha = state.index === 0 ? 1 : clamp(state.local / FADE);
    drawScene(ctx, project, state.scene, state.index, state.local, images, options);
    ctx.restore();
  }

  if (time >= project.scenes.reduce((sum, scene) => sum + scene.duration, 0) - 0.02) {
    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.fillRect(0, 0, width, height);
  }
}
