<div align="center">

<img src="public/media/images/mascot/vegi-01-greet.png" alt="Maskot Vegi - VegiWash" width="170" />

# VegiWash · WashOps IoT

**Platform kontrol dan monitoring pencucian, sterilisasi UV-C, dan pengeringan sayuran berbasis Next.js App Router, Neon PostgreSQL, dan ESP32 dengan tampilan Material You Expressive.**

<p>
  <img src="https://img.shields.io/badge/Next.js_15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Neon_Postgres-00E599?style=for-the-badge&logo=postgresql&logoColor=002A1D" alt="Neon PostgreSQL" />
  <img src="https://img.shields.io/badge/Vercel_Ready-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" />
</p>
<p>
  <img src="https://img.shields.io/badge/GSAP_+_ScrollTrigger-88CE02?style=for-the-badge&logo=greensock&logoColor=0B1410" alt="GSAP" />
  <img src="https://img.shields.io/badge/Motion_React-FFF312?style=for-the-badge&logo=framer&logoColor=0B1410" alt="Motion" />
  <img src="https://img.shields.io/badge/Lenis_Smooth_Scroll-126E43?style=for-the-badge&logo=leaflet&logoColor=white" alt="Lenis" />
  <img src="https://img.shields.io/badge/Material_You-126E43?style=for-the-badge&logo=materialdesign&logoColor=white" alt="Material You" />
  <img src="https://img.shields.io/badge/ESP32_IoT-E7352C?style=for-the-badge&logo=espressif&logoColor=white" alt="ESP32" />
  <img src="https://img.shields.io/badge/Gemini_2.5_Flash-4285F4?style=for-the-badge&logo=googlegemini&logoColor=white" alt="Gemini AI" />
</p>

</div>

---

## Ringkasan Proyek

**VegiWash** dibangun ulang sepenuhnya ke dalam **Next.js App Router Full-Stack** yang terhubung langsung ke **Neon Serverless PostgreSQL** agar siap deploy satu klik di **Vercel** tanpa memisahkan backend terpisah. Aplikasi ini dirancang dengan gaya **Material 3 Expressive (Material You)** dalam palet hijau botani dan biru air (mendukung mode terang dan gelap penuh), ditemani maskot interaktif **Vegi**, animasi judul per kata menggunakan **GSAP + ScrollTrigger**, transisi pegas **Motion**, serta guliran halus **Lenis**.

---

## Fitur Utama

- **Ruang Kendali Langsung (`/dashboard`)**: Gauge pH air, kekeruhan turbidity (NTU), dan skor kebersihan visual dengan sparkline tren 24 pembacaan terakhir, waveform aktivitas langsung, serta ticker status.
- **Otomasi 4 Tahap Pipeline**: Transisi terkoordinasi dari **Pencucian** (Motor DC + Nozzle) -> **Sterilisasi UV-C** (Servo SG90 + Konveyor + Lampu UV-C) -> **Pengeringan** (Blower PWM) -> **Siap Kemas**, lengkap dengan proteksi **Auto-Stop** saat kekeruhan melewati ambang batas.
- **Antarmuka Material You Adaptif**: Navbar menyusut otomatis menjadi floating pill saat digulir, tombol tema Terang/Gelap/Sistem dengan kontras WCAG AA, dan responsif penuh hingga layar ponsel (`375px`).
- **Inspeksi Kebersihan Kamera**: Unggah foto dari ESP32-CAM atau ponsel untuk penilaian kebersihan 0 hingga 100 via **Gemini 2.5 Flash** (otomatis menyediakan pratinjau heuristik lokal berlabel jujur bila `GEMINI_API_KEY` belum diisi).
- **Riwayat Sesi & Ekspor CSV (`/history`)**: Grafik tren jangka panjang 200 pembacaan terakhir, arsip kartu sesi pencucian dari Neon PostgreSQL, dan ekspor laporan CSV satu klik.
- **Integrasi Hardware ESP32 & LCD 20x4 (`/arduino`)**: Kode siap salin untuk `esp32_firmware.ino`, `lcd_display.ino`, dan `simulator.py` dengan URL server otomatis serta tombol salin JWT operator.
- **PWA Push Notifications (`/settings`)**: Dukungan Web Push berbasis VAPID dengan sistem cooldown otomatis (60 hingga 180 detik) untuk mencegah spam notifikasi.
- **Simulator Serverless-Native**: Bila perangkat ESP32 fisik belum aktif, server menghasilkan telemetri fisika yang terikat ke status motor dan nozzle Anda secara otomatis ke Neon Postgres (dengan penanda jujur `SIMULATOR` vs `ESP32 LIVE`).

