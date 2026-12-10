import type { Aspect, GenreId, Lang, Mood, Move, Project, Scene, Shot, StyleId } from './types';

export interface StyleDef {
  id: StyleId;
  name: string;
  tagline: string;
  prompt: string;
  palette: [string, string, string];
  accent: string;
  captionFont: 'serif' | 'grotesk';
  grain: number;
  letterbox: boolean;
  grade: [string, string];
}

// Every scene prompt carries this so no style drifts toward suggestive imagery.
export const SAFE_PROMPT =
  'fully clothed in modest everyday clothing, covered shoulders and knees, non-sexualized, no nudity, no cleavage, no revealing outfit, no suggestive pose';

export const withSafety = (prompt: string): string =>
  prompt.includes(SAFE_PROMPT) ? prompt : `${prompt}, ${SAFE_PROMPT}`;

export const STYLES: StyleDef[] = [
  {
    id: 'cinematic',
    name: 'Sinematik',
    tagline: '35mm, anamorphic, teal & amber',
    prompt:
      'shot on 35mm film, anamorphic lens, cinematic lighting, shallow depth of field, subtle film grain, teal and amber color grade, dramatic composition',
    palette: ['#0d1b1e', '#c96a3a', '#e8c79a'],
    accent: '#ffb36b',
    captionFont: 'serif',
    grain: 0.09,
    letterbox: true,
    grade: ['#0b2a33', '#f0a35e'],
  },
  {
    id: 'anime',
    name: 'Anime',
    tagline: 'Cel shading, key visual, vivid',
    prompt:
      'wholesome anime film still, hand-drawn cel shading, vibrant colors, detailed painted background, dramatic sky, dynamic composition',
    palette: ['#141a3a', '#ff6b6b', '#7fd1ff'],
    accent: '#8fe3ff',
    captionFont: 'grotesk',
    grain: 0.04,
    letterbox: false,
    grade: ['#2b1a5e', '#ff8a5b'],
  },
  {
    id: 'pixar',
    name: 'Pixar 3D',
    tagline: 'Stylized 3D, soft light',
    prompt:
      'stylized 3D animated film render, soft global illumination, expressive character design, rounded shapes, rich color, high quality render',
    palette: ['#1b2a4a', '#ffa94d', '#9be0c8'],
    accent: '#ffc46b',
    captionFont: 'grotesk',
    grain: 0.03,
    letterbox: false,
    grade: ['#1b3b6f', '#ffb46b'],
  },
  {
    id: 'wes',
    name: 'Wes Anderson',
    tagline: 'Simetris, pastel, presisi',
    prompt:
      'symmetrical composition, pastel color palette, meticulously styled production design, centered subject, flat lighting, Wes Anderson aesthetic',
    palette: ['#2c3a36', '#f2b8a2', '#e9dfc9'],
    accent: '#ffd0a8',
    captionFont: 'serif',
    grain: 0.05,
    letterbox: false,
    grade: ['#3d4a3f', '#f5c9a8'],
  },
  {
    id: 'miyazaki',
    name: 'Miyazaki',
    tagline: 'Painterly, lush, lembut',
    prompt:
      'Studio Ghibli inspired illustration, lush painterly landscape, soft natural light, whimsical detail, hand-painted clouds',
    palette: ['#173a2c', '#9ccf8a', '#f4e7c3'],
    accent: '#c8e6a0',
    captionFont: 'serif',
    grain: 0.05,
    letterbox: false,
    grade: ['#1e4a36', '#f7e3b3'],
  },
  {
    id: 'shinkai',
    name: 'Shinkai',
    tagline: 'Langit bercahaya, emosional',
    prompt:
      'Makoto Shinkai inspired, luminous skies, hyper detailed light rays, emotional atmosphere, vivid gradient colors, lens flare',
    palette: ['#141d3b', '#ff8fa3', '#8ecbff'],
    accent: '#ffb3c7',
    captionFont: 'serif',
    grain: 0.04,
    letterbox: true,
    grade: ['#1a2b6b', '#ff9a8b'],
  },
  {
    id: 'noir',
    name: 'Noir',
    tagline: 'Hitam putih, bayangan keras',
    prompt:
      'black and white film noir, hard shadows, high contrast, smoke haze, venetian blind light, 1940s atmosphere',
    palette: ['#0b0b0b', '#d9d9d9', '#6b6b6b'],
    accent: '#e8e8e8',
    captionFont: 'serif',
    grain: 0.14,
    letterbox: true,
    grade: ['#000000', '#bdbdbd'],
  },
  {
    id: 'vapor',
    name: 'Vaporwave',
    tagline: 'Neon, chrome, 80-an',
    prompt:
      'vaporwave aesthetic, neon magenta and cyan lighting, chrome surfaces, retro 80s sunset grid, glossy reflections, synthwave atmosphere',
    palette: ['#1a0b2e', '#ff4fd8', '#4fe3ff'],
    accent: '#ff7ae0',
    captionFont: 'grotesk',
    grain: 0.07,
    letterbox: false,
    grade: ['#3b0a5e', '#ff4fd8'],
  },
  {
    id: 'docu',
    name: 'Dokumenter',
    tagline: 'Candid, cahaya natural',
    prompt:
      'documentary photography, available light, candid moment, 35mm reportage, natural colors, honest texture',
    palette: ['#26221c', '#c8a878', '#e6ded0'],
    accent: '#e0c08a',
    captionFont: 'grotesk',
    grain: 0.1,
    letterbox: false,
    grade: ['#3a3226', '#d8bb8f'],
  },
  {
    id: 'retro',
    name: 'Retro 70s',
    tagline: 'Kodachrome, halation',
    prompt:
      '1970s Kodachrome film still, faded warm colors, halation around highlights, vintage lens, analog grain, soft focus',
    palette: ['#33200f', '#d97742', '#f0d6a8'],
    accent: '#f2a765',
    captionFont: 'serif',
    grain: 0.16,
    letterbox: true,
    grade: ['#4a2a12', '#f0b070'],
  },
];

