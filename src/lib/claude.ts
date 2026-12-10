import { genreById, styleById } from './director';
import type { Project } from './types';

export interface AgentHealth {
  configured: boolean;
  model: string;
}

let healthCache: AgentHealth | null | undefined;
let healthAt = 0;

export async function getAgentHealth(force = false): Promise<AgentHealth | null> {
  if (!force && healthCache !== undefined && Date.now() - healthAt < 60_000) {
    return healthCache;
  }
  try {
    const response = await fetch('/api/agent/health', { cache: 'no-store' });
    if (!response.ok) throw new Error('health');
    healthCache = (await response.json()) as AgentHealth;
  } catch {
    healthCache = null;
  }
  healthAt = Date.now();
  return healthCache;
}

async function postAgent(payload: unknown): Promise<Record<string, unknown> | null> {
  const health = await getAgentHealth();
  if (!health?.configured) return null;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 70_000);
  try {
    const response = await fetch('/api/agent', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const result = (await response.json()) as { ok?: boolean; data?: unknown };
    return result.ok && result.data && typeof result.data === 'object'
      ? (result.data as Record<string, unknown>)
      : null;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

function cleanText(value: unknown, fallback: string, max: number): string {
  if (typeof value !== 'string') return fallback;
  const text = value.replace(/\s+/g, ' ').trim();
  return text ? text.slice(0, max) : fallback;
}

function cleanQuery(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const text = value
    .replace(/["“”'’]/g, '')
    .replace(/^(photo|image|picture|stock|footage)\s+(of|from)\s+/i, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text ? text.slice(0, 80) : fallback;
}

export async function planWithClaude(base: Project, brief: string): Promise<Project | null> {
  const data = await postAgent({
    task: 'plan',
    brief,
    styleId: base.styleId,
    styleName: styleById(base.styleId).name,
    genre: base.genre,
    genreName: genreById(base.genre).name,
    aspect: base.aspect,
    target: base.target,
    sceneCount: base.scenes.length,
    lang: base.lang,
  });

  if (!data || !Array.isArray(data.scenes)) return null;
  const items = data.scenes as unknown[];

  const scenes = base.scenes.map((scene, index) => {
    const item = items[index];
    if (!item || typeof item !== 'object') return scene;
    const record = item as Record<string, unknown>;
    const visualQuery = cleanQuery(
      record.visualQuery,
      scene.visualQuery ?? scene.stockQuery ?? '',
    );
    return {
      ...scene,
      title: cleanText(record.title, scene.title, 60),
      caption: cleanText(record.caption, scene.caption, 140),
      prompt: cleanText(record.prompt, scene.prompt, 500),
      visualQuery,
      stockQuery: visualQuery || scene.stockQuery,
    };
  });

  return {
    ...base,
    name: cleanText(data.name, base.name, 60),
    scenes,
    updatedAt: Date.now(),
  };
}

export async function refineWithClaude(project: Project, instruction: string): Promise<Project | null> {
  const data = await postAgent({
    task: 'refine',
    instruction,
    project: {
      name: project.name,
      brief: project.brief,
      styleId: project.styleId,
      styleName: styleById(project.styleId).name,
      genre: project.genre,
      genreName: genreById(project.genre).name,
      aspect: project.aspect,
      scenes: project.scenes.map(({ id, title, caption, prompt, visualQuery, stockQuery }) => ({
        id,
        title,
        caption,
        prompt,
        visualQuery: visualQuery ?? stockQuery ?? '',
      })),
    },
  });

  if (!data || !Array.isArray(data.scenes)) return null;
  const items = data.scenes as unknown[];
  const byId = new Map<string, Record<string, unknown>>();
  items.forEach((item) => {
    if (!item || typeof item !== 'object') return;
    const record = item as Record<string, unknown>;
    if (typeof record.id === 'string') byId.set(record.id, record);
  });

  const scenes = project.scenes.map((scene, index) => {
    const item = byId.get(scene.id) ?? items[index];
    if (!item || typeof item !== 'object') return scene;
    const record = item as Record<string, unknown>;
    const visualQuery = cleanQuery(
      record.visualQuery,
      scene.visualQuery ?? scene.stockQuery ?? '',
    );
    return {
      ...scene,
      caption: cleanText(record.caption, scene.caption, 140),
      prompt: cleanText(record.prompt, scene.prompt, 500),
      visualQuery,
      stockQuery: visualQuery || scene.stockQuery,
    };
  });

  return { ...project, scenes, updatedAt: Date.now() };
}