---

## Struktur Folder Media (Terpisah & Rapi)

Seluruh aset media dipisah jelas antara **video** dan **gambar** di bawah `public/media/`:

```text
public/media/
├── videos/                                              # Khusus video (berurutan Part 1 - 3)
│   ├── Part-1-Intro-VegiWash.mp4
│   ├── Part-2-Pipeline-4-Tahap-Otomasi.mp4
│   └── Part-3-ESP32-LCD-Inspeksi-Visual.mp4
└── images/                                              # Khusus gambar (per kategori)
    ├── mascot/                                          # Maskot Vegi PNG transparan
    │   ├── vegi-01-greet.png
    │   ├── vegi-02-monitor.png
    │   └── vegi-03-harvest.png
    ├── thumbnails/                                      # Thumbnail / poster khusus video
    │   ├── Part-1-Intro-VegiWash.jpg
    │   ├── Part-2-Pipeline-4-Tahap-Otomasi.jpg
    │   └── Part-3-ESP32-LCD-Inspeksi-Visual.jpg
    └── showcase/                                        # Gambar promosi siap upload
        ├── landscape/                                   # 1920x1080 (GitHub, YouTube, LinkedIn)
        │   ├── 00-VegiWash-Hero-Showcase-Landscape.png  # Poster utama 3-phone fan (apa itu VegiWash)
        │   ├── 01-VegiWash-Overview-Light-Landscape.png
        │   ├── 02-VegiWash-DarkMode-MaterialYou-Landscape.png
        │   ├── 03-VegiWash-Live-Dashboard-Console-Landscape.png
        │   └── 04-VegiWash-ESP32-Firmware-Landscape.png
        └── portrait/                                    # 1080x1920 9:16 (Instagram & TikTok)
            ├── 00-VegiWash-Hero-Showcase-Portrait-IG-TikTok.png  # Poster utama 3-phone fan (IG/TikTok)
            ├── 01-VegiWash-Intro-Portrait-IG-TikTok.png
            ├── 02-VegiWash-Live-Console-Portrait-IG-TikTok.png
            ├── 03-VegiWash-Riwayat-QC-Portrait-IG-TikTok.png
            └── 04-VegiWash-ESP32-Hardware-Portrait-IG-TikTok.png
```

---

## Galeri Showcase VegiWash

### Poster Utama VegiWash v2.0 (3-Phone Fan Showcase)

![VegiWash v2.0 Hero Showcase Landscape](public/media/images/showcase/landscape/00-VegiWash-Hero-Showcase-Landscape.png)

### Format Landscape (1920x1080 · Presentasi, GitHub, YouTube)

| Overview Light Mode | Dark Mode Material You |
|---|---|
| ![Overview Light](public/media/images/showcase/landscape/01-VegiWash-Overview-Light-Landscape.png) | ![Dark Mode](public/media/images/showcase/landscape/02-VegiWash-DarkMode-MaterialYou-Landscape.png) |
| **Live Dashboard Console** | **ESP32 Firmware & LCD 20x4** |
| ![Live Dashboard](public/media/images/showcase/landscape/03-VegiWash-Live-Dashboard-Console-Landscape.png) | ![ESP32 Firmware](public/media/images/showcase/landscape/04-VegiWash-ESP32-Firmware-Landscape.png) |

### Format Portrait (1080x1920 · Siap Upload Instagram & TikTok)

| 01 · Intro | 02 · Live Console Dark | 03 · Riwayat & CSV | 04 · ESP32 & LCD |
|---|---|---|---|
| ![IG 01](public/media/images/showcase/portrait/01-VegiWash-Intro-Portrait-IG-TikTok.png) | ![IG 02](public/media/images/showcase/portrait/02-VegiWash-Live-Console-Portrait-IG-TikTok.png) | ![IG 03](public/media/images/showcase/portrait/03-VegiWash-Riwayat-QC-Portrait-IG-TikTok.png) | ![IG 04](public/media/images/showcase/portrait/04-VegiWash-ESP32-Hardware-Portrait-IG-TikTok.png) |

---

## Video Perkenalan Bersama Maskot Vegi (Part 1 s.d. Part 3)

