import { useEffect, useRef, useState } from 'react';
import { GENRES, STYLES, extractStockSubject, styleById } from '../lib/director';
import {
  MOVE_LABEL,
  SHOT_LABEL,
  type Aspect,
  type GenreId,
  type Mood,
  type Move,
  type Project,
  type Scene,
  type Shot,
  type StyleId,
} from '../lib/types';
import type { ImageSourceInfo, ImageStatus } from '../lib/useSceneImages';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ImageIcon,
  RefreshIcon,
  TrashIcon,
  UploadIcon,
} from './icons';

interface InspectorProps {
  project: Project;
  scene: Scene | null;
  images: Map<string, HTMLImageElement>;
  statuses: Record<string, ImageStatus>;
  sources: Record<string, ImageSourceInfo>;
  onUpdateScene: (id: string, patch: Partial<Scene>) => void;
  onRegenerate: (id: string) => void;
  onUpload: (id: string, file: File) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onMove: (id: string, direction: -1 | 1) => void;
  onUpdateProject: (patch: Partial<Project>) => void;
}

const SHOTS: Shot[] = ['wide', 'medium', 'close', 'macro', 'aerial', 'low'];
const MOVES: Move[] = ['push-in', 'pull-out', 'pan-left', 'pan-right', 'tilt-up', 'static'];
const MOODS: Array<{ id: Mood; label: string }> = [
  { id: 'warm', label: 'Hangat' },
  { id: 'epic', label: 'Epik' },
  { id: 'playful', label: 'Ceria' },
  { id: 'dark', label: 'Gelap' },
  { id: 'calm', label: 'Tenang' },
];

type Section = 'visual' | 'text' | 'motion' | 'project';

const SECTIONS: Array<{ id: Section; label: string }> = [
  { id: 'visual', label: 'Visual' },
  { id: 'text', label: 'Teks' },
  { id: 'motion', label: 'Gerak' },
  { id: 'project', label: 'Proyek' },
];