export const styleById = (id: StyleId): StyleDef =>
  STYLES.find((style) => style.id === id) ?? STYLES[0];

export const STYLE_STOCK: Record<StyleId, string> = {
  cinematic: 'cinematic landscape',
  anime: 'anime illustration',
  pixar: '3d render',
  wes: 'pastel architecture',
  miyazaki: 'lush green landscape',
  shinkai: 'sunset sky',
  noir: 'film noir',
  vapor: 'Tokyo neon street',
  docu: 'documentary photography',
  retro: 'vintage film',
};

export const GENRE_STOCK: Record<GenreId, string> = {
  product: 'product still life',
  music: 'concert stage',
  anime: 'anime illustration',
  drama: 'cinematic portrait',
  travel: 'landscape travel',
  food: 'food dish',
  explainer: 'abstract concept',
  fashion: 'fashion portrait',
  tech: 'technology office',
};

interface Beat {
  title: string;
  shot: Shot;
  move: Move;
  id: string;
  en: string;
  prompt: string;
  weight: number;
}

interface GenreDef {
  id: GenreId;
  name: string;
  blurb: string;
  mood: Mood;
  beats: Beat[];
}

const S = '{subject}';

export const GENRES: GenreDef[] = [
  {
    id: 'product',
    name: 'Iklan Produk',
    blurb: 'Launch, promo, dan brand film yang berhenti di-scroll.',
    mood: 'warm',
    beats: [
      {
        title: 'Pembuka',
        shot: 'macro',
        move: 'push-in',
        id: `${S} punya alasan untuk ada.`,
        en: `${S} has a reason to exist.`,
        prompt: `extreme macro shot of ${S}, glistening surface, warm rim light, deep dark background, product photography`,
        weight: 1,
      },
      {
        title: 'Ketegangan',
        shot: 'close',
        move: 'pan-right',
        id: 'Yang biasa, terlalu biasa.',
        en: 'Ordinary was never enough.',
        prompt: `close-up of hands hesitating over ${S}, muted tones, soft window light, cinematic still`,
        weight: 0.9,
      },
      {
        title: 'Ungkap',
        shot: 'wide',
        move: 'pull-out',
        id: 'Lalu semuanya bergeser.',
        en: 'Then everything shifts.',
        prompt: `wide reveal of ${S} on a minimalist pedestal, dramatic spotlight, atmospheric haze, premium advertising`,
        weight: 1.1,
      },
      {
        title: 'Detail',
        shot: 'macro',
        move: 'pan-left',
        id: 'Dibuat perlahan. Bukan sekadar cepat.',
        en: 'Made slowly. Not just quickly.',
        prompt: `macro detail of ${S} texture and craftsmanship, shallow depth of field, precise lighting`,
        weight: 1,
      },
      {
        title: 'Gaya hidup',
        shot: 'medium',
        move: 'tilt-up',
        id: 'Untuk hari-hari yang kamu jalani sendiri.',
        en: 'For the days you call your own.',
        prompt: `lifestyle scene featuring ${S}, golden hour, candid human moment, warm tones, editorial photography`,
        weight: 1.1,
      },
      {
        title: 'Ajakan',
        shot: 'medium',
        move: 'push-in',
        id: `${S}. Milikmu sekarang.`,
        en: `${S}. Yours now.`,
        prompt: `hero product shot of ${S}, clean backdrop, bold directional light, premium campaign key visual`,
        weight: 1,
      },
    ],
  },
  {
    id: 'music',
    name: 'Musik Video',
    blurb: 'Setiap ketukan jadi bahasa visual.',
    mood: 'epic',
    beats: [
      {
        title: 'Intro',
        shot: 'wide',
        move: 'push-in',
        id: 'Sebelum suara pertama.',
        en: 'Before the first sound.',
        prompt: `moody wide shot for a music video about ${S}, empty stage, haze, single spotlight`,
        weight: 1,
      },
      {
        title: 'Verse',
        shot: 'medium',
        move: 'pan-left',
        id: 'Malam mulai bergerak.',
        en: 'The night starts moving.',
        prompt: `performer silhouette in a rain-soaked neon street, music video for ${S}, reflections, anamorphic flare`,
        weight: 1,
      },
      {
        title: 'Drop',
        shot: 'low',
        move: 'push-in',
        id: 'Lepaskan.',
        en: 'Let go.',
        prompt: `low angle shot of a crowd with hands in the air, strobe light, concert energy, ${S} music video`,
        weight: 0.9,
      },
      {
        title: 'Bridge',
        shot: 'close',
        move: 'pull-out',
        id: 'Di antara dua detak.',
        en: 'Between two heartbeats.',
        prompt: `intimate close-up, breath in cold air, neon rim light, cinematic music video still for ${S}`,
        weight: 1,
      },
      {
        title: 'Klimaks',
        shot: 'wide',
        move: 'tilt-up',
        id: 'Ini suaramu.',
        en: 'This is your sound.',
        prompt: `epic wide shot, performer under a giant glowing sky, sparks and haze, music video finale for ${S}`,
        weight: 1.2,
      },
      {
        title: 'Outro',
        shot: 'wide',
        move: 'static',
        id: 'Masih berdenyut.',
        en: 'Still humming.',
        prompt: `quiet final frame, empty stage with a single microphone, dust in light beams, ${S}`,
        weight: 1.1,
      },
    ],
  },
  {
    id: 'anime',
    name: 'Anime',
    blurb: 'Key visual sinematik dengan energi shonen.',
    mood: 'epic',
    beats: [
      {
        title: 'Dunia',
        shot: 'aerial',
        move: 'pan-right',
        id: 'Dunia ini menunggu.',
        en: 'This world is waiting.',
        prompt: `sweeping aerial establishing shot of an epic anime world, story about ${S}, dramatic clouds, god rays`,
        weight: 1.1,
      },
      {
        title: 'Pertemuan',
        shot: 'medium',
        move: 'push-in',
        id: 'Ada yang tidak kebetulan.',
        en: 'Some things are not chance.',
        prompt: `two characters meeting on a rooftop at sunset, anime key visual, wind in hair, ${S}`,
        weight: 1,
      },
      {
        title: 'Perjalanan',
        shot: 'wide',
        move: 'pan-left',
        id: 'Jalanmu dimulai.',
        en: 'Your path begins.',
        prompt: `hero walking toward a vast horizon, anime landscape, cherry blossoms, cinematic composition, ${S}`,
        weight: 1,
      },
      {
        title: 'Ujian',
        shot: 'close',
        move: 'push-in',
        id: 'Jangan berhenti di sini.',
        en: "Don't stop here.",
        prompt: `determined eyes close-up, glowing energy, anime action key visual, high contrast, ${S}`,
        weight: 0.9,
      },
      {
        title: 'Klimaks',
        shot: 'low',
        move: 'tilt-up',
        id: 'Sekarang.',
        en: 'Now.',
        prompt: `epic anime battle climax, low angle, explosive light, speed lines, dramatic sky, ${S}`,
        weight: 1.2,
      },
      {
        title: 'Resolusi',
        shot: 'wide',
        move: 'pull-out',
        id: 'Dan langit terbuka.',
        en: 'And the sky opens.',
        prompt: `peaceful wide shot after the battle, golden sky, anime film ending, soft light, ${S}`,
        weight: 1.1,
      },
    ],
  },
  {
    id: 'drama',
    name: 'Drama Pendek',
    blurb: 'Cerita kecil yang tinggal lama.',
    mood: 'calm',
    beats: [
      {
        title: 'Awal',
        shot: 'wide',
        move: 'static',
        id: 'Semua dimulai dari hal kecil.',
        en: 'It always starts small.',
        prompt: `quiet wide shot of an everyday room, story about ${S}, soft window light, cinematic drama still`,
        weight: 1.1,
      },
      {
        title: 'Perubahan',
        shot: 'close',
        move: 'push-in',
        id: 'Satu kalimat, dan semuanya bergeser.',
        en: 'One sentence, and everything tilts.',
        prompt: `close-up of a face receiving difficult news, shallow focus, muted palette, ${S}`,
        weight: 1,
      },
      {
        title: 'Konflik',
        shot: 'medium',
        move: 'pan-right',
        id: 'Tidak ada yang bilang mudah.',
        en: 'No one said it would be easy.',
        prompt: `two people in tense conversation across a table, cinematic drama, negative space, ${S}`,
        weight: 1,
      },
      {
        title: 'Hening',
        shot: 'close',
        move: 'static',
        id: 'Yang tak sempat diucapkan.',
        en: 'What we never said.',
        prompt: `silent close-up, tears held back, soft practical light, intimate drama cinematography, ${S}`,
        weight: 1.1,
      },
      {
        title: 'Pilihan',
        shot: 'medium',
        move: 'push-in',
        id: 'Pilih.',
        en: 'Choose.',
        prompt: `decisive moment at a doorway, dramatic side light, cinematic still, ${S}`,
        weight: 0.9,
      },
      {
        title: 'Pulang',
        shot: 'wide',
        move: 'pull-out',
        id: 'Pulang, dengan cara yang berbeda.',
        en: 'Home, differently.',
        prompt: `wide final shot, lone figure walking home at dawn, warm haze, emotional cinema, ${S}`,
        weight: 1.2,
      },
    ],
  },
  {
    id: 'travel',
    name: 'Travel',
    blurb: 'Postcard bergerak untuk tempat yang belum kamu datangi.',
    mood: 'warm',
    beats: [
      {
        title: 'Kedatangan',
        shot: 'wide',
        move: 'push-in',
        id: 'Koper turun. Dunia meluas.',
        en: 'Bags down. The world widens.',
        prompt: `arrival wide shot of ${S}, morning light, travel cinematography, sense of scale`,
        weight: 1,
      },
      {
        title: 'Jelajah',
        shot: 'wide',
        move: 'pan-right',
        id: 'Tidak ada peta yang cukup.',
        en: 'No map is enough.',
        prompt: `sweeping travel landscape of ${S}, golden light, drone perspective, rich detail`,
        weight: 1.1,
      },
      {
        title: 'Detail',
        shot: 'macro',
        move: 'pan-left',
        id: 'Hal kecil yang tinggal lama.',
        en: 'Small things that stay.',
        prompt: `macro travel detail, local texture and craft, ${S}, warm natural light`,
        weight: 0.9,
      },
      {
        title: 'Golden hour',
        shot: 'wide',
        move: 'tilt-up',
        id: 'Cahaya yang tidak menunggu.',
        en: "Light that won't wait.",
        prompt: `golden hour travel scene, long shadows, lens flare, cinematic landscape, ${S}`,
        weight: 1.2,
      },
      {
        title: 'Orang',
        shot: 'medium',
        move: 'static',
        id: 'Yang membuat tempat ini hidup.',
        en: 'The ones who make it alive.',
        prompt: `candid portrait of a local person, documentary travel photography, warm smile, ${S}`,
        weight: 1,
      },
      {
        title: 'Pamit',
        shot: 'wide',
        move: 'pull-out',
        id: 'Sampai jumpa, bukan selamanya.',
        en: 'Until next time.',
        prompt: `farewell wide shot, road disappearing into mountains, dusk, travel film ending, ${S}`,
        weight: 1.1,
      },
    ],
  },
  {
    id: 'food',
    name: 'Kuliner',
    blurb: 'Rasa yang bisa dilihat sebelum dicicipi.',
    mood: 'warm',
    beats: [
      {
        title: 'Bahan',
        shot: 'macro',
        move: 'push-in',
        id: 'Semua mulai dari bahan yang jujur.',
        en: 'It starts with honest ingredients.',
        prompt: `macro shot of fresh ingredients for ${S}, water droplets, rustic wood, warm side light`,
        weight: 1,
      },
      {
        title: 'Sizzle',
        shot: 'close',
        move: 'pan-right',
        id: 'Dengar suaranya.',
        en: 'Listen to it.',
        prompt: `sizzling pan close-up, steam and oil, dramatic light, food cinematography, ${S}`,
        weight: 0.9,
      },
      {
        title: 'Tangan',
        shot: 'medium',
        move: 'push-in',
        id: 'Tangan yang tahu caranya.',
        en: 'Hands that know.',
        prompt: `chef hands plating ${S}, precise motion, warm kitchen light, shallow depth of field`,
        weight: 1,
      },
      {
        title: 'Plating',
        shot: 'close',
        move: 'tilt-up',
        id: 'Hampir terlalu indah.',
        en: 'Almost too beautiful.',
        prompt: `beautiful plated dish of ${S}, overhead hero shot, steam, dark table, fine dining`,
        weight: 1.1,
      },
      {
        title: 'Rasa',
        shot: 'macro',
        move: 'static',
        id: 'Satu suapan, semua jawaban.',
        en: 'One bite, all the answers.',
        prompt: `extreme close-up of a bite of ${S}, glossy texture, appetite appeal, food commercial`,
        weight: 0.9,
      },
      {
        title: 'Meja',
        shot: 'wide',
        move: 'pull-out',
        id: 'Untuk dimakan bersama.',
        en: 'Made to be shared.',
        prompt: `wide warm table scene with ${S}, friends sharing food, golden light, lifestyle food film`,
        weight: 1.1,
      },
    ],
  },
  {
    id: 'explainer',
    name: 'Explainer',
    blurb: 'Ide rumit, dijelaskan dengan jernih.',
    mood: 'calm',
    beats: [
      {
        title: 'Pertanyaan',
        shot: 'medium',
        move: 'push-in',
        id: 'Kenapa ini penting?',
        en: 'Why does this matter?',
        prompt: `clean conceptual visual explaining ${S}, minimal set, soft light, editorial design`,
        weight: 1,
      },
      {
        title: 'Konteks',
        shot: 'wide',
        move: 'pan-right',
        id: 'Mari mulai dari awal.',
        en: "Let's start at the beginning.",
        prompt: `wide abstract landscape of ideas about ${S}, layered shapes, calm palette, 3D illustration`,
        weight: 1,
      },
      {
        title: 'Insight',
        shot: 'close',
        move: 'push-in',
        id: 'Ternyata sesederhana ini.',
        en: "It's simpler than it looks.",
        prompt: `single clear object representing ${S}, studio lighting, minimal composition, conceptual still life`,
        weight: 1,
      },
      {
        title: 'Bukti',
        shot: 'medium',
        move: 'static',
        id: 'Buktinya ada di sini.',
        en: 'The proof is here.',
        prompt: `data visualization and proof for ${S}, elegant charts, dark background, glowing accents`,
        weight: 1,
      },
      {
        title: 'Penerapan',
        shot: 'medium',
        move: 'pan-left',
        id: 'Sekarang giliranmu.',
        en: "Now it's your turn.",
        prompt: `person using ${S} in a bright modern space, natural light, optimistic, editorial photography`,
        weight: 1,
      },
      {
        title: 'Ringkasan',
        shot: 'wide',
        move: 'pull-out',
        id: 'Satu hal untuk dibawa pulang.',
        en: 'One thing to take home.',
        prompt: `minimal final frame, one symbolic object for ${S}, lots of negative space, soft gradient`,
        weight: 1.1,
      },
    ],
  },
  {
    id: 'fashion',
    name: 'Fashion',
    blurb: 'Tekstur, siluet, dan sikap.',
    mood: 'dark',
    beats: [
      {
        title: 'Tekstur',
        shot: 'macro',
        move: 'pan-right',
        id: 'Detail tidak pernah bohong.',
        en: 'Detail never lies.',
        prompt: `macro fabric texture of ${S}, dramatic light, high fashion editorial, rich detail`,
        weight: 1,
      },
      {
        title: 'Siluet',
        shot: 'wide',
        move: 'push-in',
        id: 'Sebelum wajah, bentuk berbicara.',
        en: 'Before the face, the silhouette speaks.',
        prompt: `full body silhouette in ${S}, hard studio light, smoke, high fashion campaign`,
        weight: 1,
      },
      {
        title: 'Gerak',
        shot: 'medium',
        move: 'pan-left',
        id: 'Jalan adalah panggung.',
        en: 'The street is a runway.',
        prompt: `model walking through a city street in ${S}, motion blur, street style editorial`,
        weight: 1,
      },
      {
        title: 'Sikap',
        shot: 'close',
        move: 'push-in',
        id: 'Bukan untuk semua orang.',
        en: 'Not for everyone.',
        prompt: `close-up portrait, confident expression, ${S}, dramatic beauty lighting, fashion film`,
        weight: 0.9,
      },
      {
        title: 'Terang',
        shot: 'wide',
        move: 'tilt-up',
        id: 'Saat lampu menyala.',
        en: 'When the light hits.',
        prompt: `runway moment, strobe lights, ${S}, high contrast, fashion week atmosphere`,
        weight: 1.1,
      },
      {
        title: 'Identitas',
        shot: 'medium',
        move: 'static',
        id: 'Ini kamu.',
        en: 'This is you.',
        prompt: `final fashion portrait, direct gaze, ${S}, minimal backdrop, iconic campaign image`,
        weight: 1,
      },
    ],
  },
  {
    id: 'tech',
    name: 'Tech & Startup',
    blurb: 'Produk digital yang terasa manusiawi.',
    mood: 'dark',
    beats: [
      {
        title: 'Masalah',
        shot: 'close',
        move: 'push-in',
        id: 'Cara lama sudah selesai.',
        en: 'The old way is over.',
        prompt: `close-up of frustrated hands using an outdated interface, ${S}, moody office light, tech film`,
        weight: 1,
      },
      {
        title: 'Ungkap',
        shot: 'wide',
        move: 'pull-out',
        id: 'Ini yang baru.',
        en: "Here's what's next.",
        prompt: `sleek product reveal of ${S}, dark studio, volumetric light, futuristic tech campaign`,
        weight: 1.1,
      },
      {
        title: 'Antarmuka',
        shot: 'close',
        move: 'pan-right',
        id: 'Sesederhana satu sentuhan.',
        en: 'One touch simple.',
        prompt: `elegant UI of ${S} on a device, glowing interface, shallow depth of field, product film`,
        weight: 1,
      },
      {
        title: 'Manfaat',
        shot: 'medium',
        move: 'static',
        id: 'Waktu kembali jadi milikmu.',
        en: 'Time is yours again.',
        prompt: `person relaxed while ${S} works in the background, warm modern space, human tech story`,
        weight: 1,
      },
      {
        title: 'Masa depan',
        shot: 'wide',
        move: 'tilt-up',
        id: 'Besok dimulai sekarang.',
        en: 'Tomorrow starts now.',
        prompt: `futuristic wide shot of ${S}, city lights, optimistic sci-fi atmosphere, cinematic`,
        weight: 1.1,
      },
      {
        title: 'Ajakan',
        shot: 'medium',
        move: 'push-in',
        id: 'Coba sendiri.',
        en: 'Try it yourself.',
        prompt: `clean call-to-action frame for ${S}, bold light, premium tech advertising still`,
        weight: 1,
      },
    ],
  },
];