Tiga video perkenalan berurasi ~37 detik dengan narasi suara natural Bahasa Indonesia (`id-ID-GadisNeural`), musik latar, efek suara, dan maskot **Vegi** tersedia berurutan di `public/media/videos/` dan dapat langsung diputar di halaman utama (`/`):

| Urutan | Judul Video | Fokus Materi | Video & Naskah |
|--------|-------------|--------------|----------------|
| **Part 1** | **Intro VegiWash** | Tampilan Material You, navbar adaptif, telemetri real-time, mode terang & gelap | [`Part-1-Intro-VegiWash.mp4`](public/media/videos/Part-1-Intro-VegiWash.mp4) · [`share-copy.txt`](brag-output/Part-1-Intro-VegiWash/share-copy.txt) |
| **Part 2** | **Pipeline 4 Tahap Otomasi** | Pencucian motor DC, Auto-Stop turbidity, konveyor UV-C, dan blower pengering | [`Part-2-Pipeline-4-Tahap-Otomasi.mp4`](public/media/videos/Part-2-Pipeline-4-Tahap-Otomasi.mp4) · [`share-copy.txt`](brag-output/Part-2-Pipeline-4-Tahap-Otomasi/share-copy.txt) |
| **Part 3** | **ESP32, LCD & Inspeksi Visual** | Firmware ESP32, Neon Postgres, inspeksi kamera, dan ringkasan LCD I2C 20x4 | [`Part-3-ESP32-LCD-Inspeksi-Visual.mp4`](public/media/videos/Part-3-ESP32-LCD-Inspeksi-Visual.mp4) · [`share-copy.txt`](brag-output/Part-3-ESP32-LCD-Inspeksi-Visual/share-copy.txt) |

---

## Tech Stack Lengkap

| Lapisan | Teknologi | Peran |
|---------|-----------|-------|
| **Framework** | Next.js 15 (App Router) + React 19 + TypeScript | Full-stack SSR/CSR & Serverless API Routes, auto-detect di Vercel |
| **Database** | Neon Serverless PostgreSQL (`@neondatabase/serverless`) | Penyimpanan akun, telemetri sensor, kontrol aktuator, sesi, analisa, & push |
| **Desain & UI** | Tailwind CSS v4 + Material 3 Expressive + Phosphor Icons | Palet botani adaptif Light/Dark, radius bertingkat, aksesibilitas WCAG AA |
| **Animasi** | GSAP + ScrollTrigger + Motion (`motion/react`) + Lenis | Reveal judul per kata saat scroll, animasi pegas kartu, dan smooth scrolling |
| **Visualisasi** | Recharts + Custom SVG Arc Gauges | Grafik telemetri langsung, sparkline, dan gauge sensor |
| **Keamanan & Validasi** | `jose` (JWT HS256) + `bcryptjs` + `zod` | Autentikasi cookie HttpOnly & Bearer token ESP32, validasi payload ketat |
| **AI & Notifikasi** | `@google/genai` (Gemini 2.5 Flash) + `web-push` | Penilaian kebersihan sayuran dan notifikasi PWA lintas perangkat |
| **Hardware IoT** | ESP32 + ESP32-CAM + LCD I2C 20x4 | Polling `/api/control`, ingest `/api/sensors/ingest`, dan `/api/sessions/lcd-summary` |

---

## Deploy Instan di Vercel + Neon

Struktur proyek berada langsung di **root repository** dengan `vercel.json` dan `neon.ts` sehingga Vercel otomatis mengenali Next.js tanpa perlu mengubah *Root Directory*.

1. **Import repo di Vercel**: Pilih repository `KingVolveyRAY/VegiWash`.
2. **Aktifkan Integrasi Neon di Vercel Marketplace**: Hubungkan project Vercel ke project Neon Anda (`small-cake-40944033`, branch `production`). Vercel otomatis menyuntikkan `DATABASE_URL` / `POSTGRES_URL` tanpa input manual.
3. **Skema Otomatis**: Aplikasi otomatis memastikan seluruh 7 tabel PostgreSQL (`users`, `control_states`, `sensor_readings`, `wash_sessions`, `ai_analyses`, `push_subscriptions`, `notif_cooldowns`) tersedia saat cold start pertama.

### Environment Variables