export default function Inspector({
  project,
  scene,
  images,
  statuses,
  sources,
  onUpdateScene,
  onRegenerate,
  onUpload,
  onDelete,
  onDuplicate,
  onMove,
  onUpdateProject,
}: InspectorProps) {
  const style = styleById(project.styleId);
  const index = scene ? project.scenes.findIndex((item) => item.id === scene.id) : -1;
  const [promptDraft, setPromptDraft] = useState(scene?.prompt ?? '');
  const [section, setSection] = useState<Section>('visual');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPromptDraft(scene?.prompt ?? '');
  }, [scene?.id, scene?.prompt]);

  if (!scene) {
    return (
      <aside className="inspector">
        <header className="inspector-head">
          <span className="mono">Inspector</span>
        </header>
        <div className="inspector-empty">
          <ImageIcon size={22} />
          <p>Pilih adegan di storyboard untuk mengatur visual, teks, dan gerak kamera.</p>
        </div>
      </aside>
    );
  }

  const status = statuses[scene.id] ?? 'idle';
  const source = sources[scene.id];
  const promptDirty = promptDraft.trim() !== scene.prompt.trim();
  const visualQuery = extractStockSubject(promptDraft, project.styleId, project.genre);

  return (
    <aside className="inspector">
      <header className="inspector-head">
        <div className="inspector-heading">
          <span className="mono">
            Scene {String(index + 1).padStart(2, '0')} / {String(project.scenes.length).padStart(2, '0')}
          </span>
          <strong>{scene.title}</strong>
        </div>
        <div className="inspector-head-actions">
          <button
            className="icon-btn"
            onClick={() => onMove(scene.id, -1)}
            disabled={index === 0}
            aria-label="Pindah adegan ke atas"
          >
            <ArrowUpIcon size={14} />
          </button>
          <button
            className="icon-btn"
            onClick={() => onMove(scene.id, 1)}
            disabled={index === project.scenes.length - 1}
            aria-label="Pindah adegan ke bawah"
          >
            <ArrowDownIcon size={14} />
          </button>
          <button
            className="icon-btn danger"
            onClick={() => onDelete(scene.id)}
            disabled={project.scenes.length <= 1}
            aria-label="Hapus adegan"
          >
            <TrashIcon size={14} />
          </button>
        </div>
      </header>

      <nav className="inspector-tabs" aria-label="Bagian inspector">
        {SECTIONS.map((item) => (
          <button
            key={item.id}
            data-active={section === item.id}
            onClick={() => setSection(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="inspector-scroll">
        {section === 'visual' && (
          <div className="inspector-panel">
            <div
              className="inspector-thumb"
              style={{
                aspectRatio: project.aspect.replace(':', ' / '),
                background: `linear-gradient(150deg, ${style.palette[0]}, ${style.grade[0]})`,
              }}
            >
              {images.get(scene.id) && (
                <img className="inspector-thumb-img" src={images.get(scene.id)!.src} alt="" />
              )}
              {status === 'loading' && (
                <div className="inspector-thumb-loading">
                  <span className="spinner" /> menyiapkan visual
                </div>
              )}
              {status === 'error' && (
                <div className="inspector-thumb-loading inspector-thumb-error">
                  visual belum tersedia
                </div>
              )}
            </div>

            <div className="inspector-meta-row">
              <span className="mono">
                {source?.kind === 'stock' && source.creditUrl ? (
                  <a
                    href={source.creditUrl}
                    target="_blank"
                    rel="noreferrer"
                    title={source.license ? `${source.credit} · ${source.license}` : source.credit}
                  >
                    Wikimedia Commons{source.license ? ` · ${source.license}` : ''} ↗
                  </a>
                ) : source?.kind === 'upload' ? (
                  'Visual unggahan'
                ) : (
                  'Arsip terbuka'
                )}
              </span>
              <span className="mono">Seed {scene.seed}</span>
            </div>

            <div className="inspector-actions">
              <button className="btn btn-ghost btn-sm" onClick={() => onRegenerate(scene.id)}>
                <RefreshIcon size={13} /> Ganti visual
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()}>
                <UploadIcon size={13} /> Unggah
              </button>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) onUpload(scene.id, file);
                event.target.value = '';
              }}
            />

            <label className="field">
              <span className="field-label">
                Arahan visual
                {promptDirty && <i className="field-dirty">belum diterapkan</i>}
              </span>
              <textarea
                className="textarea prompt-area"
                rows={5}
                value={promptDraft}
                onChange={(event) => setPromptDraft(event.target.value)}
              />
              <button
                className="btn btn-ghost btn-sm"
                disabled={!promptDirty || !promptDraft.trim()}
                onClick={() =>
                  onUpdateScene(scene.id, {
                    prompt: promptDraft.trim(),
                    visualQuery,
                    stockQuery: visualQuery,
                    uploadUrl: undefined,
                    uploadId: undefined,
                  })
                }
              >
                Terapkan & cari visual
              </button>
            </label>
            <p className="field-note">
              Arahan ini dipakai untuk mencari visual di Wikimedia Commons. Tulis subjek, lokasi,
              dan cahaya — bukan nama gaya.
            </p>
          </div>
        )}

        {section === 'text' && (
          <div className="inspector-panel">
            <label className="field">
              <span className="field-label">Judul adegan</span>
              <input
                className="input"
                value={scene.title}
                onChange={(event) => onUpdateScene(scene.id, { title: event.target.value })}
                maxLength={60}
              />
            </label>
            <label className="field">
              <span className="field-label">
                Caption di layar <output>{scene.caption.length}/140</output>
              </span>
              <textarea
                className="textarea"
                rows={3}
                value={scene.caption}
                onChange={(event) => onUpdateScene(scene.id, { caption: event.target.value })}
                maxLength={140}
              />
            </label>
            <p className="field-note">
              Caption adalah satu kalimat yang muncul di layar. Jaga tetap pendek agar terbaca di
              mobile dan format vertikal.
            </p>
          </div>
        )}

        {section === 'motion' && (
          <div className="inspector-panel">
            <label className="field">
              <span className="field-label">
                Durasi <output>{scene.duration.toFixed(1)} detik</output>
              </span>
              <input
                className="range"
                type="range"
                min={2.5}
                max={8}
                step={0.1}
                value={scene.duration}
                onChange={(event) => onUpdateScene(scene.id, { duration: Number(event.target.value) })}
              />
            </label>
            <div className="field-row">
              <label className="field">
                <span className="field-label">Shot</span>
                <select
                  className="select"
                  value={scene.shot}
                  onChange={(event) => onUpdateScene(scene.id, { shot: event.target.value as Shot })}
                >
                  {SHOTS.map((shot) => (
                    <option key={shot} value={shot}>
                      {SHOT_LABEL[shot]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span className="field-label">Gerak kamera</span>
                <select
                  className="select"
                  value={scene.move}
                  onChange={(event) => onUpdateScene(scene.id, { move: event.target.value as Move })}
                >
                  {MOVES.map((move) => (
                    <option key={move} value={move}>
                      {MOVE_LABEL[move]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <p className="field-note">
              Durasi memengaruhi total film dan skor musik. Gerak kamera halus lebih aman untuk
              visual arsip.
            </p>
            <button className="btn btn-ghost btn-sm btn-block" onClick={() => onDuplicate(scene.id)}>
              Duplikat adegan ini
            </button>
          </div>
        )}

        {section === 'project' && (
          <div className="inspector-panel">
            <div className="project-summary">
              <div>
                <span className="mono">Production</span>
                <strong>{project.name}</strong>
              </div>
              <span className="mono">
                {project.scenes.length} scene · {project.aspect}
              </span>
            </div>
            <label className="field">
              <span className="field-label">Judul proyek</span>
              <input
                className="input"
                value={project.name}
                onChange={(event) => onUpdateProject({ name: event.target.value })}
                maxLength={60}
              />
            </label>
            <label className="field">
              <span className="field-label">Gaya visual</span>
              <select
                className="select"
                value={project.styleId}
                onChange={(event) => onUpdateProject({ styleId: event.target.value as StyleId })}
              >
                {STYLES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} — {item.tagline}
                  </option>
                ))}
              </select>
            </label>
            <div className="field-row">
              <label className="field">
                <span className="field-label">Rasio</span>
                <select
                  className="select"
                  value={project.aspect}
                  onChange={(event) => onUpdateProject({ aspect: event.target.value as Aspect })}
                >
                  <option value="16:9">16:9</option>
                  <option value="9:16">9:16</option>
                  <option value="1:1">1:1</option>
                </select>
              </label>
              <label className="field">
                <span className="field-label">Mood musik</span>
                <select
                  className="select"
                  value={project.mood}
                  onChange={(event) => onUpdateProject({ mood: event.target.value as Mood })}
                >
                  {MOODS.map((mood) => (
                    <option key={mood.id} value={mood.id}>
                      {mood.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="field">
              <span className="field-label">Genre cerita</span>
              <select
                className="select"
                value={project.genre}
                onChange={(event) => onUpdateProject({ genre: event.target.value as GenreId })}
              >
                {GENRES.map((genre) => (
                  <option key={genre.id} value={genre.id}>
                    {genre.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span className="field-label">Brief asli</span>
              <textarea className="textarea project-brief" rows={4} value={project.brief} readOnly />
            </label>
            <p className="settings-hint">
              Mengubah gaya, genre, atau rasio tidak otomatis menulis ulang adegan. Gunakan
              “Rancang ulang” di panel direktur untuk menerapkannya.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
