import { styleById } from '../lib/director';
import { totalDuration, type Project } from '../lib/types';
import type { ImageStatus } from '../lib/useSceneImages';
import { ClockIcon, PlusIcon } from './icons';

interface StoryboardProps {
  project: Project;
  images: Map<string, HTMLImageElement>;
  statuses: Record<string, ImageStatus>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onAdd: () => void;
}

export default function Storyboard({
  project,
  images,
  statuses,
  selectedId,
  onSelect,
  onAdd,
}: StoryboardProps) {
  const style = styleById(project.styleId);
  const total = totalDuration(project);

  return (
    <section className="storyboard">
      <header className="board-head">
        <div className="board-title">
          <span className="mono">Papan cerita</span>
          <span className="board-count">
            {project.scenes.length} adegan · {total.toFixed(0)} detik
          </span>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={onAdd}>
          <PlusIcon size={14} /> Tambah adegan
        </button>
      </header>
      <div className="board-track">
        {project.scenes.map((scene, index) => {
          const image = images.get(scene.id);
          const status = statuses[scene.id] ?? 'idle';
          return (
            <button
              key={scene.id}
              className="board-card"
              data-active={scene.id === selectedId}
              onClick={() => onSelect(scene.id)}
            >
              <div
                className="board-thumb"
                style={{
                  background: `linear-gradient(150deg, ${style.palette[0]}, ${style.grade[0]})`,
                }}
              >
                {image ? (
                  <img src={image.src} alt="" />
                ) : (
                  <span className="board-fallback display">{String(index + 1).padStart(2, '0')}</span>
                )}
                <span className="board-index mono">{String(index + 1).padStart(2, '0')}</span>
                {status === 'loading' && (
                  <span className="board-loading">
                    <span className="spinner" />
                  </span>
                )}
              </div>
              <div className="board-info">
                <strong>{scene.title}</strong>
                <span>
                  <ClockIcon size={11} /> {scene.duration.toFixed(1)}s
                </span>
              </div>
              <p className="board-caption">{scene.caption}</p>
            </button>
          );
        })}
        <button className="board-add" onClick={onAdd}>
          <PlusIcon size={18} />
          <span>Adegan baru</span>
        </button>
      </div>
    </section>
  );
}
