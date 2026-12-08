import { useEffect, useRef, useState } from 'react';
import { exportProject } from '../lib/recorder';
import { formatTime, totalDuration, type Project } from '../lib/types';
import type { ImageStatus } from '../lib/useSceneImages';
import { CheckIcon, CloseIcon, DownloadIcon, MusicIcon, RefreshIcon } from './icons';

interface ExportModalProps {
  project: Project;
  images: Map<string, HTMLImageElement>;
  statuses: Record<string, ImageStatus>;
  aiSceneIds: Set<string>;
  onClose: () => void;
}

type Phase = 'idle' | 'rendering' | 'done' | 'error';
type Quality = 'hd' | 'fhd';

interface RenderResult {
  url: string;
  blob: Blob;
  extension: string;
  duration: number;
}

export default function ExportModal({
  project,
  images,
  statuses,
  aiSceneIds,
  onClose,
}: ExportModalProps) {
  const [quality, setQuality] = useState<Quality>('hd');
  const [music, setMusic] = useState(true);
  const [watermark, setWatermark] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [progress, setProgress] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<RenderResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const urlRef = useRef<string | null>(null);

  const total = totalDuration(project);
  const base = quality === 'fhd' ? 1080 : 720;
  const dims: [number, number] =
    project.aspect === '16:9'
      ? [Math.round((base * 16) / 9), base]
      : project.aspect === '9:16'
        ? [base, Math.round((base * 16) / 9)]
        : [base, base];
  const missing = project.scenes.filter((scene) => statuses[scene.id] !== 'ready').length;
  const formatLabel = project.aspect === '9:16' ? 'Vertikal' : project.aspect === '1:1' ? 'Persegi' : 'Lanskap';

  useEffect(
    () => () => {
      abortRef.current?.abort();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  const startRender = async () => {
    setPhase('rendering');
    setProgress(0);
    setElapsed(0);
    setError(null);
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    setResult(null);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const output = await exportProject(
        project,
        images,
        { width: dims[0], height: dims[1], fps: 30, watermark, music, aiScenes: aiSceneIds },
        {
          signal: controller.signal,
          onProgress: (value, seconds) => {
            setProgress(value);
            setElapsed(seconds);
          },
        },
      );
      const url = URL.createObjectURL(output.blob);
      urlRef.current = url;
      setResult({
        url,
        blob: output.blob,
        extension: output.extension,
        duration: output.duration,
      });
      setPhase('done');
    } catch (caught) {
      const abort = caught instanceof DOMException && caught.name === 'AbortError';
      if (abort) {
        setPhase('idle');
        setProgress(0);
      } else {
        setError(caught instanceof Error ? caught.message : 'Render gagal. Coba lagi.');
        setPhase('error');
      }
    } finally {
      abortRef.current = null;
    }
  };

  const cancel = () => {
    abortRef.current?.abort();
  };

  const download = () => {
    if (!result) return;
    const anchor = document.createElement('a');
    anchor.href = result.url;
    anchor.download = `${project.name.replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'lumora-film'}.${result.extension}`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  const close = () => {
    if (phase === 'rendering') return;
    onClose();
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && close()}>
      <div className="export-modal" role="dialog" aria-modal="true" aria-label="Ekspor film">
        <header className="export-head">
          <div>
            <span className="eyebrow">Ekspor</span>
            <h2 className="display export-title">Render filmmu</h2>
          </div>
          <button className="icon-btn" onClick={close} aria-label="Tutup" disabled={phase === 'rendering'}>
            <CloseIcon size={16} />
          </button>
        </header>

        <div className="export-body">
          <div className="export-preview" style={{ background: 'linear-gradient(150deg,#151518,#0a0a0c)' }}>
            {result ? (
              <video src={result.url} controls autoPlay loop playsInline />
            ) : (
              <div className="export-placeholder">
                <span className="export-poster display">{project.name.slice(0, 28)}</span>
                <span className="mono">
                  {dims[0]} × {dims[1]} · 30 fps
                </span>
                <span className="export-format-chip mono">
                  <CheckIcon size={11} /> {formatLabel} · {project.aspect}
                </span>
              </div>
            )}
            <div className="export-preview-meta">
              <span className="mono">
                {project.scenes.length} adegan · {formatTime(total)}
              </span>
              <span className="mono">WEBM</span>
            </div>
          </div>

          <div className="export-options">
            {phase === 'done' && result ? (
              <div className="export-done">
                <span className="export-done-icon">
                  <CheckIcon size={20} />
                </span>
                <h3>Film siap diunduh</h3>
                <p>
                  {formatTime(result.duration)} · {(result.blob.size / 1024 / 1024).toFixed(1)} MB ·{' '}
                  {result.extension.toUpperCase()}
                </p>
                <button className="btn btn-primary btn-block" onClick={download}>
                  <DownloadIcon size={16} /> Unduh video
                </button>
                <button className="btn btn-ghost btn-block" onClick={startRender}>
                  <RefreshIcon size={15} /> Render ulang
                </button>
                <p className="export-note">
                  WebM bisa diputar di Chrome/Edge dan diimpor ke CapCut, Premiere, atau DaVinci
                  Resolve. Tanpa watermark.
                </p>
              </div>
            ) : (
              <>
                <div className="export-field">
                  <span className="field-label">Resolusi</span>
                  <div className="quality-grid">
                    <button
                      className="quality-card"
                      data-active={quality === 'hd'}
                      onClick={() => setQuality('hd')}
                      disabled={phase === 'rendering'}
                    >
                      <strong>720p</strong>
                      <span>Cepat · {project.aspect === '16:9' ? '1280×720' : project.aspect === '9:16' ? '720×1280' : '720×720'}</span>
                    </button>
                    <button
                      className="quality-card"
                      data-active={quality === 'fhd'}
                      onClick={() => setQuality('fhd')}
                      disabled={phase === 'rendering'}
                    >
                      <strong>1080p</strong>
                      <span>Tajam · {project.aspect === '16:9' ? '1920×1080' : project.aspect === '9:16' ? '1080×1920' : '1080×1080'}</span>
                    </button>
                  </div>
                </div>

                <label className="toggle-row">
                  <span>
                    <MusicIcon size={15} /> Skor musik generatif
                  </span>
                  <input
                    type="checkbox"
                    checked={music}
                    onChange={(event) => setMusic(event.target.checked)}
                    disabled={phase === 'rendering'}
                  />
                  <i className="toggle" />
                </label>

                <label className="toggle-row">
                  <span>Tanda air LUMORA</span>
                  <input
                    type="checkbox"
                    checked={watermark}
                    onChange={(event) => setWatermark(event.target.checked)}
                    disabled={phase === 'rendering'}
                  />
                  <i className="toggle" />
                </label>

                {missing > 0 && (
                  <p className="export-warning">
                    {missing} visual belum selesai dimuat. Adegan itu akan dirender dengan latar
                    prosedural — atau tunggu sebentar lalu render lagi.
                  </p>
                )}

                {phase === 'rendering' ? (
                  <div className="export-progress">
                    <div className="export-progress-head">
                      <strong>{Math.round(progress * 100)}%</strong>
                      <span className="mono">
                        {formatTime(elapsed)} / {formatTime(total)}
                      </span>
                    </div>
                    <div className="progress-bar">
                      <span style={{ width: `${progress * 100}%` }} />
                    </div>
                    <p className="export-note">
                      Render berjalan real-time di tab ini. Biarkan tab tetap terbuka.
                    </p>
                    <button className="btn btn-ghost btn-block" onClick={cancel}>
                      Batalkan render
                    </button>
                  </div>
                ) : (
                  <>
                    {error && <p className="export-error">{error}</p>}
                    <button className="btn btn-primary btn-block export-start" onClick={startRender}>
                      <DownloadIcon size={16} /> Mulai render
                    </button>
                    <p className="export-note">
                      Gratis · tanpa kredit · diproses di perangkatmu. Durasi render ±{' '}
                      {formatTime(total)}.
                    </p>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
