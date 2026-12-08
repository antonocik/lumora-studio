import { useEffect, useRef, useState } from 'react';
import { ScoreEngine } from '../lib/audio';
import { drawFrame, sceneAt } from '../lib/render';
import { ASPECT_DIMS, formatTime, totalDuration, type Project } from '../lib/types';
import type { ImageStatus } from '../lib/useSceneImages';
import { ExpandIcon, PauseIcon, PlayIcon, VolumeIcon, VolumeOffIcon } from './icons';

interface PlayerProps {
  project: Project;
  images: Map<string, HTMLImageElement>;
  statuses: Record<string, ImageStatus>;
  aiSceneIds: Set<string>;
  selectedId: string | null;
  onSceneSelect: (id: string) => void;
  loadingCount: number;
}

const clamp = (value: number, min = 0, max = 1): number => Math.min(max, Math.max(min, value));

export default function Player({
  project,
  images,
  statuses,
  aiSceneIds,
  selectedId,
  onSceneSelect,
  loadingCount,
}: PlayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef(0);
  const imagesRef = useRef(images);
  const aiSceneIdsRef = useRef(aiSceneIds);
  const projectRef = useRef(project);
  const scoreRef = useRef<ScoreEngine | null>(null);
  const rafRef = useRef(0);
  const scrubbing = useRef(false);
  const soundRef = useRef(true);
  const [playing, setPlaying] = useState(false);
  const [sound, setSound] = useState(true);
  const [time, setTime] = useState(0);

  imagesRef.current = images;
  aiSceneIdsRef.current = aiSceneIds;
  projectRef.current = project;
  soundRef.current = sound;

  const total = totalDuration(project);
  const [width, height] = ASPECT_DIMS[project.aspect];
  const active = sceneAt(project, time);
  const readyCount = project.scenes.filter((scene) => statuses[scene.id] === 'ready').length;

  const draw = (t: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    drawFrame(ctx, projectRef.current, imagesRef.current, t, {
      time: t,
      aiScenes: aiSceneIdsRef.current,
    });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = width;
    canvas.height = height;
    timeRef.current = 0;
    setTime(0);
    setPlaying(false);
    requestAnimationFrame(() => draw(0));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project.id, project.aspect, width, height]);

  useEffect(() => {
    if (!playing) {
      draw(timeRef.current);
      return;
    }
    let base = timeRef.current >= total - 0.05 ? 0 : timeRef.current;
    const startWall = performance.now();
    let lastUi = 0;
    if (soundRef.current) {
      if (!scoreRef.current) scoreRef.current = new ScoreEngine(projectRef.current.mood);
      scoreRef.current.start();
    }
    const loop = () => {
      const elapsed = (performance.now() - startWall) / 1000;
      const current = base + elapsed;
      if (current >= total) {
        timeRef.current = total;
        setTime(total);
        draw(Math.max(0, total - 0.02));
        setPlaying(false);
        return;
      }
      timeRef.current = current;
      draw(current);
      const now = performance.now();
      if (now - lastUi > 90) {
        lastUi = now;
        setTime(current);
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafRef.current);
      scoreRef.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, total]);

  useEffect(() => {
    if (playing && sound) {
      if (!scoreRef.current) scoreRef.current = new ScoreEngine(projectRef.current.mood);
      scoreRef.current.start();
    } else {
      scoreRef.current?.stop();
    }
  }, [sound, playing]);

  useEffect(() => {
    draw(timeRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [images, project.scenes]);

  useEffect(
    () => () => {
      scoreRef.current?.dispose();
      scoreRef.current = null;
      cancelAnimationFrame(rafRef.current);
    },
    [],
  );

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (timeRef.current >= total - 0.05) {
      timeRef.current = 0;
      setTime(0);
      draw(0);
    }
    setPlaying(true);
  };

  const seek = (value: number) => {
    const next = clamp(value, 0, total);
    timeRef.current = next;
    setTime(next);
    setPlaying(false);
    draw(next);
  };

  const seekFromPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    seek(clamp((event.clientX - rect.left) / rect.width) * total);
  };

  const toggleFullscreen = () => {
    const element = wrapRef.current;
    if (!element) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void element.requestFullscreen?.().catch(() => undefined);
    }
  };

  const progress = total > 0 ? clamp(time / total) : 0;

  return (
    <section className="player">
      <div className="player-head">
        <span className="mono player-label">Pratinjau</span>
        <div className="player-head-right">
          <span className="player-status">
            {loadingCount > 0 ? (
              <>
                <span className="spinner" /> membuat visual
              </>
            ) : (
              <>
                <i className="status-dot" /> {readyCount}/{project.scenes.length} visual siap
              </>
            )}
          </span>
          <button className="icon-btn" onClick={toggleFullscreen} aria-label="Layar penuh">
            <ExpandIcon size={16} />
          </button>
        </div>
      </div>

      <div className="player-stage">
        <div
          className="player-canvas-wrap"
          ref={wrapRef}
          style={{ aspectRatio: `${width} / ${height}`, maxWidth: `calc(54vh * ${width} / ${height})` }}
        >
          <canvas ref={canvasRef} width={width} height={height} />
          <div className="player-frame-tag mono">
            {active ? `SC ${String(active.index + 1).padStart(2, '0')} · ${active.scene.title}` : 'Pratinjau'}
          </div>
          {!playing && (
            <button className="player-big-play" onClick={togglePlay} aria-label="Putar pratinjau">
              <PlayIcon size={26} />
            </button>
          )}
          {loadingCount > 0 && (
            <div className="player-loading">
              <span className="spinner" /> Membuat {loadingCount} visual…
            </div>
          )}
        </div>
      </div>

      <div className="player-controls">
        <button className="player-play" onClick={togglePlay} aria-label={playing ? 'Jeda' : 'Putar'}>
          {playing ? <PauseIcon size={17} /> : <PlayIcon size={17} />}
        </button>
        <span className="player-time mono">
          {formatTime(time)} <i>/</i> {formatTime(total)}
        </span>
        <div
          className="timeline"
          role="slider"
          tabIndex={0}
          aria-label="Posisi waktu"
          aria-valuemin={0}
          aria-valuemax={Math.round(total)}
          aria-valuenow={Math.round(time)}
          onPointerDown={(event) => {
            scrubbing.current = true;
            event.currentTarget.setPointerCapture(event.pointerId);
            seekFromPointer(event);
          }}
          onPointerMove={(event) => {
            if (scrubbing.current) seekFromPointer(event);
          }}
          onPointerUp={() => {
            scrubbing.current = false;
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowRight') seek(time + 1);
            if (event.key === 'ArrowLeft') seek(time - 1);
            if (event.key === 'Home') seek(0);
            if (event.key === 'End') seek(total);
          }}
        >
          {project.scenes.map((scene, index) => (
            <span
              key={scene.id}
              className="timeline-seg"
              data-active={active?.index === index}
              style={{ width: `${(scene.duration / total) * 100}%` }}
              title={`${scene.title} · ${scene.duration.toFixed(1)}s`}
            />
          ))}
          <span className="timeline-progress" style={{ width: `${progress * 100}%` }} />
          <span className="timeline-head" style={{ left: `${progress * 100}%` }} />
        </div>
        <button
          className="player-sound"
          onClick={() => setSound((value) => !value)}
          aria-label={sound ? 'Matikan suara' : 'Nyalakan suara'}
        >
          {sound ? <VolumeIcon size={17} /> : <VolumeOffIcon size={17} />}
        </button>
      </div>

      <div className="player-scenes">
        {project.scenes.map((scene, index) => (
          <button
            key={scene.id}
            className="player-scene"
            data-active={scene.id === selectedId}
            onClick={() => {
              onSceneSelect(scene.id);
              seek(project.scenes.slice(0, index).reduce((sum, item) => sum + item.duration, 0));
            }}
          >
            <span className="mono">{String(index + 1).padStart(2, '0')}</span>
            <span>{scene.title}</span>
            <span className="mono player-scene-dur">{scene.duration.toFixed(1)}s</span>
          </button>
        ))}
      </div>
    </section>
  );
}
