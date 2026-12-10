import { GENRE_STOCK, STYLE_STOCK } from './director';
import type { Aspect, Project, Scene } from './types';

const DB_NAME = 'lumora-media';
const DB_VERSION = 1;
const UPLOAD_STORE = 'uploads';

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

/* ------------------------------------------------------------------ */
/* Open-license stock imagery (Wikimedia Commons)                      */
/* ------------------------------------------------------------------ */

interface StockCandidate {
  url: string;
  title: string;
  pageUrl: string;
  width: number;
  height: number;
  license: string;
  description: string;
  categories: string;
}

export interface StockPick {
  url: string;
  credit: string;
  creditUrl: string;
  license: string;
}

function stripHtml(value: string): string {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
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
    gsrlimit: '20',
    gsrsearch: `filetype:bitmap ${query}`,
    prop: 'imageinfo',
    iiprop: 'url|size|extmetadata',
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
            extmetadata?: Record<string, { value?: string }>;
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
    const license = stripHtml(info.extmetadata?.LicenseShortName?.value ?? '');
    if (!license) return;
    const width = info.thumbwidth ?? info.width ?? 0;
    const height = info.thumbheight ?? info.height ?? 0;
    const ratio = width / Math.max(1, height);
    const description = stripHtml(info.extmetadata?.ImageDescription?.value ?? '');
    const categories = stripHtml(info.extmetadata?.Categories?.value ?? '');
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
      license,
      description,
      categories,
    });
  });
  stockCache.set(key, candidates);
  return candidates;
}

function pickCandidate(
  candidates: StockCandidate[],
  seed: number,
  aspect: Aspect,
  query: string,
): StockCandidate | null {
  if (candidates.length === 0) return null;
  const targetRatio = aspect === '9:16' ? 9 / 16 : aspect === '1:1' ? 1 : 16 / 9;
  const tokens = query
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => token.length > 2);

  const scored = candidates
    .map((candidate) => {
      const title = candidate.title.toLowerCase();
      const body = `${candidate.description} ${candidate.categories}`.toLowerCase();
      const relevance = tokens.reduce(
        (score, token) => score + (title.includes(token) ? 2 : body.includes(token) ? 1 : 0),
        0,
      );
      const ratio = candidate.width / Math.max(1, candidate.height);
      const ratioPenalty = Math.abs(Math.log(ratio / targetRatio));
      const resolution = Math.min(1, candidate.width / 1600);
      return { candidate, score: relevance * 2 + resolution * 1.5 - ratioPenalty * 2 };
    })
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.candidate);

  const oriented = scored.filter((candidate) => {
    if (aspect === '9:16') return candidate.height > candidate.width * 1.02;
    if (aspect === '1:1') {
      return Math.abs(candidate.height - candidate.width) / Math.max(candidate.width, candidate.height) < 0.35;
    }
    return candidate.width >= candidate.height * 1.02;
  });
  const pool = (oriented.length > 0 ? oriented : scored).slice(0, 6);
  return pool[seed % pool.length];
}

export function stockQueriesFor(scene: Scene, project: Project): string[] {
  const primary = scene.visualQuery ?? scene.stockQuery ?? '';
  const queries = [
    primary,
    primary.split(' ').slice(0, 3).join(' '),
    primary.split(' ').slice(0, 2).join(' '),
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
      const pick = pickCandidate(candidates, scene.seed, project.aspect, query);
      if (pick) {
        return {
          url: pick.url,
          credit: `Wikimedia Commons · ${pick.title}`,
          creditUrl: pick.pageUrl,
          license: pick.license,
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
    const pick = pickCandidate(candidates, seed, aspect, query);
    if (!pick) return null;
    return {
      url: pick.url,
      credit: `Wikimedia Commons · ${pick.title}`,
      creditUrl: pick.pageUrl,
      license: pick.license,
    };
  } catch {
    return null;
  }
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
