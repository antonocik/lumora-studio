import { useCallback, useEffect, useState } from 'react';
import Landing, { type StartOptions } from './components/Landing';
import Studio from './components/Studio';
import { CheckIcon, SparkIcon } from './components/icons';
import { planProject } from './lib/director';
import { deleteProject, hydrateProject, listProjects, saveProject } from './lib/storage';
import type { Project } from './lib/types';
import './styles/landing.css';
import './styles/studio.css';

interface ToastState {
  id: number;
  message: string;
  tone: 'ok' | 'error';
}

export default function App() {
  const [view, setView] = useState<'landing' | 'studio'>('landing');
  const [recent, setRecent] = useState<Project[]>(() => listProjects());
  const [initialProject, setInitialProject] = useState<Project | null>(null);
  const [initialBrief, setInitialBrief] = useState('');
  const [session, setSession] = useState(0);
  const [toast, setToast] = useState<ToastState | null>(null);

  const notify = useCallback((message: string, tone: 'ok' | 'error' = 'ok') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const startStudio = (options?: StartOptions) => {
    const project = options?.brief
      ? planProject({
          brief: options.brief,
          styleId: options.styleId ?? 'cinematic',
          aspect: '16:9',
          target: 30,
          genre: options.genre,
        })
      : null;
    if (project) saveProject(project);
    setInitialProject(project);
    setInitialBrief(options?.brief ?? '');
    setSession((value) => value + 1);
    setView('studio');
    window.scrollTo(0, 0);
  };

  const openProject = async (project: Project) => {
    const hydrated = await hydrateProject(project);
    setInitialProject(hydrated);
    setInitialBrief(hydrated.brief);
    setSession((value) => value + 1);
    setView('studio');
    window.scrollTo(0, 0);
  };

  const removeProject = (id: string) => {
    deleteProject(id);
    setRecent(listProjects());
    notify('Proyek dihapus dari perangkat.');
  };

  const exitStudio = () => {
    setRecent(listProjects());
    setView('landing');
    window.scrollTo(0, 0);
  };

  return (
    <>
      {view === 'landing' ? (
        <Landing
          onStart={startStudio}
          recent={recent}
          onOpenProject={(project) => void openProject(project)}
          onDeleteProject={removeProject}
        />
      ) : (
        <Studio
          key={session}
          initialProject={initialProject}
          initialBrief={initialBrief}
          notify={notify}
          onExit={exitStudio}
        />
      )}

      {toast && (
        <div className="toast" data-tone={toast.tone} role="status">
          {toast.tone === 'error' ? <SparkIcon size={14} /> : <CheckIcon size={14} />}
          {toast.message}
        </div>
      )}
    </>
  );
}