export const genreById = (id: GenreId): GenreDef =>
  GENRES.find((genre) => genre.id === id) ?? GENRES[0];

const ID_STOPWORDS = new Set([
  'yang', 'dan', 'untuk', 'dengan', 'dari', 'pada', 'adalah', 'ini', 'itu', 'sebuah', 'para', 'atau',
  'juga', 'akan', 'bisa', 'agar', 'dalam', 'tentang', 'secara', 'lebih', 'sangat', 'kami', 'kamu',
  'saya', 'kita', 'mereka', 'the', 'and', 'for', 'with', 'about', 'that', 'this', 'from', 'into',
]);

const EN_STOPWORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'for', 'with', 'about', 'of', 'to', 'in', 'on', 'that', 'this',
  'is', 'are', 'be', 'video', 'film', 'create', 'make', 'generate',
]);

const detectLang = (text: string): Lang => {
  const words = text.toLowerCase().match(/[a-zà-ÿ]+/g) ?? [];
  const idHits = words.filter((w) => ID_STOPWORDS.has(w)).length;
  const enHits = words.filter((w) => EN_STOPWORDS.has(w)).length;
  const idMarkers = /(yang|untuk|dengan|tentang|buat|iklan|dan|dari|di|ke|ini|itu)/i.test(text);
  if (idMarkers && idHits >= enHits) return 'id';
  return enHits > idHits ? 'en' : 'id';
};

