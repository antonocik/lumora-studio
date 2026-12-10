import { useEffect, useRef, useState } from 'react';
import { STYLES, extractStockSubject, genreById, planProject, regenerateScene, styleById } from '../lib/director';
import { interpretEdit, type EditResult } from '../lib/agent';
import { planWithClaude, refineWithClaude } from '../lib/claude';
import { fileToUpload } from '../lib/images';
import { deleteSkill, listSkills, saveProject, saveSkill } from '../lib/storage';
import { useSceneImages } from '../lib/useSceneImages';
import {
  totalDuration,
  type GenreId,
  type Project,
  type Scene,
  type Skill,
  type StudioSettings,
} from '../lib/types';
import AgentPanel from './AgentPanel';
import ExportModal from './ExportModal';
import Inspector from './Inspector';
import Player from './Player';
import Storyboard from './Storyboard';
import {
  ArrowLeftIcon,
  ClapperIcon,
  CloseIcon,
  DownloadIcon,
  LayersIcon,
  MenuIcon,
  PlayIcon,
  PlusIcon,
  SlidersIcon,
  SparkIcon,
  WandIcon,
} from './icons';

interface StudioProps {
  initialProject: Project | null;
  initialBrief: string;
  notify: (message: string, tone?: 'ok' | 'error') => void;
  onExit: () => void;
}

type Tab = 'agent' | 'preview' | 'board' | 'scene';

