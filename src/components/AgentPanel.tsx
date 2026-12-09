import { useEffect, useRef, useState } from 'react';
import { getAgentHealth, type AgentHealth } from '../lib/claude';
import { GENRES, STYLES, genreById, styleById } from '../lib/director';
import type { GenreId, Project, Skill, StudioSettings } from '../lib/types';
import { CheckIcon, ChevronDownIcon, PlusIcon, SparkIcon, TrashIcon, WandIcon } from './icons';

interface AgentMessage {
  id: string;
  role: 'agent' | 'user';
  text: string;
  meta?: string;
}

interface AgentPanelProps {
  project: Project | null;
  settings: StudioSettings;
  onSettingsChange: (patch: Partial<StudioSettings>) => void;
  onGenerate: () => Promise<string | void>;
  loadingCount: number;
  skills: Skill[];
  onSaveSkill: () => void;
  onApplySkill: (skill: Skill) => void;
  onDeleteSkill: (id: string) => void;
}

const SUGGESTIONS = [
  { label: 'Iklan kopi susu', brief: 'Iklan 30 detik untuk kopi susu lokal dari biji pilihan. Hangat, sinematik, dan bikin orang ingin memesan.', style: 'cinematic' as const },
  { label: 'Musik video neon', brief: 'Musik video synthwave tentang kota yang tidak pernah tidur. Neon, hujan, dan lampu jalan yang memantul.', style: 'vapor' as const },
  { label: 'Drama pulang', brief: 'Drama pendek tentang pulang ke rumah ibu setelah bertahun-tahun pergi. Tenang dan jujur.', style: 'retro' as const },
];

const STEPS = [
  'Membaca brief & mendeteksi genre',
  'Menyusun struktur cerita',
  'Menulis caption & deskripsi visual',
  'Menyiapkan papan cerita dan skor musik',
];

const GREETING: AgentMessage = {
  id: 'greeting',
  role: 'agent',
  text: 'Halo, aku agen sutradaramu. Tulis satu paragraf tentang film yang kamu inginkan — aku akan menyusun storyboard, caption, dan deskripsi visual. Kalau server memakai Claude, aku berpikir dengan Claude; tanpa key, aku memakai aturan lokal. Visual diambil dari Wikimedia Commons dan filmnya dirender di browsermu.',
};