const GENRE_KEYWORDS: Record<GenreId, string[]> = {
  product: ['iklan', 'produk', 'product', 'brand', 'promo', 'launch', 'kampanye', 'campaign', 'jual', 'kopi', 'parfum', 'skincare', 'sneaker', 'sepatu', 'tas', 'minuman', 'kosmetik'],
  music: ['musik', 'music', 'lagu', 'song', 'mv', 'beat', 'dj', 'konser', 'concert', 'band', 'album'],
  anime: ['anime', 'manga', 'kartun', 'cartoon', 'shonen', 'waifu', 'mecha', 'ghibli'],
  drama: ['drama', 'cerita', 'story', 'film pendek', 'short film', 'kisah', 'sedih', 'cinta', 'romance', 'rindu'],
  travel: ['travel', 'jalan-jalan', 'wisata', 'pantai', 'gunung', 'liburan', 'trip', 'destinasi', 'destination', 'bali', 'explore'],
  food: ['makanan', 'food', 'kuliner', 'resep', 'recipe', 'resto', 'restoran', 'kue', 'cake', 'chef', 'camilan', 'nasi', 'sate', 'rendang'],
  explainer: ['jelaskan', 'explainer', 'edukasi', 'education', 'tutorial', 'cara', 'how to', 'sains', 'science', 'penjelasan', 'kelas'],
  fashion: ['fashion', 'outfit', 'streetwear', 'model', 'runway', 'busana', 'pakaian', 'lookbook', 'style'],
  tech: ['tech', 'teknologi', 'aplikasi', 'app', 'startup', 'saas', 'gadget', 'ai', 'robot', 'software', 'digital', 'platform'],
};