const makeId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `scene-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const randomSeed = (): number => Math.floor(Math.random() * 900000) + 100000;

const QUICK_STARTS = [
  { label: 'Iklan produk', brief: 'Iklan 30 detik untuk kopi susu lokal, hangat dan sinematik.', style: 'cinematic' as const },
  { label: 'Animasi keluarga', brief: 'Film pendek animasi tentang dua sahabat yang mengejar matahari terakhir musim panas.', style: 'pixar' as const },
  { label: 'Musik video', brief: 'Musik video synthwave tentang kota yang tidak pernah tidur.', style: 'vapor' as const },
];

export default function Studio({ initialProject, initialBrief, notify, onExit }: StudioProps) {
  const [project, setProject] = useState<Project | null>(initialProject);
  const [selectedId, setSelectedId] = useState<string | null>(initialProject?.scenes[0]?.id ?? null);
  const [settings, setSettings] = useState<StudioSettings>(() =>
    initialProject
      ? {
          brief: initialProject.brief,
          styleId: initialProject.styleId,
          aspect: initialProject.aspect,
          target: initialProject.target,
          genre: initialProject.genre,
          mood: initialProject.mood,
        }
      : {
          brief: initialBrief,
          styleId: 'cinematic',
          aspect: '16:9',
          target: 30,
          genre: 'auto',
          mood: 'warm',
        },
  );
  const [exportOpen, setExportOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [tab, setTab] = useState<Tab>(initialProject ? 'preview' : 'agent');
  const [skills, setSkills] = useState<Skill[]>(() => listSkills());
  const [saving, setSaving] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const { images, statuses, sources } = useSceneImages(project);
  const selectedScene = project?.scenes.find((scene) => scene.id === selectedId) ?? project?.scenes[0] ?? null;
  const loadingCount = project
    ? project.scenes.filter((scene) => statuses[scene.id] === 'loading').length
    : 0;
  const readyCount = project
    ? project.scenes.filter((scene) => statuses[scene.id] === 'ready').length
    : 0;
  const visualsReady = project !== null && readyCount === project.scenes.length;

  useEffect(() => {
    if (!project) return;
    setSaving(true);
    const timer = window.setTimeout(() => {
      const ok = saveProject(project);
      setSaving(false);
      if (!ok) notify('Penyimpanan lokal penuh. Hapus proyek lama dari beranda.', 'error');
    }, 700);
    return () => window.clearTimeout(timer);
  }, [project, notify]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const applyEdit = (edit: EditResult): Project | null => {
    if (!project) return null;
    let scenes = project.scenes;

    if (edit.sceneCount !== undefined) {
      const count = edit.sceneCount;
      if (count < scenes.length) {
        const last = scenes.length - 1;
        const indices = Array.from({ length: count }, (_, index) =>
          Math.round((index * last) / Math.max(1, count - 1)),
        );
        scenes = Array.from(new Set(indices)).map((index) => scenes[index]);
      } else {
        const copies: Scene[] = [];
        let index = 0;
        while (scenes.length + copies.length < count) {
          const base = scenes[index % scenes.length];
          copies.push({
            ...base,
            id: makeId(),
            seed: base.seed + 911 + index * 37,
          });
          index += 1;
        }
        scenes = [...scenes, ...copies];
      }
    }

    if (edit.target !== undefined) {
      const total = scenes.reduce((sum, scene) => sum + scene.duration, 0) || 1;
      const scale = edit.target / total;
      let used = 0;
      scenes = scenes.map((scene, index) => {
        const isLast = index === scenes.length - 1;
        const duration = isLast
          ? Math.max(0.8, Math.round((edit.target! - used) * 10) / 10)
          : Math.max(0.8, Math.round(scene.duration * scale * 10) / 10);
        used += duration;
        return { ...scene, duration };
      });
    }

    if (edit.styleId) {
      const oldStyle = styleById(project.styleId);
      const newStyle = styleById(edit.styleId);
      const stockQuery = extractStockSubject(project.brief, newStyle.id, project.genre);
      scenes = scenes.map((scene) => ({
        ...scene,
        prompt: scene.prompt.includes(oldStyle.prompt)
          ? scene.prompt.replace(oldStyle.prompt, newStyle.prompt)
          : `${scene.prompt}, ${newStyle.prompt}`,
        visualQuery: stockQuery,
        stockQuery,
      }));
    }

    const actualTarget = Math.round(scenes.reduce((sum, scene) => sum + scene.duration, 0));
    const next: Project = {
      ...project,
      scenes,
      styleId: edit.styleId ?? project.styleId,
      aspect: edit.aspect ?? project.aspect,
      mood: edit.mood ?? project.mood,
      target: edit.target !== undefined ? actualTarget : edit.sceneCount !== undefined ? actualTarget : project.target,
      name: edit.name ?? project.name,
      updatedAt: Date.now(),
    };
    setProject(next);
    if (!next.scenes.some((scene) => scene.id === selectedId)) {
      setSelectedId(next.scenes[0]?.id ?? null);
    }
    setSettings((previous) => ({
      ...previous,
      styleId: next.styleId,
      aspect: next.aspect,
      mood: next.mood,
      target: next.target,
      brief: '',
    }));
    if (edit.aspect && window.innerWidth <= 1100) setTab('preview');
    return next;
  };

  const CREATIVE = /caption|puitis|cerita|narasi|prompt|deskripsi|visual|gaya|style|mood|suasana|tone|vibe|dramatis|halus|emosi|adegan|scene|lebih/i;

  const handleGenerate = async (): Promise<string | void> => {
    const brief = settings.brief.trim();
    if (!brief) return;

    if (project) {
      const edit = interpretEdit(brief, project);
      if (edit) {
        const next = applyEdit(edit);
        if (!next) return;
        if (CREATIVE.test(brief)) {
          const refined = await refineWithClaude(next, brief);
          if (refined) {
            setProject(refined);
            return `${edit.note} Director memperbarui caption dan arahan visual.`;
          }
        }
        return edit.note;
      }

      const refined = await refineWithClaude(project, brief);
      if (refined) {
        setProject(refined);
        return 'Director memperbarui caption dan arahan visual sesuai instruksimu.';
      }
      return 'Saya belum menemukan perubahan yang jelas. Sebut gaya, rasio, durasi, jumlah adegan, atau minta caption lebih tajam.';
    }

    const planned = planProject({
      brief,
      styleId: settings.styleId,
      aspect: settings.aspect,
      target: settings.target,
      genre: settings.genre === 'auto' ? undefined : settings.genre,
      mood: settings.mood,
    });
    const enhanced = await planWithClaude(planned, brief);
    const next = enhanced ?? planned;
    setProject(next);
    setSelectedId(next.scenes[0]?.id ?? null);
    setSettings((previous) => ({
      ...previous,
      brief: next.brief,
      styleId: next.styleId,
      genre: next.genre,
      mood: next.mood,
    }));
    if (window.innerWidth <= 1100) setTab('preview');
    return enhanced
      ? 'Director menyusun storyboard. Visual dicari dari Wikimedia Commons.'
      : 'Storyboard lokal siap. Visual dicari dari Wikimedia Commons.';
  };

  const updateProject = (patch: Partial<Project>) => {
    setProject((previous) => (previous ? { ...previous, ...patch, updatedAt: Date.now() } : previous));
  };

  const updateScene = (id: string, patch: Partial<Scene>) => {
    setProject((previous) => {
      if (!previous) return previous;
      const scenes = previous.scenes.map((scene) =>
        scene.id === id ? { ...scene, ...patch } : scene,
      );
      return {
        ...previous,
        updatedAt: Date.now(),
        scenes,
        target:
          patch.duration !== undefined
            ? Math.round(scenes.reduce((sum, scene) => sum + scene.duration, 0))
            : previous.target,
      };
    });
  };

  const handleRegenerate = (id: string) => {
    setProject((previous) => {
      if (!previous) return previous;
      return {
        ...previous,
        updatedAt: Date.now(),
        scenes: previous.scenes.map((scene) => (scene.id === id ? regenerateScene(scene) : scene)),
      };
    });
  };

  const handleUpload = async (id: string, file: File) => {
    try {
      const { uploadId, dataUrl } = await fileToUpload(file);
      updateScene(id, { uploadId, uploadUrl: dataUrl, imageStatus: 'ready' });
      notify('Visual unggahan dipakai untuk adegan ini.');
    } catch {
      notify('Gagal membaca gambar. Coba file lain.', 'error');
    }
  };

  const handleAdd = () => {
    if (!project) return;
    const base = selectedScene ?? project.scenes[project.scenes.length - 1];
    const newScene: Scene = {
      ...base,
      id: makeId(),
      title: 'Adegan baru',
      caption: 'Tulis caption untuk adegan ini.',
      duration: 4,
      seed: randomSeed(),
      uploadUrl: undefined,
      uploadId: undefined,
      imageUrl: undefined,
      imageStatus: 'idle',
    };
    const index = base ? project.scenes.findIndex((scene) => scene.id === base.id) : project.scenes.length - 1;
    const scenes = [...project.scenes];
    scenes.splice(index + 1, 0, newScene);
    setProject({
      ...project,
      scenes,
      target: Math.round(scenes.reduce((sum, scene) => sum + scene.duration, 0)),
      updatedAt: Date.now(),
    });
    setSelectedId(newScene.id);
  };

  const handleDuplicate = (id: string) => {
    if (!project) return;
    const index = project.scenes.findIndex((scene) => scene.id === id);
    if (index < 0) return;
    const copy: Scene = {
      ...project.scenes[index],
      id: makeId(),
      seed: randomSeed(),
      uploadUrl: undefined,
      uploadId: undefined,
      imageUrl: undefined,
      imageStatus: 'idle',
    };
    const scenes = [...project.scenes];
    scenes.splice(index + 1, 0, copy);
    setProject({
      ...project,
      scenes,
      target: Math.round(scenes.reduce((sum, scene) => sum + scene.duration, 0)),
      updatedAt: Date.now(),
    });
    setSelectedId(copy.id);
  };

  const handleDelete = (id: string) => {
    if (!project || project.scenes.length <= 1) return;
    const index = project.scenes.findIndex((scene) => scene.id === id);
    const scenes = project.scenes.filter((scene) => scene.id !== id);
    setProject({
      ...project,
      scenes,
      target: Math.round(scenes.reduce((sum, scene) => sum + scene.duration, 0)),
      updatedAt: Date.now(),
    });
    setSelectedId(scenes[Math.min(index, scenes.length - 1)]?.id ?? null);
  };

  const handleMove = (id: string, direction: -1 | 1) => {
    if (!project) return;
    const index = project.scenes.findIndex((scene) => scene.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= project.scenes.length) return;
    const scenes = [...project.scenes];
    [scenes[index], scenes[target]] = [scenes[target], scenes[index]];
    setProject({ ...project, scenes, updatedAt: Date.now() });
  };

  const handleSaveSkill = () => {
    const style = styleById(settings.styleId);
    const genre = settings.genre === 'auto' ? project?.genre ?? 'drama' : settings.genre;
    const skill: Skill = {
      id: makeId(),
      name: `${style.name} · ${genreById(genre).name}`,
      styleId: settings.styleId,
      mood: settings.mood,
      aspect: settings.aspect,
      genre,
      note: settings.brief.slice(0, 90) || style.tagline,
      createdAt: Date.now(),
    };
    saveSkill(skill);
    setSkills(listSkills());
    notify(`Skill “${skill.name}” disimpan.`);
  };

  const handleApplySkill = (skill: Skill) => {
    setSettings((previous) => ({
      ...previous,
      styleId: skill.styleId,
      aspect: skill.aspect,
      mood: skill.mood,
      genre: skill.genre,
    }));
    if (project) {
      updateProject({ styleId: skill.styleId, aspect: skill.aspect, mood: skill.mood, genre: skill.genre });
    }
    notify(`Skill “${skill.name}” diterapkan.`);
  };

  const handleDeleteSkill = (id: string) => {
    deleteSkill(id);
    setSkills(listSkills());
  };

  const handleNewProject = () => {
    setProject(null);
    setSelectedId(null);
    setMenuOpen(false);
    setSettings((previous) => ({ ...previous, brief: '' }));
    setTab('agent');
    window.setTimeout(() => {
      document.querySelector<HTMLTextAreaElement>('.composer-input')?.focus();
    }, 60);
  };

  const style = project ? styleById(project.styleId) : null;

  return (
    <div className="studio" data-tab={tab}>
      <header className="studio-top">
        <div className="studio-top-left">
          <button className="icon-btn" onClick={onExit} aria-label="Kembali ke beranda">
            <ArrowLeftIcon size={16} />
          </button>
          <div className="studio-brand">
            <span className="brand-mark studio-brand-mark">
              <ClapperIcon size={15} />
            </span>
            <span className="studio-brand-name">Lumora</span>
            <span className="studio-brand-tag mono">STUDIO</span>
          </div>
        </div>

        <div className="studio-title">
          <input
            className="studio-name"
            value={project?.name ?? 'Proyek baru'}
            onChange={(event) => updateProject({ name: event.target.value })}
            placeholder="Judul proyek"
            disabled={!project}
            aria-label="Judul proyek"
          />
          <span className="studio-meta mono">
            {project && style ? (
              <>
                {style.name} · {genreById(project.genre).name} · {project.scenes.length} adegan ·{' '}
                {totalDuration(project).toFixed(0)}s · {project.aspect}
              </>
            ) : (
              'Belum ada proyek — mulai dari brief'
            )}
          </span>
        </div>

        <div className="studio-actions">
          <span className="save-state" data-saving={saving}>
            <i /> {saving ? 'Menyimpan…' : 'Tersimpan lokal'}
          </span>
          <button className="btn btn-primary btn-sm" onClick={() => setExportOpen(true)} disabled={!project}>
            <DownloadIcon size={15} /> Ekspor
          </button>
          <div className="studio-menu-wrap" ref={menuRef}>
            <button className="icon-btn" onClick={() => setMenuOpen((open) => !open)} aria-label="Menu proyek">
              {menuOpen ? <CloseIcon size={16} /> : <MenuIcon size={16} />}
            </button>
            {menuOpen && (
              <div className="studio-menu">
                <button onClick={handleNewProject}>
                  <PlusIcon size={14} /> Proyek baru
                </button>
                <button onClick={() => { setMenuOpen(false); setExportOpen(true); }} disabled={!project}>
                  <DownloadIcon size={14} /> Ekspor video
                </button>
                <button onClick={() => { setMenuOpen(false); onExit(); }}>
                  <ArrowLeftIcon size={14} /> Kembali ke beranda
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {project && (
        <div className="studio-rail" aria-label="Alur produksi">
          <div className="rail-step" data-state="done">
            <span className="rail-index mono">01</span>
            <span>Brief</span>
          </div>
          <i className="rail-line" />
          <div className="rail-step" data-state="done">
            <span className="rail-index mono">02</span>
            <span>Storyboard</span>
          </div>
          <i className="rail-line" />
          <div className="rail-step" data-state={visualsReady ? 'done' : 'active'}>
            <span className="rail-index mono">03</span>
            <span>Visual</span>
            <span className="rail-count mono">
              {readyCount}/{project.scenes.length}
            </span>
          </div>
          <i className="rail-line" />
          <div className="rail-step" data-state={visualsReady ? 'active' : 'todo'}>
            <span className="rail-index mono">04</span>
            <span>{visualsReady ? 'Siap ekspor' : 'Ekspor'}</span>
          </div>
          <span className="rail-save mono">
            {saving ? 'Menyimpan…' : 'Autosaved'} · {project.aspect}
          </span>
        </div>
      )}

      <div className="studio-body">
        <AgentPanel
          project={project}
          settings={settings}
          onSettingsChange={(patch) => setSettings((previous) => ({ ...previous, ...patch }))}
          onGenerate={handleGenerate}
          loadingCount={loadingCount}
          readyCount={readyCount}
          skills={skills}
          onSaveSkill={handleSaveSkill}
          onApplySkill={handleApplySkill}
          onDeleteSkill={handleDeleteSkill}
        />

        <div className="center">
          {project ? (
            <>
              <Player
                project={project}
                images={images}
                statuses={statuses}
                selectedId={selectedId}
                onSceneSelect={(id) => setSelectedId(id)}
                loadingCount={loadingCount}
              />
              <Storyboard
                project={project}
                images={images}
                statuses={statuses}
                selectedId={selectedId}
                onSelect={(id) => {
                  setSelectedId(id);
                  if (window.innerWidth <= 1100) setTab('scene');
                }}
                onAdd={handleAdd}
              />
            </>
          ) : (
            <div className="center-empty">
              <span className="eyebrow">Studio</span>
              <h2 className="display">
                Mulai dari <em>brief.</em>
              </h2>
              <p>
                Tulis arahan produksi di panel director. Lumora menyusun struktur cerita,
                memilih visual arsip, menata musik, dan menyiapkan ekspor — semuanya di browser.
              </p>
              <div className="empty-quick">
                {QUICK_STARTS.map((item) => (
                  <button
                    key={item.label}
                    className="chip"
                    onClick={() => {
                      setSettings((previous) => ({ ...previous, brief: item.brief, styleId: item.style }));
                      setTab('agent');
                    }}
                  >
                    <SparkIcon size={12} /> {item.label}
                  </button>
                ))}
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setTab('agent');
                  document.querySelector<HTMLTextAreaElement>('.composer-input')?.focus();
                }}
              >
                <WandIcon size={14} /> Tulis brief sendiri
              </button>
              <div className="empty-hints">
                <span className="mono">Director engine</span>
                <span className="mono">Visual Commons</span>
                <span className="mono">Ekspor WebM</span>              </div>
            </div>
          )}
        </div>

        {project ? (
          <Inspector
            project={project}
            scene={selectedScene}
            images={images}
            statuses={statuses}
            sources={sources}
            onUpdateScene={updateScene}
            onRegenerate={handleRegenerate}
            onUpload={handleUpload}
            onDelete={handleDelete}
            onDuplicate={handleDuplicate}
            onMove={handleMove}
            onUpdateProject={updateProject}
          />
        ) : (
          <aside className="inspector inspector-idle">
            <header className="inspector-head">
              <span className="mono">Adegan</span>
            </header>
            <div className="inspector-empty">
              <LayersIcon size={22} />
              <p>Inspector akan muncul setelah storyboard pertamamu dibuat.</p>
            </div>
          </aside>
        )}
      </div>

      <nav className="mobile-tabs" aria-label="Panel studio">
        <button data-active={tab === 'agent'} onClick={() => setTab('agent')}>
          <SparkIcon size={16} /> Agen
        </button>
        <button data-active={tab === 'preview'} onClick={() => setTab('preview')}>
          <PlayIcon size={16} /> Pratinjau
        </button>
        <button data-active={tab === 'board'} onClick={() => setTab('board')}>
          <LayersIcon size={16} /> Cerita
        </button>
        <button data-active={tab === 'scene'} onClick={() => setTab('scene')}>
          <SlidersIcon size={16} /> Adegan
        </button>
      </nav>

      {exportOpen && project && (
        <ExportModal
          project={project}
          images={images}
          statuses={statuses}
          onClose={() => setExportOpen(false)}
        />
      )}
    </div>
  );
}