export default function AgentPanel({
  project,
  settings,
  onSettingsChange,
  onGenerate,
  loadingCount,
  skills,
  onSaveSkill,
  onApplySkill,
  onDeleteSkill,
}: AgentPanelProps) {
  const [messages, setMessages] = useState<AgentMessage[]>([GREETING]);
  const [thinking, setThinking] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [health, setHealth] = useState<AgentHealth | null | undefined>(undefined);
  const timers = useRef<number[]>([]);
  const announced = useRef<string>('');
  const logRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [messages, thinking, stepIndex]);

  useEffect(() => {
    let alive = true;
    void getAgentHealth().then((result) => {
      if (alive) setHealth(result);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!project || announced.current === project.id) return;
    announced.current = project.id;
    const style = styleById(project.styleId);
    setMessages((previous) => [
      ...previous,
      {
        id: `done-${project.id}`,
        role: 'agent',
        text: `Storyboard siap: ${project.scenes.length} adegan dengan gaya ${style.name}. Visual Wikimedia Commons sedang dimuat — kamu bisa mengedit caption, durasi, atau deskripsi visual di panel kanan.`,
        meta: `${project.scenes.length} adegan · ${project.aspect} · ${project.target} detik`,
      },
    ]);
  }, [project]);

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), []);

  const runGenerate = async () => {
    if (!settings.brief.trim() || thinking) return;
    const brief = settings.brief.trim();
    setMessages((previous) => [
      ...previous,
      { id: `user-${Date.now()}`, role: 'user', text: brief },
    ]);
    setThinking(true);
    setStepIndex(0);
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = STEPS.map((_, index) =>
      window.setTimeout(() => setStepIndex(index + 1), 420 * (index + 1)),
    );

    try {
      const [note] = await Promise.all([
        onGenerate(),
        new Promise<void>((resolve) => {
          timers.current.push(window.setTimeout(resolve, 420 * STEPS.length));
        }),
      ]);
      setThinking(false);
      setStepIndex(0);
      onSettingsChange({ brief: '' });
      if (note) {
        setMessages((previous) => [
          ...previous,
          {
            id: `edit-${Date.now()}`,
            role: 'agent',
            text: note,
            meta: 'storyboard diperbarui',
          },
        ]);
      }
    } catch {
      setThinking(false);
      setStepIndex(0);
      setMessages((previous) => [
        ...previous,
        {
          id: `error-${Date.now()}`,
          role: 'agent',
          text: 'Agen gagal menyelesaikan permintaan. Coba lagi sebentar.',
          meta: 'gagal',
        },
      ]);
    }
  };

  const applySuggestion = (suggestion: (typeof SUGGESTIONS)[number]) => {
    onSettingsChange({ brief: suggestion.brief, styleId: suggestion.style });
    textareaRef.current?.focus();
  };

  const style = styleById(settings.styleId);
  const genreLabel = settings.genre === 'auto' ? 'Otomatis' : genreById(settings.genre).name;
  const claudeReady = health?.configured === true;
  const claudeStatus =
    health === undefined
      ? 'memeriksa Claude…'
      : claudeReady
        ? 'Claude siap · agen aktif'
        : 'Claude belum aktif · fallback lokal';

  return (
    <aside className="agent">
      <header className="agent-head">
        <div className="agent-avatar">
          <SparkIcon size={17} />
        </div>
        <div className="agent-id">
          <strong>Agen Sutradara</strong>
          <span title={health?.model}>
            <i className="agent-online" data-off={!claudeReady} /> {claudeStatus}
          </span>
        </div>
        <span className="agent-badge mono">CLAUDE</span>
      </header>

      {loadingCount > 0 && (
        <div className="agent-loading">
          <span className="spinner" />
          Memuat visual {project ? project.scenes.length - loadingCount + 1 : 1}/
          {project?.scenes.length ?? 0}
          <span className="agent-loading-note">arsip Commons</span>
        </div>
      )}

      <div className="agent-log" ref={logRef}>
        {messages.map((message) => (
          <div className={`bubble bubble-${message.role}`} key={message.id}>
            {message.role === 'agent' && <span className="bubble-label mono">Agen</span>}
            <p>{message.text}</p>
            {message.meta && <span className="bubble-meta mono">{message.meta}</span>}
          </div>
        ))}

        {thinking && (
          <div className="bubble bubble-agent bubble-steps">
            <span className="bubble-label mono">Agen · bekerja</span>
            <ul>
              {STEPS.map((step, index) => (
                <li
                  key={step}
                  data-state={index < stepIndex ? 'done' : index === stepIndex ? 'active' : 'todo'}
                >
                  <span className="step-mark">
                    {index < stepIndex ? <CheckIcon size={11} /> : index === stepIndex ? <span className="spinner" /> : null}
                  </span>
                  {step}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="composer">
        <div className="suggestions">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion.label}
              className="suggestion"
              onClick={() => applySuggestion(suggestion)}
              type="button"
            >
              {suggestion.label}
            </button>
          ))}
        </div>

        <div className="composer-box">
          <textarea
            ref={textareaRef}
            className="composer-input"
            value={settings.brief}
            onChange={(event) => onSettingsChange({ brief: event.target.value })}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                void runGenerate();
              }
            }}
            placeholder="Contoh: Iklan 30 detik untuk kopi susu lokal, hangat dan sinematik…"
            rows={3}
            maxLength={500}
          />
          <div className="composer-count mono">{settings.brief.length}/500</div>
          <div className="composer-options">
            <label className="mini-field mini-style">
              <span className="mini-label mono">Gaya</span>
              <span className="mini-value">
                <i className="style-dot" style={{ ['--dot' as string]: style.accent }} />
                <select
                  value={settings.styleId}
                  onChange={(event) => onSettingsChange({ styleId: event.target.value as StudioSettings['styleId'] })}
                  aria-label="Gaya visual"
                >
                  {STYLES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon size={12} />
              </span>
            </label>
            <label className="mini-field">
              <span className="mini-label mono">Genre</span>
              <span className="mini-value">
                <select
                  value={settings.genre}
                  onChange={(event) =>
                    onSettingsChange({ genre: event.target.value as GenreId | 'auto' })
                  }
                  aria-label="Genre"
                  title={genreLabel}
                >
                  <option value="auto">Otomatis</option>
                  {GENRES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                <ChevronDownIcon size={12} />
              </span>
            </label>
            <label className="mini-field">
              <span className="mini-label mono">Durasi</span>
              <span className="mini-value">
                <select
                  value={settings.target}
                  onChange={(event) => onSettingsChange({ target: Number(event.target.value) })}
                  aria-label="Durasi target"
                >
                  {![15, 30, 45, 60].includes(settings.target) && (
                    <option value={settings.target}>{settings.target} detik</option>
                  )}
                  <option value={15}>15 detik</option>
                  <option value={30}>30 detik</option>
                  <option value={45}>45 detik</option>
                  <option value={60}>60 detik</option>
                </select>
                <ChevronDownIcon size={12} />
              </span>
            </label>
            <label className="mini-field">
              <span className="mini-label mono">Rasio</span>
              <span className="mini-value">
                <select
                  value={settings.aspect}
                  onChange={(event) => onSettingsChange({ aspect: event.target.value as StudioSettings['aspect'] })}
                  aria-label="Rasio aspek"
                >
                  <option value="16:9">16:9</option>
                  <option value="9:16">9:16</option>
                  <option value="1:1">1:1</option>
                </select>
                <ChevronDownIcon size={12} />
              </span>
            </label>
          </div>
          <button className="btn btn-primary btn-block composer-send" onClick={() => void runGenerate()} disabled={thinking || !settings.brief.trim()}>
            {thinking ? <span className="spinner" /> : <WandIcon size={16} />}
            {thinking ? 'Menyusun…' : project ? 'Rancang ulang' : 'Rancang storyboard'}
          </button>
          <span className="composer-hint mono">⌘ + Enter untuk merancang</span>
        </div>

        <div className="skills">
          <button className="skills-toggle" onClick={() => setSkillsOpen((open) => !open)}>
            <span className="mono">Skill tersimpan</span>
            <span className="skills-count">{skills.length}</span>
            <ChevronDownIcon size={12} className={skillsOpen ? 'rotated' : ''} />
          </button>
          {skillsOpen && (
            <div className="skills-body">
              {skills.length === 0 && (
                <p className="skills-empty">
                  Simpan kombinasi gaya, rasio, dan genre favoritmu supaya bisa dipakai lagi.
                </p>
              )}
              <div className="skills-list">
                {skills.map((skill) => (
                  <span className="skill-chip" key={skill.id}>
                    <button onClick={() => onApplySkill(skill)} title={skill.note}>
                      <i
                        className="style-dot"
                        style={{ ['--dot' as string]: styleById(skill.styleId).accent }}
                      />
                      {skill.name}
                    </button>
                    <button
                      className="skill-remove"
                      aria-label={`Hapus skill ${skill.name}`}
                      onClick={() => onDeleteSkill(skill.id)}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <button className="btn btn-ghost btn-sm btn-block" onClick={onSaveSkill}>
                <PlusIcon size={13} /> Simpan pengaturan saat ini
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
