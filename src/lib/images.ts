import { GENRE_STOCK, STYLE_STOCK, withSafety } from './director';
import type { Aspect, Project, Scene } from './types';

const DB_NAME = 'lumora-media';
const DB_VERSION = 1;
const IMAGE_STORE = 'images';
const UPLOAD_STORE = 'uploads';
const AI_INTERVAL = 46_000;
// Empty on static hosting: there is no same-origin proxy, so scenes keep their stock visual.
const AI_PROXY = import.meta.env.VITE_AI_PROXY ?? '/api/ai-image';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IMAGE_STORE)) db.createObjectStore(IMAGE_STORE);
      if (!db.objectStoreNames.contains(UPLOAD_STORE)) db.createObjectStore(UPLOAD_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

async function idbGet<T>(store: string, key: string): Promise<T | undefined> {
  try {
    const db = await openDb();
    return await new Promise<T | undefined>((resolve, reject) => {
      const request = db.transaction(store, 'readonly').objectStore(store).get(key);
      request.onsuccess = () => resolve(request.result as T | undefined);
      request.onerror = () => reject(request.error);
    });
  } catch {
    return undefined;
  }
}

async function idbPut(store: string, key: string, value: unknown): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const request = db.transaction(store, 'readwrite').objectStore(store).put(value, key);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch {
    /* cache is best-effort */
  }
}

export const imageDims = (aspect: Aspect): [number, number] => {
  if (aspect === '9:16') return [540, 960];
  if (aspect === '1:1') return [768, 768];
  return [960, 540];
};

export function imageUrlFor(scene: Scene, project: Project): string {
  const [width, height] = imageDims(project.aspect);
  const params = new URLSearchParams({
    prompt: withSafety(scene.prompt).replace(/\s+/g, ' ').slice(0, 900),
    width: String(width),
    height: String(height),
    seed: String(scene.seed),
  });
  return AI_PROXY ? `${AI_PROXY}?${params.toString()}` : '';
}

/* ------------------------------------------------------------------ */
/* Open-license stock imagery (Wikimedia Commons)                      */
/* ------------------------------------------------------------------ */

interface StockCandidate {
  url: string;
  title: string;
  pageUrl: string;
  width: number;
  height: number;
}

export interface StockPick {
  url: string;
  credit: string;
  creditUrl: string;
}

const stockCache = new Map<string, StockCandidate[]>();

async function fetchWithTimeout(url: string, timeoutMs: number, external?: AbortSignal): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  external?.addEventListener('abort', onAbort, { once: true });
  try {
    return await fetch(url, { signal: controller.signal, mode: 'cors' });
  } finally {
    window.clearTimeout(timer);
    external?.removeEventListener('abort', onAbort);
  }
}

async function searchCommons(query: string, signal?: AbortSignal): Promise<StockCandidate[]> {
  const key = query.toLowerCase().trim();
  if (stockCache.has(key)) return stockCache.get(key) ?? [];
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    generator: 'search',
    gsrnamespace: '6',
    gsrlimit: '14',
    gsrsearch: `filetype:bitmap ${query}`,
    prop: 'imageinfo',
    iiprop: 'url|size',
    iiurlwidth: '960',
  });
  const response = await fetchWithTimeout(
    `https://commons.wikimedia.org/w/api.php?${params.toString()}`,
    25000,
    signal,
  );
  if (!response.ok) throw new Error(`Commons ${response.status}`);
  const data = (await response.json()) as {
    query?: {
      pages?: Record<
        string,
        {
          title?: string;
          imageinfo?: Array<{
            thumburl?: string;
            descriptionurl?: string;
            thumbwidth?: number;
            thumbheight?: number;
            width?: number;
            height?: number;
          }>;
        }
      >;
    };
  };
  const pages = Object.values(data.query?.pages ?? {});
  const candidates: StockCandidate[] = [];
  pages.forEach((page) => {
    const info = page.imageinfo?.[0];
    if (!info?.thumburl || !info.descriptionurl) return;
    const title = page.title?.replace(/^File:/, '') ?? 'Wikimedia Commons';
    const width = info.thumbwidth ?? info.width ?? 0;
    const height = info.thumbheight ?? info.height ?? 0;
    const ratio = width / Math.max(1, height);
    if (width < 600 || ratio > 3.2 || ratio < 0.31) return;
    if (
      /stamp|postage|colnect|banknote|coin|map|diagram|logo|coat of arms|flag|seal|manuscript|document|poster|cover|letter/i.test(
        title,
      )
    ) {
      return;
    }
    candidates.push({
      url: info.thumburl,
      title,
      pageUrl: info.descriptionurl,
      width,
      height,
    });
  });
  stockCache.set(key, candidates);
  return candidates;
}

