# Lumora Studio

**Agen film AI gratis yang berjalan di browser.** Tulis satu brief, lalu dapatkan storyboard enam adegan, visual, musik generatif, dan ekspor video WebM — tanpa login, kredit, atau API key.

Lumora adalah pendekatan terbuka ala [Flova.ai](https://www.flova.ai/): brief → storyboard → aset → final cut, semuanya di satu ruang kerja. Videonya direkam langsung dari canvas perangkatmu, bukan dari server render.

![Lumora Studio](docs/landing.png)

## Fitur

- **Agen sutradara** — membaca brief berbahasa Indonesia atau Inggris, mendeteksi genre, memilih gaya visual, lalu menulis enam adegan dengan caption dan prompt sinematik.
- **Agen yang bisa diedit lewat obrolan** — setelah storyboard jadi, tulis `ganti gaya ke anime`, `9:16`, `4 adegan`, `lebih pendek`, atau `ganti judul jadi Malam Kopi`. Agen menerapkan perubahan ke proyek yang sedang terbuka.
- **Storyboard editor** — ubah caption, durasi, shot, gerak kamera, prompt, urutan, duplikasi, hapus, dan unggah visual sendiri.
- **Visual gratis** — arsip terbuka Wikimedia Commons tampil lebih dulu, jadi film langsung bisa diputar. Gaya ilustrasi (anime, Pixar, Wes Anderson, Miyazaki, Shinkai, vaporwave) lalu ditingkatkan ke gambar AI FLUX gratis satu per satu di latar belakang.
- **Skor generatif** — musik disintesis dengan Web Audio API mengikuti mood proyek (hangat, epik, ceria, gelap, tenang).
- **Ekspor video** — render 720p atau 1080p, 16:9 / 9:16 / 1:1, WebM dengan MediaRecorder dan metadata durasi yang benar. Tanpa watermark.
- **Penyimpanan lokal** — proyek dan skill tersimpan di IndexedDB perangkat. Tidak ada akun dan tidak ada cloud.
- **Responsif** — layout desktop tiga panel dan tab Agen / Pratinjau / Cerita / Adegan di ponsel.

![Studio](docs/studio.png)

## Menjalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:12000`. Vite menjalankan aplikasi sekaligus proxy AI di origin yang sama.

Untuk build produksi:

```bash
npm run build
npm start
```

`server.mjs` menyajikan `dist/` dan meneruskan `/api/ai-image` ke Pollinations. Buka `http://localhost:12000`.

### Catatan tentang proxy AI

Browser diblokir oleh endpoint gambar Pollinations (HTTP 403) ketika dipanggil langsung dengan header `Origin`. Karena itu `ai-proxy.mjs` meneruskan permintaan dari server tanpa header tersebut. Di hosting statis murni (misalnya GitHub Pages), route `/api/ai-image` tidak tersedia: aplikasi tetap berjalan penuh dengan arsip Wikimedia Commons, tetapi upgrade AI tidak aktif.

Kuota gratis Pollinations kira-kira satu gambar per 45 detik per alamat IP. Lumora mengantre upgrade AI agar tetap dalam batas itu; visual arsip tetap tampil selama menunggu.

## Cara kerja

```
Brief
  └─ director.ts        genre, gaya, 6 adegan, caption, prompt
       └─ images.ts     Wikimedia Commons (instan) + FLUX via /api/ai-image
            └─ render.ts    canvas: cover, Ken Burns, grade, grain, caption, letterbox
                 ├─ Player.tsx    pratinjau real-time + Web Audio
                 └─ recorder.ts   MediaRecorder → WebM → fix durasi
```

| Bagian | Berkas |
| --- | --- |
| Agen & perencanaan | `src/lib/director.ts`, `src/lib/agent.ts` |
| Visual | `src/lib/images.ts`, `src/lib/useSceneImages.ts` |
| Render | `src/lib/render.ts` |
| Musik | `src/lib/audio.ts` |
| Ekspor | `src/lib/recorder.ts` |
| Penyimpanan | `src/lib/storage.ts` |
| Proxy AI | `ai-proxy.mjs`, `server.mjs`, `vite.config.ts` |
| UI | `src/components/`, `src/styles/` |

## Kredit & lisensi

- Foto: [Wikimedia Commons](https://commons.wikimedia.org/). Lisensi dan kredit setiap foto ditampilkan di panel Adegan.
- Gambar AI: [Pollinations](https://pollinations.ai/) (FLUX, tier gratis). Watermark layanan dipangkas dari frame yang dirender.
- Font: Instrument Serif, Schibsted Grotesk, IBM Plex Mono (Google Fonts).
- Kode: [MIT](LICENSE).

Lumora tidak berafiliasi dengan Flova.ai. Proyek ini dibuat sebagai eksplorasi agen film yang sepenuhnya gratis dan terbuka.
