import fixWebmDuration from 'fix-webm-duration';
import { ScoreEngine } from './audio';
import { drawFrame } from './render';
import { totalDuration, type Project } from './types';

export interface ExportOptions {
  width: number;
  height: number;
  fps: number;
  watermark: boolean;
  music: boolean;
  aiScenes?: Set<string>;
}

export interface ExportResult {
  blob: Blob;
  extension: string;
  mime: string;
  duration: number;
}

export interface ExportCallbacks {
  onProgress?: (progress: number, elapsed: number) => void;
  signal?: AbortSignal;
}

const MIME_CANDIDATES = [
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
  'video/mp4',
];

function pickMime(): { mime: string; extension: string } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  for (const mime of MIME_CANDIDATES) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return { mime, extension: mime.startsWith('video/mp4') ? 'mp4' : 'webm' };
    }
  }
  return null;
}

export async function exportProject(
  project: Project,
  images: Map<string, CanvasImageSource>,
  options: ExportOptions,
  callbacks: ExportCallbacks = {},
): Promise<ExportResult> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Browser ini belum mendukung perekaman video. Coba Chrome atau Edge terbaru.');
  }
  const format = pickMime();
  if (!format) {
    throw new Error('Tidak ada format video yang didukung browser ini. Coba Chrome atau Edge.');
  }
  if (document.fonts?.ready) {
    await document.fonts.ready.catch(() => undefined);
  }

  const canvas = document.createElement('canvas');
  canvas.width = options.width;
  canvas.height = options.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak tersedia.');

  drawFrame(ctx, project, images, 0, {
    watermark: options.watermark,
    time: 0,
    aiScenes: options.aiScenes,
  });

  const videoStream = canvas.captureStream(options.fps);
  const score = options.music ? new ScoreEngine(project.mood) : null;
  score?.start(true);
  const audioStream = score?.stream ?? null;

  const tracks = [...videoStream.getVideoTracks(), ...(audioStream ? audioStream.getAudioTracks() : [])];
  const stream = new MediaStream(tracks);

  const recorder = new MediaRecorder(stream, {
    mimeType: format.mime,
    videoBitsPerSecond: options.height >= 1080 ? 12_000_000 : 7_000_000,
    audioBitsPerSecond: 160_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };

  const total = totalDuration(project);
  let aborted = false;

  const stopped = new Promise<void>((resolve, reject) => {
    recorder.onstop = () => resolve();
    recorder.onerror = () => reject(new Error('Perekaman gagal di tengah jalan.'));
  });

  const cleanup = () => {
    videoStream.getTracks().forEach((track) => track.stop());
    score?.dispose();
  };

  try {
    recorder.start(400);
    const startedAt = performance.now();
    let lastFrame = 0;

    await new Promise<void>((resolve) => {
      const loop = () => {
        if (callbacks.signal?.aborted) {
          aborted = true;
          resolve();
          return;
        }
        const elapsed = (performance.now() - startedAt) / 1000;
        const clamped = Math.min(elapsed, total - 0.03);
        if (elapsed - lastFrame >= 1 / options.fps - 0.004 || lastFrame === 0) {
          drawFrame(ctx, project, images, clamped, {
            watermark: options.watermark,
            time: elapsed,
            aiScenes: options.aiScenes,
          });
          lastFrame = elapsed;
        }
        callbacks.onProgress?.(Math.min(1, elapsed / total), elapsed);
        if (elapsed >= total + 0.25) {
          resolve();
          return;
        }
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    });

    recorder.stop();
    await stopped;
    if (aborted) throw new DOMException('Render dibatalkan', 'AbortError');
    cleanup();

    let blob = new Blob(chunks, { type: format.mime });
    if (blob.size < 4096) throw new Error('Hasil video kosong. Coba lagi dengan pengaturan lain.');
    if (format.extension === 'webm') {
      try {
        blob = await fixWebmDuration(blob, total * 1000, { logger: false });
      } catch {
        /* duration metadata is nice-to-have */
      }
    }
    return { blob, extension: format.extension, mime: format.mime, duration: total };
  } catch (error) {
    try {
      if (recorder.state !== 'inactive') recorder.stop();
    } catch {
      /* ignore */
    }
    cleanup();
    throw error;
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export const slugify = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 48) || 'lumora-film';