function pickCandidate(candidates: StockCandidate[], seed: number, aspect: Aspect): StockCandidate | null {
  if (candidates.length === 0) return null;
  const oriented = candidates.filter((candidate) => {
    if (aspect === '9:16') return candidate.height > candidate.width * 1.02;
    if (aspect === '1:1') {
      return Math.abs(candidate.height - candidate.width) / Math.max(candidate.width, candidate.height) < 0.35;
    }
    return candidate.width >= candidate.height * 1.02;
  });
  const pool = (oriented.length > 0 ? oriented : candidates).slice(0, 4);
  return pool[seed % pool.length];
}

export function stockQueriesFor(scene: Scene, project: Project): string[] {
  const queries = [
    scene.stockQuery ?? '',
    (scene.stockQuery ?? '').split(' ').slice(0, 2).join(' '),
    STYLE_STOCK[project.styleId] ?? '',
    GENRE_STOCK[project.genre] ?? '',
  ]
    .map((query) => query.trim())
    .filter((query) => query.length > 1);
  return Array.from(new Set(queries));
}

export async function loadStockImage(
  scene: Scene,
  project: Project,
  signal?: AbortSignal,
): Promise<StockPick | null> {
  for (const query of stockQueriesFor(scene, project)) {
    try {
      const candidates = await searchCommons(query, signal);
      const pick = pickCandidate(candidates, scene.seed, project.aspect);
      if (pick) {
        return {
          url: pick.url,
          credit: `Wikimedia Commons · ${pick.title}`,
          creditUrl: pick.pageUrl,
        };
      }
    } catch (error) {
      if (signal?.aborted) throw error;
    }
  }
  return null;
}

export async function findStockImage(
  query: string,
  seed: number,
  aspect: Aspect = '16:9',
): Promise<StockPick | null> {
  try {
    const candidates = await searchCommons(query);
    const pick = pickCandidate(candidates, seed, aspect);
    if (!pick) return null;
    return {
      url: pick.url,
      credit: `Wikimedia Commons · ${pick.title}`,
      creditUrl: pick.pageUrl,
    };
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ */
/* Free AI imagery (Pollinations / FLUX)                               */
/* ------------------------------------------------------------------ */

class HttpError extends Error {
  status: number;
  retryAfter?: number;

  constructor(status: number, retryAfter?: number) {
    super(`HTTP ${status}`);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

let aiNextAt = 0;
let aiChain: Promise<unknown> = Promise.resolve();

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        window.clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });
}

async function fetchImageBlob(url: string, signal?: AbortSignal): Promise<Blob> {
  const response = await fetchWithTimeout(url, 100000, signal);
  if (!response.ok) {
    const retryAfter = Number(response.headers.get('Retry-After')) || undefined;
    throw new HttpError(response.status, retryAfter);
  }
  const blob = await response.blob();
  if (!blob.type.startsWith('image/')) throw new Error('Respons bukan gambar');
  if (blob.size < 1024) throw new Error('Gambar kosong');
  return blob;
}

/**
 * Free FLUX generation allows roughly one image every 45 seconds per IP, so
 * requests are serialized and spaced out. Stock imagery stays visible while
 * each scene upgrades to an AI visual in the background.
 */
export function loadAiImage(scene: Scene, project: Project, signal?: AbortSignal): Promise<string> {
  const task = async (): Promise<string> => {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    const url = imageUrlFor(scene, project);
    if (!url) throw new Error('AI image tidak tersedia di hosting statis');
    const cached = await idbGet<Blob>(IMAGE_STORE, url);
    if (cached) return URL.createObjectURL(cached);

    const wait = aiNextAt - Date.now();
    if (wait > 0) await sleep(wait, signal);
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');

    try {
      const blob = await fetchImageBlob(url, signal);
      aiNextAt = Date.now() + AI_INTERVAL;
      await idbPut(IMAGE_STORE, url, blob);
      return URL.createObjectURL(blob);
    } catch (error) {
      if (error instanceof HttpError && (error.status === 402 || error.status === 429)) {
        aiNextAt = Date.now() + Math.max(15_000, (error.retryAfter ?? 45) * 1000);
      } else {
        aiNextAt = Date.now() + 20_000;
      }
      throw error;
    }
  };
  const result = aiChain.then(task, task);
  aiChain = result.catch(() => undefined);
  return result;
}

/* ------------------------------------------------------------------ */
/* Uploads                                                             */
/* ------------------------------------------------------------------ */

export async function saveUpload(uploadId: string, dataUrl: string): Promise<void> {
  await idbPut(UPLOAD_STORE, uploadId, dataUrl);
}

export async function getUpload(uploadId: string): Promise<string | undefined> {
  return idbGet<string>(UPLOAD_STORE, uploadId);
}

export async function fileToUpload(file: File): Promise<{ uploadId: string; dataUrl: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  const resized = await resizeDataUrl(dataUrl, 1600);
  const uploadId =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `upload-${Date.now()}`;
  await saveUpload(uploadId, resized);
  return { uploadId, dataUrl: resized };
}

async function resizeDataUrl(dataUrl: string, maxSize: number): Promise<string> {
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Gambar tidak valid'));
      img.src = dataUrl;
    });
    const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
    if (scale >= 1) return dataUrl;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return dataUrl;
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.88);
  } catch {
    return dataUrl;
  }
}