const detectGenre = (text: string, style: StyleId): GenreId => {
  const lower = ` ${text.toLowerCase()} `;
  let best: GenreId = style === 'anime' ? 'anime' : 'drama';
  let bestScore = 0;
  (Object.keys(GENRE_KEYWORDS) as GenreId[]).forEach((genre) => {
    const score = GENRE_KEYWORDS[genre].reduce(
      (sum, keyword) => sum + (lower.includes(keyword) ? keyword.length : 0),
      0,
    );
    if (score > bestScore) {
      best = genre;
      bestScore = score;
    }
  });
  if (bestScore === 0) {
    if (style === 'anime' || style === 'miyazaki') return 'anime';
    if (style === 'vapor') return 'music';
    if (style === 'docu') return 'travel';
  }
  return best;
};

const SUBJECT_HINTS: Array<[RegExp, string]> = [
  [/kopi susu/, 'kopi susu'],
  [/kopi/, 'kopi'],
  [/parfum/, 'parfum'],
  [/skincare/, 'skincare'],
  [/sneaker|sepatu/, 'sepatu'],
  [/sate/, 'sate ayam'],
  [/rendang/, 'rendang'],
  [/nasi/, 'nasi'],
  [/kue|cake/, 'kue'],
  [/bali/, 'Bali'],
  [/pantai/, 'pantai'],
  [/gunung/, 'gunung'],
  [/rumah/, 'rumah'],
  [/kota/, 'kota'],
  [/anime/, 'anime'],
  [/musik|lagu/, 'musik'],
  [/drama/, 'drama'],
  [/fashion|outfit|baju/, 'fashion'],
  [/aplikasi|teknologi|startup|digital/, 'teknologi'],
  [/sahabat/, 'sahabat'],
  [/keluarga/, 'keluarga'],
  [/cinta/, 'cinta'],
  [/makanan|kuliner/, 'kuliner'],
];

