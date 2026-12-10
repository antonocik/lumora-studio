import type { GenreId, Project, StyleId } from '../lib/types';
import { STYLES, styleById } from '../lib/director';
import Showreel from './Showreel';
import StockImage from './StockImage';
import {
  ArrowRightIcon,
  BoltIcon,
  CheckIcon,
  ClapperIcon,
  ClockIcon,
  DownloadIcon,
  FilmIcon,
  GridIcon,
  HeartIcon,
  ImageIcon,
  LayersIcon,
  MusicIcon,
  ShieldIcon,
  SlidersIcon,
  SparkIcon,
  TrashIcon,
  WandIcon,
} from './icons';

export interface StartOptions {
  brief?: string;
  styleId?: StyleId;
  genre?: GenreId;
}

interface LandingProps {
  onStart: (options?: StartOptions) => void;
  recent: Project[];
  onOpenProject: (project: Project) => void;
  onDeleteProject: (id: string) => void;
}

interface Template {
  title: string;
  genreLabel: string;
  brief: string;
  styleId: StyleId;
  genre: GenreId;
  seed: number;
  stockQuery: string;
}

const TEMPLATES: Template[] = [
  {
    title: 'Kopi Susu Lokal',
    genreLabel: 'Iklan produk',
    brief:
      'Iklan 30 detik untuk kopi susu lokal dari biji pilihan. Hangat, sinematik, dan bikin orang ingin memesan.',
    styleId: 'cinematic',
    genre: 'product',
    seed: 118203,
    stockQuery: 'coffee cup latte',
  },
  {
    title: 'Neon After Hours',
    genreLabel: 'Musik video',
    brief:
      'Musik video synthwave tentang kota yang tidak pernah tidur. Neon, hujan, dan lampu jalan yang memantul.',
    styleId: 'vapor',
    genre: 'music',
    seed: 550912,
    stockQuery: 'Tokyo neon street',
  },
  {
    title: 'Langit Terakhir',
    genreLabel: 'Animasi keluarga',
    brief:
      'Film pendek animasi tentang dua sahabat yang mengejar matahari terakhir sebelum musim panas berakhir.',
    styleId: 'pixar',
    genre: 'drama',
    seed: 337741,
    stockQuery: 'sunset sky city',
  },
  {
    title: 'Rumah Ibu',
    genreLabel: 'Drama pendek',
    brief:
      'Drama pendek tentang pulang ke rumah ibu setelah bertahun-tahun pergi. Tenang, jujur, dan tidak terburu-buru.',
    styleId: 'retro',
    genre: 'drama',
    seed: 902118,
    stockQuery: 'Joglo house',
  },
  {
    title: 'Bali, Perlahan',
    genreLabel: 'Travel',
    brief:
      'Travel film tentang Bali yang tenang, bukan yang ramai. Sawah, kabut pagi, dan jalan yang belum ditemukan.',
    styleId: 'docu',
    genre: 'travel',
    seed: 664302,
    stockQuery: 'Bali rice terrace',
  },
  {
    title: 'Sate Malam',
    genreLabel: 'Kuliner',
    brief:
      'Iklan kuliner sate ayam di malam hari. Asap, bara, dan satu suapan yang membuat orang berhenti bicara.',
    styleId: 'cinematic',
    genre: 'food',
    seed: 441029,
    stockQuery: 'sate ayam',
  },
];

const MARQUEE = [
  'Sinematik',
  'Pixar 3D',
  'Wes Anderson',
  'Miyazaki',
  'Shinkai',
  'Noir',
  'Vaporwave',
  'Dokumenter',
  'Retro 70s',
];

