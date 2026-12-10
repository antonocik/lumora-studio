export type Aspect = '16:9' | '9:16' | '1:1';
export type Lang = 'id' | 'en';
export type Mood = 'warm' | 'epic' | 'playful' | 'dark' | 'calm';

export type StyleId =
  | 'cinematic'
  | 'pixar'
  | 'wes'
  | 'miyazaki'
  | 'shinkai'
  | 'noir'
  | 'vapor'
  | 'docu'
  | 'retro';

export type GenreId =
  | 'product'
  | 'music'
  | 'drama'
  | 'travel'
  | 'food'
  | 'explainer'
  | 'fashion'
  | 'tech';

export type Shot = 'wide' | 'medium' | 'close' | 'macro' | 'aerial' | 'low';
export type Move = 'push-in' | 'pull-out' | 'pan-left' | 'pan-right' | 'tilt-up' | 'static';

export interface Scene {
  id: string;
  title: string;
  caption: string;
  prompt: string;
  duration: number;
  shot: Shot;
  move: Move;
  seed: number;
  /** undefined = visual diambil dari arsip Wikimedia Commons */
  uploadUrl?: string;
  uploadId?: string;
  imageUrl?: string;
  imageStatus?: 'idle' | 'loading' | 'ready' | 'error';
  /** English search phrase chosen by the director for the Commons archive. */
  visualQuery?: string;
  stockQuery?: string;
  stockCredit?: string;
  stockCreditUrl?: string;
}

export interface Project {
  id: string;
  name: string;
  brief: string;
  genre: GenreId;
  styleId: StyleId;
  aspect: Aspect;
  mood: Mood;
  lang: Lang;
  target: number;
  seedBase: number;
  scenes: Scene[];
  createdAt: number;
  updatedAt: number;
}

export interface Skill {
  id: string;
  name: string;
  styleId: StyleId;
  mood: Mood;
  aspect: Aspect;
  genre: GenreId;
  note: string;
  createdAt: number;
}

export interface StudioSettings {
  brief: string;
  styleId: StyleId;
  aspect: Aspect;
  target: number;
  genre: GenreId | 'auto';
  mood: Mood;
}

export const ASPECT_DIMS: Record<Aspect, [number, number]> = {
  '16:9': [1280, 720],
  '9:16': [720, 1280],
  '1:1': [960, 960],
};

export const SHOT_LABEL: Record<Shot, string> = {
  wide: 'Wide',
  medium: 'Medium',
  close: 'Close-up',
  macro: 'Macro',
  aerial: 'Aerial',
  low: 'Low angle',
};

export const MOVE_LABEL: Record<Move, string> = {
  'push-in': 'Push in',
  'pull-out': 'Pull out',
  'pan-left': 'Pan kiri',
  'pan-right': 'Pan kanan',
  'tilt-up': 'Tilt up',
  static: 'Statis',
};

export const totalDuration = (project: Pick<Project, 'scenes'>): number =>
  project.scenes.reduce((sum, scene) => sum + scene.duration, 0);

export const formatTime = (seconds: number): string => {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};