| Variabel | Wajib | Keterangan |
|----------|-------|------------|
| `DATABASE_URL` (atau `POSTGRES_URL`) | Ya | Otomatis disuntikkan oleh integrasi Vercel × Neon atau `neon deploy` |
| `DATABASE_URL_UNPOOLED` | Opsional | Digunakan oleh `scripts/migrate.mjs` untuk migrasi skema koneksi langsung |
| `JWT_SECRET` | Direkomendasikan | Kunci penandatanganan JWT produksi (32+ karakter acak) |
| `GEMINI_API_KEY` | Opsional | Kunci Google Gemini API untuk inspeksi visual penuh Gemini 2.5 Flash |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` & `VAPID_PRIVATE_KEY` | Opsional | Kunci Web Push VAPID (`npx web-push generate-vapid-keys`) |

---

## Menjalankan Secara Lokal

```bash
# 1. Install dependensi
npm install

# 2. Tarik environment variable dari Neon branch production ke .env.local
neon deploy

# 3. Terapkan skema PostgreSQL ke Neon (koneksi unpooled/direct)
node scripts/migrate.mjs

# 4. Jalankan mode development
npm run dev
```

### Build, Pengujian, & Pembersihan Cache

```bash
# Typecheck + production build
npm run typecheck
npm run build

# Uji End-to-End semua 16 API route terhadap Neon Postgres (saat server berjalan)
node scripts/test-e2e.mjs

# Bersihkan cache build & file sementara
npm run clean:cache
```

---

## Referensi REST API (Kompatibel ESP32)

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| `GET` | `/api/health` | Cek status aplikasi dan koneksi langsung Neon PostgreSQL |
| `POST` | `/api/auth/register` | Registrasi akun operator baru + inisialisasi kontrol mesin |
| `POST` | `/api/auth/login` | Login operator, mengembalikan Bearer JWT & set HttpOnly cookie |
| `POST` | `/api/auth/logout` | Menghapus sesi cookie operator |
| `GET` | `/api/auth/me` | Profil operator yang sedang login |
| `GET` / `POST` | `/api/control` | Membaca & memperbarui seluruh aktuator serta threshold Auto Mode |
| `POST` | `/api/sensors/ingest` | Ingest data sensor pH & turbidity dari ESP32 (+ evaluasi Auto-Stop) |
| `GET` | `/api/sensors/latest` | Pembacaan sensor terakhir (atau simulasi fisika saat ESP32 offline) |
| `GET` | `/api/sensors/history` | Riwayat kronologis sensor (`?limit=60`) |
| `POST` | `/api/sessions/start` | Memulai sesi pencucian baru dan mengaktifkan tahap `washing` |
| `POST` | `/api/sessions/:id/stop` | Menyelesaikan sesi & menghitung rata-rata pH/NTU langsung di SQL |
| `GET` | `/api/sessions` | Daftar riwayat sesi pencucian operator |
| `GET` | `/api/sessions/lcd-summary` | Format 4 baris ringkas (`<=20` karakter) untuk LCD I2C 20x4 |
| `POST` | `/api/pipeline/advance` | Melanjutkan pipeline (`washing` -> `sterilizing` -> `drying` -> `done`) |
| `POST` | `/api/pipeline/reset` | Mematikan semua aktuator dan mengembalikan tahap ke `idle` |
| `POST` | `/api/ai/analyze-vegetable` | Analisa kebersihan foto sayuran (Gemini Vision / pratinjau lokal) |
| `GET` / `POST` | `/api/notifications/*` | VAPID public key, pendaftaran langganan Web Push, dan kirim notifikasi uji |

---

## Pemetaan Pin Hardware ESP32

| Komponen | Pin ESP32 | Fungsi |
|----------|-----------|--------|
| Probe pH Analog | `GPIO 34` | Input analog pembacaan keasaman air |
| Sensor Turbidity SEN0189 | `GPIO 35` | Input analog pembacaan kekeruhan (NTU) |
| Motor DC Pencuci (L298N #1) | `GPIO 25` (PWM), `26`, `27` | Penggerak bak cuci (0 hingga 100%) |
| Relay Solenoid Nozzle Air | `GPIO 14` | Katup aliran air bilasan |
| Servo SG90 Pendorong | `GPIO 13` | Memindahkan sayuran ke konveyor |
| Motor Konveyor (L298N #2) | `GPIO 33` (PWM), `32`, `4` | Lintasan konveyor sterilisasi & pengeringan |
| Relay Lampu UV-C | `GPIO 16` | Kontrol sterilisasi UV-C |
| Driver MOSFET Blower | `GPIO 17` (PWM 25 kHz) | Kecepatan angin pengering |
| LCD I2C 20x4 | `GPIO 21` (SDA), `GPIO 22` (SCL) | Tampilan ringkasan hasil sesi terakhir |