const CAPABILITIES = [
  {
    icon: SparkIcon,
    title: 'Director engine',
    text: 'Satu brief dipecah menjadi struktur cerita, beat, dan arahan visual yang bisa dieksekusi.',
  },
  {
    icon: LayersIcon,
    title: 'Storyboard terstruktur',
    text: 'Empat sampai enam adegan dengan durasi, shot, dan gerak kamera yang sudah ditata.',
  },
  {
    icon: WandIcon,
    title: 'Arahan visual',
    text: 'Caption dan visual direction ditulis spesifik untuk subjek, audiens, dan gaya produksi.',
  },
  {
    icon: ImageIcon,
    title: 'Visual arsip berlisensi',
    text: 'Foto dan ilustrasi Wikimedia Commons, lengkap dengan kredit dan lisensi. Tanpa watermark.',
  },
  {
    icon: MusicIcon,
    title: 'Skor generatif',
    text: 'Skor ambient disintesis langsung di browser dengan Web Audio. Bebas royalti.',
  },
  {
    icon: SlidersIcon,
    title: 'Kontrol adegan',
    text: 'Atur caption, visual direction, durasi, shot, dan gerak kamera per adegan.',
  },
  {
    icon: DownloadIcon,
    title: 'Master WebM',
    text: 'Render 720p atau 1080p, 30 fps, langsung dari canvas. Tanpa watermark.',
  },
  {
    icon: GridIcon,
    title: 'Workspace lokal',
    text: 'Proyek dan preset tersimpan di perangkat. Tidak ada akun, tidak ada cloud.',
  },
];

const FAQ = [
  {
    q: 'Benar-benar gratis? Apa rahasianya?',
    a: 'Ya, gratis. Tidak ada server render dan tidak ada kredit. Director engine memakai Claude bila server dikonfigurasi; tanpa key, aturan lokal tetap jalan. Visual diambil dari Wikimedia Commons, musik disintesis browser, dan video direkam memakai MediaRecorder.',
  },
  {
    q: 'Dari mana visualnya?',
    a: 'Dari Wikimedia Commons, arsip terbuka yang lisensinya bisa dipakai. Lumora mencari visual sesuai subjek dan gaya, menampilkan kredit di inspector, dan tidak memakai generator gambar AI. Tidak ada watermark layanan.',
  },
  {
    q: 'Butuh akun atau API key?',
    a: 'Tidak untuk memakai Lumora. Tidak ada login, kartu kredit, atau key di browser. Claude adalah fitur opsional yang hanya dikonfigurasi pemilik server lewat ANTHROPIC_API_KEY; tanpa itu director lokal tetap bekerja.',
  },
  {
    q: 'Format videonya apa? Bisa diedit?',
    a: 'Hasil ekspor berupa WebM (VP9 + Opus) pada 30 fps. Bisa diputar di Chrome dan Edge, diunggah ke YouTube, atau diimpor ke CapCut, Premiere, dan DaVinci Resolve.',
  },
  {
    q: 'Apakah ada watermark?',
    a: 'Tidak. Video dirender tanpa tanda air. Hasil ekspor sepenuhnya milikmu.',
  },
  {
    q: 'Berapa lama proses render?',
    a: 'Render berjalan real-time: video 30 detik butuh sekitar 30 detik. Waktu memuat visual Wikimedia Commons bergantung koneksi, biasanya 1–5 detik per adegan.',
  },
  {
    q: 'Ke mana data saya pergi?',
    a: 'Brief, storyboard, dan proyek disimpan di localStorage browser-mu. Brief dikirim ke Claude hanya jika Claude aktif di server; tanpa key, semuanya diproses lokal. Visual diambil dari Wikimedia Commons. Tidak ada akun dan tidak ada database pengguna.',
  },
];

