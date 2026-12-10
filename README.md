# Lumora Studio

**Studio film gratis yang berjalan di browser.** Tulis satu brief, lalu dapatkan storyboard enam adegan, caption, visual Wikimedia Commons, musik generatif, dan ekspor video WebM — tanpa login, kredit, atau API key di browser.

Lumora adalah pendekatan terbuka ala [Flova.ai](https://www.flova.ai/): brief → storyboard → aset → final cut, semuanya di satu ruang kerja. Videonya direkam langsung dari canvas perangkatmu, bukan dari server render.

![Lumora Studio](docs/landing.png)

## Fitur

- **Director Claude (opsional)** — bila server dikonfigurasi dengan `ANTHROPIC_API_KEY`, Claude menyusun judul, caption, arahan visual, dan kueri arsip dari brief, lalu memperhalusnya saat kamu mengedit lewat brief.
- **Director lokal** — tanpa key, director engine lokal tetap membuat storyboard dan menerapkan perintah seperti `ganti gaya ke sinematik`, `9:16`, `4 adegan`, `lebih pendek`, atau `ganti judul jadi Malam Kopi`.
- **Inspector bertab** — Visual, Teks, Gerak, dan Proyek. Ubah caption, durasi, shot, gerak kamera, arahan visual, urutan, duplikasi, hapus, dan unggah visual sendiri.
- **Visual arsip terbuka** — foto dan ilustrasi dari Wikimedia Commons, diranking berdasarkan relevansi, rasio, dan resolusi, lengkap dengan kredit di inspector. Tidak ada generator gambar AI dan tidak ada watermark layanan.- **Skor generatif** — musik disintesis dengan Web Audio API mengikuti mood proyek (hangat, epik, ceria, gelap, tenang).
- **Ekspor video** — render 720p atau 1080p, 16:9 / 9:16 / 1:1, WebM dengan MediaRecorder dan metadata durasi yang benar. Tanpa watermark.
- **Penyimpanan lokal** — proyek dan skill tersimpan di localStorage; unggahan visual di IndexedDB. Tidak ada akun dan tidak ada cloud.
- **Responsif** — layout desktop tiga panel dan tab Agen / Pratinjau / Cerita / Adegan di ponsel.

![Studio](docs/studio.png)

## Menjalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:12000`. Vite menjalankan aplikasi sekaligus route `/api/agent` di origin yang sama.

Untuk build produksi:

```bash
npm run build
npm start
```

`server.mjs` menyajikan `dist/` dan menangani `/api/agent`.

### Mengaktifkan Claude

Claude hanya dipanggil dari server; key tidak pernah masuk ke bundle browser.

```bash
export ANTHROPIC_API_KEY="sk-ant-..."
# opsional, default: claude-sonnet-4-20250514
export ANTHROPIC_MODEL="claude-sonnet-4-20250514"
# opsional, untuk gateway yang kompatibel dengan Anthropic
export ANTHROPIC_BASE_URL="https://api.anthropic.com"
npm start
```

Tanpa `ANTHROPIC_API_KEY`, aplikasi tetap berjalan penuh memakai agen lokal. Panel director menampilkan status **Director lokal · tanpa API key**. Proxy membatasi 20 permintaan per 10 menit per alamat IP agar key server tidak disalahgunakan.

### Hosting statis

Di GitHub Pages atau hosting statis lain, route `/api/agent` tidak tersedia. Aplikasi tetap berjalan dengan agen lokal dan visual Wikimedia Commons. Untuk memakai Claude, jalankan `server.mjs` di Node atau letakkan route `/api/agent` di serverless function.

## Cara kerja

```
Brief
  └─ director.ts        genre, gaya, jumlah adegan, caption, prompt (fallback lokal)
       ├─ claude.ts     POST /api/agent → Claude menyusun / memperhalus teks
       └─ images.ts     Wikimedia Commons (stok + kredit)
            └─ render.ts    canvas: cover, Ken Burns, grade, grain, caption, letterbox
                 ├─ Player.tsx    pratinjau real-time + Web Audio
                 └─ recorder.ts   MediaRecorder → WebM → fix durasi
```

| Bagian | Berkas |
| --- | --- |
| Agen lokal & perencanaan | `src/lib/director.ts`, `src/lib/agent.ts` |
| Klien Claude | `src/lib/claude.ts` |
| Proxy Claude | `agent-proxy.mjs`, `server.mjs`, `vite.config.ts` |
| Visual | `src/lib/images.ts`, `src/lib/useSceneImages.ts` |
| Shell studio | `src/components/Studio.tsx`, `src/components/Inspector.tsx` |
| Render | `src/lib/render.ts` |
| Musik | `src/lib/audio.ts` |
| Ekspor | `src/lib/recorder.ts` |
| Penyimpanan | `src/lib/storage.ts` |
| UI | `src/components/`, `src/styles/` |

## Kredit & lisensi

- Foto: [Wikimedia Commons](https://commons.wikimedia.org/). Lisensi dan kredit setiap foto ditampilkan di panel Adegan.
- Agen: [Claude](https://www.anthropic.com/claude) dari Anthropic, opsional dan hanya lewat server.
- Font: Instrument Serif, Schibsted Grotesk, IBM Plex Mono (Google Fonts).
- Kode: [MIT](LICENSE).

Lumora tidak berafiliasi dengan Flova.ai atau Anthropic. Proyek ini dibuat sebagai eksplorasi studio film yang sepenuhnya gratis dan terbuka.