const STOCK_HINTS: Array<[RegExp, string]> = [
  [/kopi/, 'latte art'],
  [/\bteh\b/, 'tea cup'],
  [/sate/, 'sate ayam'],
  [/rendang/, 'rendang'],
  [/nasi/, 'rice dish'],
  [/kue|cake/, 'cake'],
  [/makanan|kuliner|food/, 'food dish'],
  [/bali/, 'Bali rice terrace'],
  [/pantai|beach/, 'beach'],
  [/gunung|mountain/, 'mountain landscape'],
  [/hutan|forest/, 'forest'],
  [/sawah|rice field/, 'rice field'],
  [/laut|ocean/, 'ocean'],
  [/kota|city/, 'city street'],
  [/malam|night/, 'night city'],
  [/hujan|rain/, 'rain street'],
  [/senja|sunset|matahari/, 'sunset'],
  [/bunga|flower/, 'flowers'],
  [/rumah|home|house/, 'Joglo house'],
  [/anime|manga/, 'anime illustration'],
  [/musik|lagu|konser|band|music/, 'concert stage'],
  [/fashion|baju|outfit|model/, 'fashion model'],
  [/parfum/, 'perfume bottle'],
  [/skincare/, 'skincare product'],
  [/sepatu|sneaker/, 'sneakers'],
  [/teknologi|aplikasi|startup|tech|digital/, 'technology'],
  [/robot/, 'robot'],
  [/kucing|anjing|cat|dog|hewan/, 'animal'],
  [/keluarga|family/, 'family'],
  [/sahabat|friend/, 'friends'],
  [/cinta|romance|love/, 'romantic couple'],
  [/mobil|car/, 'car'],
  [/motor|motorcycle/, 'motorcycle'],
];