export default function Landing({ onStart, recent, onOpenProject, onDeleteProject }: LandingProps) {
  return (
    <div className="landing">
      <header className="nav">
        <div className="shell nav-inner">
          <a className="brand" href="#top" aria-label="Lumora, kembali ke atas">
            <span className="brand-mark">
              <ClapperIcon size={17} />
            </span>
            <span className="brand-name">Lumora</span>
            <span className="brand-tag">FILM STUDIO</span>
          </a>
          <nav className="nav-links" aria-label="Navigasi utama">
            <a href="#galeri">Galeri</a>
            <a href="#cara">Cara kerja</a>
            <a href="#kemampuan">Kemampuan</a>
            <a href="#gratis">Gratis?</a>
          </nav>
          <div className="nav-actions">
            <span className="nav-free">
              <span className="nav-free-dot" /> 100% gratis
            </span>
            <button className="btn btn-primary btn-sm" onClick={() => onStart()}>
              Buka studio
              <ArrowRightIcon size={15} />
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <div className="hero-glow" aria-hidden="true" />
          <div className="shell hero-grid">
            <div className="hero-copy">
              <span className="eyebrow rise" style={{ ['--d' as string]: '0.05s' }}>
                Studio film berbasis browser · director engine · Claude opsional
              </span>
              <h1 className="display hero-title rise" style={{ ['--d' as string]: '0.12s' }}>
                Ide jadi film.
                <br />
                <em>Tanpa kru.</em>
              </h1>
              <p className="hero-sub rise" style={{ ['--d' as string]: '0.2s' }}>
                Lumora mengubah brief menjadi storyboard, visual arsip berlisensi, skor musik,
                dan master WebM — dalam satu ruang kerja. Tanpa login. Tanpa kredit. Tanpa watermark.
              </p>
              <div className="hero-actions rise" style={{ ['--d' as string]: '0.28s' }}>
                <button className="btn btn-primary" onClick={() => onStart()}>
                  <SparkIcon size={17} />
                  Mulai bikin film
                </button>
                <a className="btn btn-ghost" href="#cara">
                  Lihat cara kerjanya
                </a>
              </div>
              <div className="hero-stats rise" style={{ ['--d' as string]: '0.36s' }}>
                <div>
                  <strong>{STYLES.length}</strong>
                  <span>gaya visual</span>
                </div>
                <div>
                  <strong>6</strong>
                  <span>adegan per film</span>
                </div>
                <div>
                  <strong>0</strong>
                  <span>login &amp; kredit</span>
                </div>
                <div>
                  <strong>100%</strong>
                  <span>di perangkatmu</span>
                </div>
              </div>
            </div>
            <div className="hero-visual">
              <Showreel />
            </div>
          </div>
          <div className="hero-fade" aria-hidden="true" />
        </section>

        <div className="marquee" aria-hidden="true">
          <div className="marquee-track">
            {[0, 1].map((copy) => (
              <div className="marquee-set" key={copy}>
                {MARQUEE.map((item) => (
                  <span key={`${copy}-${item}`}>
                    {item}
                    <i>✦</i>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {recent.length > 0 && (
          <section className="section recent-section">
            <div className="shell">
              <div className="section-head">
                <div>
                  <span className="eyebrow">Lanjutkan</span>
                  <h2 className="display section-title">Proyek terakhirmu</h2>
                </div>
                <span className="section-meta mono">{recent.length} proyek tersimpan lokal</span>
              </div>
              <div className="recent-grid">
                {recent.slice(0, 4).map((project) => {
                  const style = styleById(project.styleId);
                  return (
                    <div className="recent-card" key={project.id}>
                      <button className="recent-main" onClick={() => onOpenProject(project)}>
                        <span className="recent-swatch" style={{ background: style.palette[0] }}>
                          <span style={{ background: style.palette[1] }} />
                          <span style={{ background: style.palette[2] }} />
                        </span>
                        <span className="recent-info">
                          <strong>{project.name}</strong>
                          <span>
                            {style.name} · {project.scenes.length} adegan ·{' '}
                            {project.aspect.replace(':', '∶')}
                          </span>
                        </span>
                        <ArrowRightIcon size={16} />
                      </button>
                      <button
                        className="recent-delete"
                        aria-label={`Hapus ${project.name}`}
                        onClick={() => onDeleteProject(project.id)}
                      >
                        <TrashIcon size={14} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        <section className="section" id="galeri">
          <div className="shell">
            <div className="section-head">
              <div>
                <span className="eyebrow">Galeri</span>
                <h2 className="display section-title">
                  Apa yang bisa kamu <em>buat?</em>
                </h2>
              </div>
              <p className="section-aside">
                Pilih satu untuk langsung membuka studio dengan brief, gaya, dan genre yang sudah
                terisi. Semua bisa diubah.
              </p>
            </div>
            <div className="template-grid">
              {TEMPLATES.map((template, index) => {
                const style = styleById(template.styleId);
                return (
                  <button
                    className="template-card rise"
                    key={template.title}
                    style={{ ['--d' as string]: `${index * 0.05}s`, ['--accent' as string]: style.accent }}
                    onClick={() =>
                      onStart({ brief: template.brief, styleId: template.styleId, genre: template.genre })
                    }
                  >
                    <div className="template-media" style={{ background: style.palette[0] }}>
                      <StockImage query={template.stockQuery} seed={template.seed} />
                      <span className="template-genre">{template.genreLabel}</span>
                      <span className="template-go">
                        Buat ini <ArrowRightIcon size={14} />
                      </span>
                    </div>
                    <div className="template-body">
                      <h3>{template.title}</h3>
                      <p>{template.brief}</p>
                      <div className="template-meta">
                        <span className="chip-dot" style={{ ['--dot' as string]: style.accent }} />
                        {style.name}
                        <span className="template-dot">·</span>
                        30 detik
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section className="section" id="cara">
          <div className="shell">
            <div className="section-head">
              <div>
                <span className="eyebrow">Cara kerja</span>
                <h2 className="display section-title">
                  Empat langkah, <em>satu film.</em>
                </h2>
              </div>
              <p className="section-aside">
                Tidak ada timeline rumit. Director yang mengurus urutan kerja, kamu yang mengambil
                keputusan kreatif.
              </p>
            </div>
            <div className="steps">
              {[
                {
                  title: 'Tulis brief',
                  text: 'Satu paragraf tentang apa yang ingin kamu buat. Bahasa Indonesia atau Inggris, bebas.',
                  note: 'contoh: iklan kopi susu lokal, hangat dan sinematik',
                },
                {
                  title: 'Director menyusun',
                  text: 'Director engine menyusun genre, gaya visual, jumlah adegan, shot, caption, dan arahan visual.',
                  note: '4–6 adegan · struktur cerita · caption',
                },
                {
                  title: 'Visual & musik',
                  text: 'Visual dari arsip Wikimedia Commons, lalu diberi gerak kamera, color grade, dan skor.',
                  note: 'Wikimedia · Ken Burns · Web Audio',
                },
                {
                  title: 'Ekspor',
                  text: 'Putar pratinjau, rapikan adegan, lalu render WebM 720p atau 1080p tanpa watermark.',
                  note: 'MediaRecorder · 30 fps',
                },
              ].map((step, index) => (
                <article className="step" key={step.title}>
                  <span className="step-number display">0{index + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                  <span className="step-note mono">{step.note}</span>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="kemampuan">
          <div className="shell">
            <div className="section-head">
              <div>
                <span className="eyebrow">Kemampuan</span>
                <h2 className="display section-title">
                  Alur produksi, <em>dari brief sampai master.</em>
                </h2>
              </div>
              <p className="section-aside">
                Semua berjalan di browser. Tidak ada antrean render, tidak ada tagihan bulanan.
              </p>
            </div>
            <div className="capability-grid">
              {CAPABILITIES.map((item, index) => {
                const Icon = item.icon;
                return (
                  <article
                    className="capability rise"
                    key={item.title}
                    style={{ ['--d' as string]: `${index * 0.03}s` }}
                  >
                    <span className="capability-icon">
                      <Icon size={18} />
                    </span>
                    <h3>{item.title}</h3>
                    <p>{item.text}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        <section className="section" id="gratis">
          <div className="shell">
            <div className="free-panel">
              <div className="free-glow" aria-hidden="true" />
              <div className="free-copy">
                <span className="eyebrow">Kenapa gratis?</span>
                <h2 className="display free-title">
                  Karena filmmu <em>tidak perlu</em> melewati server kami.
                </h2>
                <p>
                  Lumora tidak menjual kredit karena tidak ada yang perlu dibayar per render.
                  Visual diambil dari arsip terbuka Wikimedia Commons; musik disintesis di browser,
                  dan video direkam langsung dari canvas perangkatmu.
                </p>
                <ul className="free-list">
                  <li>
                    <CheckIcon size={15} /> Tanpa langganan, kredit, atau kartu kredit
                  </li>
                  <li>
                    <CheckIcon size={15} /> Tanpa login dan tanpa biaya
                  </li>
                  <li>
                    <CheckIcon size={15} /> Proyek tersimpan di perangkat, bukan di cloud
                  </li>
                  <li>
                    <CheckIcon size={15} /> Tanpa watermark — hasil sepenuhnya milikmu
                  </li>
                </ul>
                <button className="btn btn-primary" onClick={() => onStart()}>
                  <ClapperIcon size={17} />
                  Buka studio gratis
                </button>
              </div>
              <div className="receipt" aria-label="Rincian biaya Lumora">
                <div className="receipt-head">
                  <span className="mono">Rincian biaya</span>
                  <span className="mono">ID / 2026</span>
                </div>
                <div className="receipt-row">
                  <span>Render server</span>
                  <span>Rp 0</span>
                </div>
                <div className="receipt-row">
                  <span>Kredit gambar</span>
                  <span>Rp 0</span>
                </div>
                <div className="receipt-row">
                  <span>Langganan bulanan</span>
                  <span>Rp 0</span>
                </div>
                <div className="receipt-row">
                  <span>API key</span>
                  <span>Rp 0</span>
                </div>
                <div className="receipt-row">
                  <span>Watermark</span>
                  <span>tidak ada</span>
                </div>
                <div className="receipt-total">
                  <span>Total</span>
                  <strong>Rp 0</strong>
                </div>
                <div className="receipt-foot">
                  <ShieldIcon size={14} /> Tidak ada biaya tersembunyi
                </div>
                <div className="receipt-stamp">GRATIS</div>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="faq">
          <div className="shell faq-shell">
            <div className="section-head faq-head">
              <div>
                <span className="eyebrow">FAQ</span>
                <h2 className="display section-title">
                  Yang sering <em>ditanyakan.</em>
                </h2>
              </div>
              <p className="section-aside">
                Masih ragu? Buka studio dan lihat sendiri — tidak ada yang harus didaftarkan.
              </p>
            </div>
            <div className="faq-list">
              {FAQ.map((item, index) => (
                <details className="faq-item" key={item.q} open={index === 0}>
                  <summary>
                    <span>{item.q}</span>
                    <span className="faq-plus" aria-hidden="true">
                      +
                    </span>
                  </summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="final-cta">
          <div className="shell">
            <div className="final-inner">
              <span className="eyebrow">Siap?</span>
              <h2 className="display final-title">
                Film pertamamu <em>menunggu brief.</em>
              </h2>
              <div className="final-actions">
                <button className="btn btn-primary" onClick={() => onStart()}>
                  <SparkIcon size={17} />
                  Mulai sekarang — gratis
                </button>
                <span className="final-note">
                  <ClockIcon size={14} /> 30 detik untuk storyboard
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="shell footer-inner">
          <div className="footer-brand">
            <span className="brand-mark">
              <ClapperIcon size={17} />
            </span>
            <div>
              <span className="brand-name">Lumora</span>
              <p>Studio film di browser. Director engine lokal; Claude opsional.</p>
            </div>
          </div>
          <div className="footer-links">
            <a href="#galeri">Galeri</a>
            <a href="#cara">Cara kerja</a>
            <a href="#kemampuan">Kemampuan</a>
            <a href="#faq">FAQ</a>
          </div>
          <div className="footer-made">
            <span className="mono">Dibuat dengan</span>
            <span className="footer-heart">
              <HeartIcon size={13} /> React · Canvas · Web Audio
            </span>
            <span className="mono">Visual: Wikimedia Commons · Director: lokal / Claude (opsional)</span>
          </div>
        </div>
        <div className="shell footer-bottom">
          <span>© 2026 Lumora Studio. Gratis untuk semua.</span>
          <span className="mono">
            <FilmIcon size={12} /> 100% di perangkatmu
          </span>
        </div>
      </footer>
    </div>
  );
}
