import { STYLES, styleById } from './director';
import type { Aspect, Mood, Project, StyleId } from './types';

export interface EditResult {
  styleId?: StyleId;
  aspect?: Aspect;
  target?: number;
  mood?: Mood;
  sceneCount?: number;
  name?: string;
  note: string;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const STYLE_ALIASES: Array<[RegExp, StyleId]> = [
  [/anime|manga/, 'anime'],
  [/pixar|3d|cgi/, 'pixar'],
  [/ghibli|miyazaki/, 'miyazaki'],
  [/shinkai|makoto/, 'shinkai'],
  [/wes anderson|simetris|symmetr/, 'wes'],
  [/noir|hitam putih/, 'noir'],
  [/vapor|synthwave|neon/, 'vapor'],
  [/dokumenter|documentary|docu/, 'docu'],
  [/retro|70an|70s|vintage/, 'retro'],
  [/sinematik|cinematic/, 'cinematic'],
];

const MOOD_ALIASES: Array<[RegExp, Mood]> = [
  [/dreamy|lembut|tenang|calm|soft|melankol/, 'calm'],
  [/gelap|dark|mencekam|horor|seram/, 'dark'],
  [/hangat|warm|nostalg/, 'warm'],
  [/epik|epic|megah|besar/, 'epic'],
  [/ceria|happy|fun|cerah|playful/, 'playful'],
];

const COMMAND = /ganti|ubah|jadikan|buat lebih|lebih pendek|lebih panjang|tambah|hapus|kurangi|rasio|aspect|durasi|judul|mood|suasana|vibe|gaya|style|pakai|set |convert/;

export function interpretEdit(raw: string, project: Project): EditResult | null {
  const text = raw.toLowerCase().trim();
  if (!text) return null;
  const words = text.split(/\s+/);
  if (!COMMAND.test(text) && words.length > 6) return null;

  const result: Partial<EditResult> = {};
  const styleIntent = /gaya|style|ganti|ubah|jadi|pakai|look|make it/.test(text) || words.length <= 3;

  if (styleIntent) {
    const hit = STYLE_ALIASES.find(([pattern]) => pattern.test(text));
    const named = STYLES.find(
      (style) => text.includes(style.name.toLowerCase()) || text.includes(style.id),
    );
    const styleId = hit?.[1] ?? named?.id;
    if (styleId && styleId !== project.styleId) result.styleId = styleId;
  }

  if (/9\s*[:x]\s*16|vertikal|portrait|tiktok|reels|story/.test(text)) {
    if (project.aspect !== '9:16') result.aspect = '9:16';
  } else if (/1\s*[:x]\s*1|persegi|square/.test(text)) {
    if (project.aspect !== '1:1') result.aspect = '1:1';
  } else if (/16\s*[:x]\s*9|lanskap|landscape|horizontal/.test(text)) {
    if (project.aspect !== '16:9') result.aspect = '16:9';
  }

  const seconds = text.match(/(\d{1,3})\s*(detik|seconds?|sec|s)\b/);
  if (seconds) {
    const target = clamp(Number(seconds[1]), 10, 120);
    if (target !== project.target) result.target = target;
  } else if (/lebih pendek|lebih singkat|shorter|pendek/.test(text)) {
    result.target = clamp(Math.round(project.target * 0.6), 10, 120);
  } else if (/lebih panjang|longer|panjang/.test(text)) {
    result.target = clamp(Math.round(project.target * 1.5), 10, 120);
  }

  const count = text.match(/(\d{1,2})\s*(adegan|scene|shot|babak)/);
  if (count) {
    const sceneCount = clamp(Number(count[1]), 3, 10);
    if (sceneCount !== project.scenes.length) result.sceneCount = sceneCount;
  } else if (/tambah adegan|add scene|tambah shot/.test(text)) {
    result.sceneCount = clamp(project.scenes.length + 1, 3, 10);
  } else if (/hapus adegan|kurangi adegan|remove scene/.test(text)) {
    result.sceneCount = clamp(project.scenes.length - 1, 3, 10);
  }

  if (/mood|suasana|vibe|tone|dreamy|lembut|gelap|hangat|epik|ceria|tenang|melankol/.test(text)) {
    const hit = MOOD_ALIASES.find(([pattern]) => pattern.test(text));
    if (hit && hit[1] !== project.mood) result.mood = hit[1];
  }

  const name = raw.match(/judul(?:nya)?\s*(?:jadi|ke|:)?\s*["“']?([^"”'\n]{3,60})/i);
  if (name) result.name = name[1].trim();

  const changed =
    result.styleId !== undefined ||
    result.aspect !== undefined ||
    result.target !== undefined ||
    result.mood !== undefined ||
    result.sceneCount !== undefined ||
    result.name !== undefined;
  if (!changed) return null;

  const parts: string[] = [];
  if (result.styleId) parts.push(`gaya ${styleById(result.styleId).name}`);
  if (result.aspect) parts.push(`rasio ${result.aspect}`);
  if (result.target) parts.push(`durasi ${result.target} detik`);
  if (result.sceneCount) parts.push(`${result.sceneCount} adegan`);
  if (result.mood) parts.push(`mood ${result.mood}`);
  if (result.name) parts.push(`judul "${result.name}"`);

  return {
    ...result,
    note: `Siap — ${parts.join(', ')}. Preview dan storyboard sudah diperbarui.`,
  };
}