const findSubjectHint = (brief: string): string | null => {
  const lower = brief.toLowerCase();
  for (const [pattern, label] of SUBJECT_HINTS) {
    if (pattern.test(lower)) return label;
  }
  return null;
};

const STYLIZED_STYLES: StyleId[] = ['anime', 'pixar', 'wes', 'miyazaki', 'shinkai', 'vapor'];

export const extractStockSubject = (brief: string, styleId: StyleId, genre: GenreId): string => {
  if (STYLIZED_STYLES.includes(styleId)) return STYLE_STOCK[styleId];
  const lower = brief.toLowerCase();
  for (const [pattern, label] of STOCK_HINTS) {
    if (pattern.test(lower)) return label;
  }
  return GENRE_STOCK[genre];
};

const cleanSubject = (brief: string, lang: Lang): string => {
  let text = brief.trim().replace(/\s+/g, ' ');
  text = text.replace(
    /^(tolong|please)?\s*(buatkan|buat|bikin|create|make|generate|rancang)\s+(saya|aku|me)?\s*(sebuah|a|an)?\s*(video|film|iklan|konten|klip|short|reel|ad)?\s*/i,
    '',
  );
  text = text.replace(/\b\d+\s*(detik|menit|second|seconds|sec|s)\b/gi, ' ');
  text = text.replace(
    /^(iklan produk|iklan|video|film pendek|film|konten|klip|short film|short|reel|ad|brand film|music video|drama pendek|travel film)\b[\s:–-]*/i,
    '',
  );
  const about = text.match(/\b(tentang|soal|mengenai|untuk|about|for)\b\s+(.+)/i);
  if (about) text = about[2];
  text = text.split(/[.;\n]/)[0].trim();
  const cut = text.match(
    /^(.{0,80}?)\s+(dari|dengan|untuk|yang|di|ke|pada|agar|supaya|biar|sebelum|setelah|sampai|dalam)\s+/i,
  );
  if (cut) {
    const head = cut[1].trim();
    if (head.split(/\s+/).length >= 2) text = head;
  }
  let words = text.split(/\s+/).filter(Boolean);
  words = words.filter((word) => !ID_STOPWORDS.has(word.toLowerCase()));
  if (words.length > 4) words = words.slice(0, 4);
  text = words.join(' ').replace(/[,:!?]+$/g, '');
  if (!text) return lang === 'id' ? 'idenya' : 'your idea';
  return text;
};

