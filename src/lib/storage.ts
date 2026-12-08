import { getUpload } from './images';
import type { Project, Skill } from './types';

const PROJECTS_KEY = 'lumora.projects.v1';
const SKILLS_KEY = 'lumora.skills.v1';
const MAX_PROJECTS = 16;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function listProjects(): Project[] {
  const projects = readJson<Project[]>(PROJECTS_KEY, []);
  return projects
    .filter((project) => project && Array.isArray(project.scenes))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function saveProject(project: Project): boolean {
  try {
    const projects = listProjects().filter((item) => item.id !== project.id);
    const serializable: Project = {
      ...project,
      updatedAt: Date.now(),
      scenes: project.scenes.map((scene) => ({
        ...scene,
        imageUrl: undefined,
        imageStatus: 'idle',
        uploadUrl: undefined,
      })),
    };
    const next = [serializable, ...projects].slice(0, MAX_PROJECTS);
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

export function deleteProject(id: string): void {
  try {
    const next = listProjects().filter((project) => project.id !== id);
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

export async function hydrateProject(project: Project): Promise<Project> {
  const scenes = await Promise.all(
    project.scenes.map(async (scene) => {
      if (scene.uploadId) {
        const dataUrl = await getUpload(scene.uploadId);
        if (dataUrl) return { ...scene, uploadUrl: dataUrl, imageStatus: 'ready' as const };
      }
      return { ...scene, uploadUrl: undefined, imageUrl: undefined, imageStatus: 'idle' as const };
    }),
  );
  return { ...project, scenes };
}

export function listSkills(): Skill[] {
  return readJson<Skill[]>(SKILLS_KEY, []).sort((a, b) => b.createdAt - a.createdAt);
}

export function saveSkill(skill: Skill): void {
  try {
    const next = [skill, ...listSkills().filter((item) => item.id !== skill.id)].slice(0, 24);
    localStorage.setItem(SKILLS_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

export function deleteSkill(id: string): void {
  try {
    localStorage.setItem(SKILLS_KEY, JSON.stringify(listSkills().filter((skill) => skill.id !== id)));
  } catch {
    /* ignore */
  }
}

export const storageAvailable = (): boolean => {
  try {
    const key = '__lumora_test__';
    localStorage.setItem(key, '1');
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
};