const titleCase = (text: string): string => {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const lowerFirst = (text: string): string => {
  if (!text) return text;
  const first = text.slice(0, 1);
  if (first === first.toUpperCase() && first === first.toLowerCase()) return text;
  return first.toLowerCase() + text.slice(1);
};

const makeId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const randomSeed = (): number => Math.floor(Math.random() * 900000) + 100000;

export interface PlanOptions {
  brief: string;
  styleId: StyleId;
  aspect: Aspect;
  target: number;
  mood?: Mood;
  genre?: GenreId;
  lang?: Lang;
  seedBase?: number;
}

export function planProject(options: PlanOptions): Project {
  const brief = options.brief.trim() || 'sebuah cerita yang belum diceritakan';
  const lang = options.lang ?? detectLang(brief);
  const genreId = options.genre ?? detectGenre(brief, options.styleId);
  const genre = genreById(genreId);
  const style = styleById(options.styleId);
  const subject = lowerFirst(findSubjectHint(brief) ?? cleanSubject(brief, lang));
  const subjectSentence = titleCase(subject);
  const stockBase = extractStockSubject(brief, options.styleId, genreId);

  const sceneCount = options.target <= 18 ? 4 : 6;
  const beats = genre.beats;
  const selected = sceneCount >= beats.length ? beats : pickEvenly(beats, sceneCount);

  const weights = selected.map((beat) => beat.weight);
  const weightSum = weights.reduce((a, b) => a + b, 0);
  const durations = weights.map((weight) =>
    Math.max(2.6, Math.round(((options.target * weight) / weightSum) * 10) / 10),
  );

  const seedBase = options.seedBase ?? randomSeed();
  const scenes: Scene[] = selected.map((beat, index) => {
    const caption = lang === 'en' ? beat.en : beat.id;
    return {
      id: makeId(),
      title: beat.title,
      caption: fillSubject(caption, subjectSentence),
      prompt: `${fillSubject(beat.prompt, subject)}, ${style.prompt}, ${SAFE_PROMPT}, no text, no watermark, no logo`,
      duration: durations[index],
      shot: beat.shot,
      move: beat.move,
      seed: seedBase + index * 137,
      imageStatus: 'idle',
      stockQuery: stockBase,
    };
  });

  const projectName =
    subjectSentence.length > 42 ? `${subjectSentence.slice(0, 42).trim()}…` : subjectSentence;

  return {
    id: makeId(),
    name: titleCase(projectName),
    brief,
    genre: genreId,
    styleId: options.styleId,
    aspect: options.aspect,
    mood: options.mood ?? genre.mood,
    lang,
    target: options.target,
    seedBase,
    scenes,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

function pickEvenly<T>(items: T[], count: number): T[] {
  if (count >= items.length) return items;
  const result: T[] = [];
  for (let i = 0; i < count; i += 1) {
    const index = Math.round((i * (items.length - 1)) / (count - 1));
    result.push(items[index]);
  }
  return Array.from(new Set(result));
}

function fillSubject(template: string, subject: string): string {
  return template.replaceAll('{subject}', subject);
}

export function regenerateScene(scene: Scene): Scene {
  return {
    ...scene,
    seed: randomSeed(),
    uploadUrl: undefined,
    uploadId: undefined,
    imageUrl: undefined,
    imageStatus: 'idle',
  };
}
