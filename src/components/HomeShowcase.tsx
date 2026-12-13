"use client";

import Link from "next/link";
import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ActivityIcon,
  ArrowRightIcon,
  CameraIcon,
  CheckCircleIcon,
  CpuIcon,
  DropIcon,
  FlaskIcon,
  PlayCircleIcon,
  SunHorizonIcon,
  WindIcon,
} from "@phosphor-icons/react";
import { Navbar } from "@/components/Navbar";
import { WordReveal } from "@/components/WordReveal";
import { MascotGuide, type MascotMood } from "@/components/MascotGuide";
import { refreshScrollTriggers } from "@/components/SmoothScroll";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

type DemoStage = "washing" | "sterilizing" | "drying" | "done";

const DEMO_STAGES: Record<
  DemoStage,
  {
    title: string;
    short: string;
    mood: MascotMood;
    mascotLine: string;
    ph: string;
    ntu: string;
    actuator: string;
    detail: string;
    icon: typeof DropIcon;
  }
> = {
  washing: {
    title: "Tahap 1: Pencucian Aktif",
    short: "Pencucian",
    mood: "greet",
    mascotLine: "Air bilasan berputar 65% bersama nozzle untuk meluruhkan tanah dan residu.",
    ph: "7.18 pH",
    ntu: "18.4 NTU",
    actuator: "Motor DC 65% · Nozzle ON",
    detail: "Sensor pH dan kekeruhan memantau kondisi air tiap detik. Saat turbidity melewati ambang batas di Auto Mode, mesin berhenti aman secara otomatis.",
    icon: DropIcon,
  },
  sterilizing: {
    title: "Tahap 2: Sterilisasi UV-C",
    short: "Sterilisasi UV",
    mood: "monitor",
    mascotLine: "Servo mendorong hasil cucian ke konveyor agar melewati ruang lampu UV-C.",
    ph: "7.14 pH",
    ntu: "9.2 NTU",
    actuator: "Konveyor 60% · UV-C ON",
    detail: "Perpindahan otomatis dari bak cuci ke lintasan konveyor dengan lampu UV-C terpantau untuk menjaga higienitas sayuran.",
    icon: SunHorizonIcon,
  },
  drying: {
    title: "Tahap 3: Pengeringan Blower",
    short: "Pengeringan",
    mood: "monitor",
    mascotLine: "Lampu UV-C dimatikan, kini blower 80% mengurangi sisa tetesan air di daun.",
    ph: "7.15 pH",
    ntu: "6.4 NTU",
    actuator: "Konveyor 40% · Blower 80%",
    detail: "Aliran angin PWM menjaga permukaan daun tetap segar tanpa merusak tekstur sebelum masuk proses pengemasan.",
    icon: WindIcon,
  },
  done: {
    title: "Tahap 4: Siap Dikemas",
    short: "Siap Kemas",
    mood: "harvest",
    mascotLine: "Semua aktuator berhenti otomatis dan ringkasan sesi langsung tampil di LCD 20x4!",
    ph: "7.16 pH",
    ntu: "5.8 NTU",
    actuator: "Semua Aktuator Standby",
    detail: "Rata-rata pH, turbidity, durasi, dan skor inspeksi visual tersimpan ke PostgreSQL Neon serta dapat dibaca langsung oleh layar LCD ESP32.",
    icon: CheckCircleIcon,
  },
};

const STAGE_ORDER: DemoStage[] = ["washing", "sterilizing", "drying", "done"];

const VIDEO_STORIES = [
  {
    id: "intro",
    part: "Part 1",
    title: "Part 1: Kenalan dengan VegiWash",
    duration: "37 detik",
    summary: "Vegi memperkenalkan ruang kendali Material You, telemetri pH dan kekeruhan air, serta tema adaptif terang dan gelap.",
    src: "/media/videos/Part-1-Intro-VegiWash.mp4",
    poster: "/media/images/thumbnails/Part-1-Intro-VegiWash.jpg",
  },
  {
    id: "pipeline",
    part: "Part 2",
    title: "Part 2: Alur 4 Tahap Otomasi",
    duration: "37 detik",
    summary: "Lihat perpindahan mulus dari pencucian motor DC, sterilisasi konveyor UV-C, hingga pengeringan blower.",
    src: "/media/videos/Part-2-Pipeline-4-Tahap-Otomasi.mp4",
    poster: "/media/images/thumbnails/Part-2-Pipeline-4-Tahap-Otomasi.jpg",
  },
  {
    id: "hardware",
    part: "Part 3",
    title: "Part 3: ESP32, LCD & Inspeksi Visual",
    duration: "38 detik",
    summary: "Cara menghubungkan mikrokontroler ESP32, tampilan LCD 20x4, dan inspeksi kebersihan kamera ke database Neon.",
    src: "/media/videos/Part-3-ESP32-LCD-Inspeksi-Visual.mp4",
    poster: "/media/images/thumbnails/Part-3-ESP32-LCD-Inspeksi-Visual.jpg",
  },
];

export function HomeShowcase() {
  const { user } = useAuth();
  const [demoStage, setDemoStage] = useState<DemoStage>("washing");
  const [activeVideo, setActiveVideo] = useState(VIDEO_STORIES[0]);
  const currentDemo = DEMO_STAGES[demoStage];

  return (
    <div className="min-h-screen bg-[var(--md-bg)] text-[var(--md-on-surface)]">
      <Navbar />

      {/* SECTION 1: Asymmetric Hero Stage */}
      <section className="relative overflow-hidden pt-8 pb-16 sm:pt-14 sm:pb-24 px-4 sm:px-6 lg:px-8">
        {/* Ambient drifting botanical water aura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 right-[-8%] w-[480px] h-[480px] rounded-full blur-3xl opacity-35 dark:opacity-20 animate-water-drift"
          style={{
            background:
              "radial-gradient(circle at 40% 40%, var(--md-primary-container), var(--md-secondary-container) 55%, transparent 75%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-[-10%] w-[380px] h-[380px] rounded-full blur-3xl opacity-30 dark:opacity-15"
          style={{
            background:
              "radial-gradient(circle at 50% 50%, var(--md-secondary-container), transparent 72%)",
          }}
        />

        <div className="relative max-w-[1360px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left 7 columns */}
          <div className="lg:col-span-7 space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-[10px] bg-[var(--md-primary-container)]/80 text-[var(--md-on-primary-container)] text-xs font-semibold"
            >
              <DropIcon size={15} weight="duotone" aria-hidden="true" />
              <span>Kontrol Pencucian Sayuran ESP32 · Neon Postgres</span>
            </motion.div>

            <WordReveal
              as="h1"
              immediate
              text="Kendali pencucian sayuran yang hidup, terukur, dan terhubung langsung ke ESP32."
              accentWord="hidup,"
              className="text-4xl sm:text-5xl lg:text-[3.75rem] font-extrabold text-[var(--md-on-surface)]"
            />

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25, duration: 0.45 }}
              className="text-base sm:text-lg text-[var(--md-on-surface-variant)] max-w-xl leading-relaxed"
            >
              VegiWash menyatukan sensor pH air, pembacaan turbidity NTU, otomasi konveyor UV-C, blower pengering, serta inspeksi kamera dalam satu ruang kendali yang adaptif di laptop maupun ponsel.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.45 }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <Link
                href={user ? "/dashboard" : "/register"}
                data-testid="hero-primary-cta"
                className="shimmer-cta h-13 px-7 rounded-full bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] font-semibold text-sm sm:text-base inline-flex items-center gap-2.5 shadow-[0_12px_28px_-12px_rgba(18,110,67,0.55)] transition-colors"
              >
                <span>{user ? "Buka Console Monitoring" : "Buat Akun Operator"}</span>
                <ArrowRightIcon size={18} weight="bold" aria-hidden="true" />
              </Link>

              <Link
                href="/arduino"
                data-testid="hero-firmware-cta"
                className="h-13 px-6 rounded-full bg-[var(--md-surface-low)] hover:bg-[var(--md-surface)] border border-[var(--md-border)] text-[var(--md-on-surface)] font-semibold text-sm sm:text-base inline-flex items-center gap-2 transition-colors"
              >
                <CpuIcon size={18} weight="duotone" aria-hidden="true" />
                <span>Salin Firmware ESP32</span>
              </Link>
            </motion.div>

            {/* Quick anchor jump to interactive sandbox & videos */}
            <div className="flex flex-wrap items-center gap-5 pt-2 text-sm text-[var(--md-on-surface-variant)]">
              <a
                href="#simulasi-pipeline"
                className="inline-flex items-center gap-1.5 font-semibold hover:text-[var(--md-primary)] transition-colors"
              >
                <ActivityIcon size={16} weight="duotone" aria-hidden="true" />
                <span>Coba simulasi 4 tahap</span>
              </a>
              <a
                href="#video-tour"
                className="inline-flex items-center gap-1.5 font-semibold hover:text-[var(--md-primary)] transition-colors"
              >
                <PlayCircleIcon size={16} weight="duotone" aria-hidden="true" />
                <span>Tonton 3 video perkenalan Vegi</span>
              </a>
            </div>
          </div>

          {/* Right 5 columns: Mascot Vegi + Live Tonal Status Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ delay: 0.14, type: "spring", stiffness: 360, damping: 28 }}
            className="lg:col-span-5"
          >
            <div className="md-card p-6 sm:p-8 relative overflow-hidden">
              <div className="flex items-center justify-between mb-4">
                <span className="px-3 py-1 rounded-[10px] bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)] text-xs font-semibold">
                  Maskot Vegi · Asisten WashOps
                </span>
                <span className="font-mono text-xs text-[var(--md-on-surface-variant)]">
                  ESP32 + Neon
                </span>
              </div>

              <div className="flex flex-col items-center py-2">
                <MascotGuide
                  mood="greet"
                  size={230}
                  priority
                  message="Halo! Saya Vegi. Klik tahap di bawah untuk melihat bagaimana mesin VegiWash mencuci, mensterilkan, dan mengeringkan sayuran."
                />
              </div>

              <div className="mt-6 grid grid-cols-3 gap-2.5">
                <div className="md-panel p-3 text-center">
                  <div className="text-[11px] text-[var(--md-on-surface-variant)]">Rentang pH</div>
                  <div className="font-mono tabular-nums font-semibold text-sm sm:text-base text-[var(--md-secondary)] mt-0.5">
                    6.0 s.d. 8.5
                  </div>
                </div>
                <div className="md-panel p-3 text-center">
                  <div className="text-[11px] text-[var(--md-on-surface-variant)]">Auto Stop</div>
                  <div className="font-mono tabular-nums font-semibold text-sm sm:text-base text-[var(--md-accent)] mt-0.5">
                    &gt; 50 NTU
                  </div>
                </div>
                <div className="md-panel p-3 text-center">
                  <div className="text-[11px] text-[var(--md-on-surface-variant)]">Pipeline</div>
                  <div className="font-mono tabular-nums font-semibold text-sm sm:text-base text-[var(--md-primary)] mt-0.5">
                    4 Tahap
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* SECTION 2: Inverted Tonal Full-Width Band: Interactive Pipeline Sandbox */}
      <section
        id="simulasi-pipeline"
        className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-[var(--md-surface-low)] border-y border-[var(--md-border)]"
      >
        <div className="max-w-[1360px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <span className="inline-block text-xs font-semibold text-[var(--md-secondary)] mb-2">
                Simulasi Interaktif · Coba Langsung
              </span>
              <WordReveal
                as="h2"
                text="Satu alur kerja terkoordinasi dari bak bilas hingga siap kemas."
                accentWord="terkoordinasi"
                className="text-3xl sm:text-4xl font-extrabold"
              />
            </div>
            <p className="text-sm text-[var(--md-on-surface-variant)] max-w-sm">
              Pilih tiap tahap di bawah untuk melihat perubahan aktuator, angka pembacaan simulasi, serta reaksi maskot Vegi secara langsung.
            </p>
          </div>

          {/* Stage Selector Pills */}
          <div className="flex flex-wrap gap-2.5 mb-8" role="tablist" aria-label="Tahapan simulasi VegiWash">
            {STAGE_ORDER.map((key, idx) => {
              const info = DEMO_STAGES[key];
              const Icon = info.icon;
              const active = demoStage === key;
              return (
                <motion.button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setDemoStage(key);
                    refreshScrollTriggers();
                  }}
                  data-testid={`home-stage-${key}`}
                  className={cn(
                    "min-h-[46px] px-5 rounded-full font-semibold text-sm inline-flex items-center gap-2 transition-colors border",
                    active
                      ? "bg-[var(--md-primary)] text-[var(--md-on-primary)] border-transparent"
                      : "bg-[var(--md-card)] text-[var(--md-on-surface)] border-[var(--md-border)] hover:border-[var(--md-primary)]"
                  )}
                >
                  <Icon size={18} weight={active ? "fill" : "duotone"} aria-hidden="true" />
                  <span>
                    {idx + 1}. {info.short}
                  </span>
                </motion.button>
              );
            })}
          </div>

          {/* Interactive Stage Preview Board */}
          <div className="md-card p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 flex flex-col items-center">
              <MascotGuide
                mood={currentDemo.mood}
                size={210}
                message={currentDemo.mascotLine}
              />
            </div>

            <div className="lg:col-span-7 space-y-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={demoStage}
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.28 }}
                  className="space-y-5"
                >
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[10px] bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] text-xs font-semibold">
                    <span>Data Pratinjau Simulasi</span>
                  </div>

                  <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--md-on-surface)]">
                    {currentDemo.title}
                  </h3>

                  <p className="text-sm sm:text-base text-[var(--md-on-surface-variant)] leading-relaxed">
                    {currentDemo.detail}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="md-panel p-4">
                      <div className="text-xs text-[var(--md-on-surface-variant)]">Pembacaan pH</div>
                      <div className="font-mono tabular-nums text-xl font-semibold text-[var(--md-secondary)] mt-1">
                        {currentDemo.ph}
                      </div>
                    </div>
                    <div className="md-panel p-4">
                      <div className="text-xs text-[var(--md-on-surface-variant)]">Kekeruhan Air</div>
                      <div className="font-mono tabular-nums text-xl font-semibold text-[var(--md-accent)] mt-1">
                        {currentDemo.ntu}
                      </div>
                    </div>
                    <div className="md-panel p-4">
                      <div className="text-xs text-[var(--md-on-surface-variant)]">Status Aktuator</div>
                      <div className="font-mono text-sm font-semibold text-[var(--md-primary)] mt-1.5">
                        {currentDemo.actuator}
                      </div>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (STAGE_ORDER.indexOf(demoStage) + 1) % STAGE_ORDER.length;
                    setDemoStage(STAGE_ORDER[nextIdx]);
                  }}
                  data-testid="home-stage-next-btn"
                  className="h-11 px-5 rounded-full bg-[var(--md-secondary)] hover:bg-[var(--md-secondary-hover)] text-[var(--md-on-secondary)] font-semibold text-sm inline-flex items-center gap-2 transition-colors"
                >
                  <span>Putar ke Tahap Berikutnya</span>
                  <ArrowRightIcon size={16} weight="bold" aria-hidden="true" />
                </button>
                <Link
                  href="/dashboard"
                  className="h-11 px-5 rounded-full border border-[var(--md-border)] hover:bg-[var(--md-surface)] text-sm font-semibold inline-flex items-center transition-colors"
                >
                  Jalankan di Console Asli
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: Asymmetric Editorial Architecture (Sticky Left + Varied Modules Right) */}
      <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1360px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-6">
            <span className="inline-block text-xs font-semibold text-[var(--md-primary)]">
              Arsitektur Full-Stack Next.js + Neon
            </span>
            <WordReveal
              as="h2"
              text="Dirancang agar langsung berjalan dari browser HP hingga mikrokontroler."
              accentWord="mikrokontroler."
              className="text-3xl sm:text-4xl font-extrabold"
            />
            <p className="text-sm sm:text-base text-[var(--md-on-surface-variant)] leading-relaxed">
              Setiap perintah slider motor, sakelar UV-C, riwayat sesi, hingga pembacaan sensor tersimpan di Neon PostgreSQL dan dapat diakses lewat endpoint REST yang kompatibel dengan firmware ESP32.
            </p>
            <div className="pt-2">
              <MascotGuide mood="monitor" size={160} />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            {/* Wide Module 1 */}
            <motion.article
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              whileHover={{ y: -4 }}
              className="md-card p-6 sm:p-7"
            >
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)] flex items-center justify-center shrink-0">
                  <FlaskIcon size={24} weight="duotone" aria-hidden="true" />
                </div>
                <span className="font-mono text-xs px-2.5 py-1 rounded-[8px] bg-[var(--md-surface-low)] text-[var(--md-on-surface-variant)]">
                  /api/sensors/ingest
                </span>
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-bold mb-2">
                Telemetri pH, Turbidity, dan Proteksi Auto-Stop
              </h3>
              <p className="text-sm text-[var(--md-on-surface-variant)] leading-relaxed">
                Data sensor terekam otomatis dengan batas aman yang bisa Anda ubah kapan saja. Ketika Auto Mode menyala dan turbidity melampaui threshold, motor serta nozzle segera diputus untuk mencegah pencucian dengan air keruh.
              </p>
            </motion.article>

            {/* Asymmetric 2-col split */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5">
              <motion.article
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                whileHover={{ y: -4 }}
                className="sm:col-span-7 md-card-tonal p-6"
              >
                <div className="w-11 h-11 rounded-2xl bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] flex items-center justify-center mb-4">
                  <CameraIcon size={22} weight="duotone" aria-hidden="true" />
                </div>
                <h3 className="font-display text-xl font-bold mb-2">
                  Inspeksi Kebersihan Kamera &amp; Gemini Vision
                </h3>
                <p className="text-sm text-[var(--md-on-surface-variant)] leading-relaxed">
                  Unggah tangkapan kamera ESP32-CAM atau foto dari ponsel untuk mendapatkan skor kebersihan 0 hingga 100 beserta rekomendasi tindakan dalam Bahasa Indonesia.
                </p>
              </motion.article>

              <motion.article
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                whileHover={{ y: -4 }}
                className="sm:col-span-5 md-card p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="w-11 h-11 rounded-2xl bg-[var(--md-accent-container)] text-[var(--md-on-accent-container)] flex items-center justify-center mb-4">
                    <CpuIcon size={22} weight="duotone" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl font-bold mb-2">
                    Ringkasan LCD 20x4
                  </h3>
                  <p className="text-sm text-[var(--md-on-surface-variant)] leading-relaxed">
                    Format teks siap tampil untuk layar I2C langsung dari endpoint sesi terakhir.
                  </p>
                </div>

                <div className="mt-4 p-3 rounded-xl bg-[#0F291A] text-[#B9F3CE] font-mono text-[11px] leading-relaxed">
                  <div>VegiWash - DONE</div>
                  <div>pH:7.16 NTU:6.4</div>
                  <div>Clean:92% T:48s</div>
                </div>
              </motion.article>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: 3 Mascot Video Showcase (Brag Deliverables) */}
      <section
        id="video-tour"
        className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 bg-[var(--md-surface-low)] border-t border-[var(--md-border)]"
      >
        <div className="max-w-[1360px] mx-auto">
          <div className="max-w-2xl mb-10">
            <span className="inline-block text-xs font-semibold text-[var(--md-primary)] mb-2">
              Tur Visual Bersama Maskot Vegi
            </span>
            <WordReveal
              as="h2"
              text="Tiga video singkat yang menjelaskan cara kerja VegiWash."
              accentWord="VegiWash."
              className="text-3xl sm:text-4xl font-extrabold"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 md-card p-3 sm:p-4 overflow-hidden">
              <div className="aspect-video rounded-[18px] overflow-hidden bg-[#0B1410] relative">
                <video
                  key={activeVideo.src}
                  src={activeVideo.src}
                  poster={activeVideo.poster}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full h-full object-cover"
                  data-testid="showcase-video-player"
                >
                  Browser Anda belum mendukung pemutaran video HTML5.
                </video>
              </div>
              <div className="p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-lg text-[var(--md-on-surface)]">
                    {activeVideo.title}
                  </h3>
                  <p className="text-sm text-[var(--md-on-surface-variant)] mt-0.5">
                    {activeVideo.summary}
                  </p>
                </div>
                <span className="font-mono text-xs px-3 py-1 rounded-[8px] bg-[var(--md-surface)] text-[var(--md-on-surface)] shrink-0">
                  {activeVideo.duration}
                </span>
              </div>
            </div>

            <div className="lg:col-span-4 space-y-3">
              {VIDEO_STORIES.map((vid, idx) => {
                const selected = activeVideo.id === vid.id;
                return (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => {
                      setActiveVideo(vid);
                      refreshScrollTriggers();
                    }}
                    data-testid={`video-pick-${vid.id}`}
                    className={cn(
                      "w-full text-left p-4 rounded-[22px] border transition-[background-color,border-color,color] duration-200",
                      selected
                        ? "bg-[var(--md-primary-container)]/70 border-[var(--md-primary)]"
                        : "bg-[var(--md-card)] border-[var(--md-border)] hover:border-[var(--md-primary)]/60"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono text-xs font-semibold text-[var(--md-primary)]">
                        {vid.part}
                      </span>
                      <span className="text-xs text-[var(--md-on-surface-variant)]">{vid.duration}</span>
                    </div>
                    <div className="font-display font-bold text-base text-[var(--md-on-surface)]">
                      {vid.title}
                    </div>
                    <p className="text-xs text-[var(--md-on-surface-variant)] mt-1 leading-relaxed">
                      {vid.summary}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: Closing Action Band + Clean 2-Part Footer */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1360px] mx-auto md-card p-8 sm:p-12 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="max-w-xl space-y-4 text-center md:text-left">
            <WordReveal
              as="h2"
              text="Siap pantau kualitas cucian sayuran Anda secara langsung?"
              accentWord="langsung?"
              className="text-2xl sm:text-4xl font-extrabold"
            />
            <p className="text-sm sm:text-base text-[var(--md-on-surface-variant)]">
              Buat akun operator untuk menjalankan simulator langsung di Neon Postgres atau sambungkan ESP32 Anda hari ini.
            </p>
            <div className="flex flex-wrap justify-center md:justify-start gap-3 pt-2">
              <Link
                href={user ? "/dashboard" : "/register"}
                className="shimmer-cta h-12 px-6 rounded-full bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] font-semibold text-sm inline-flex items-center gap-2 transition-colors"
              >
                <span>{user ? "Masuk ke Console" : "Daftar Operator"}</span>
                <ArrowRightIcon size={16} weight="bold" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="h-12 px-6 rounded-full bg-[var(--md-surface-low)] hover:bg-[var(--md-surface)] border border-[var(--md-border)] text-sm font-semibold inline-flex items-center transition-colors"
              >
                Masuk Akun Ada
              </Link>
            </div>
          </div>
          <MascotGuide mood="harvest" size={185} />
        </div>
      </section>

      <footer className="border-t border-[var(--md-border)] py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1360px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[var(--md-on-surface-variant)]">
          <div className="flex items-center gap-2.5">
            <DropIcon size={18} weight="duotone" className="text-[var(--md-primary)]" aria-hidden="true" />
            <span className="font-display font-bold text-[var(--md-on-surface)]">VegiWash</span>
            <span>· WashOps IoT</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/dashboard" className="hover:text-[var(--md-primary)] transition-colors">
              Console
            </Link>
            <Link href="/history" className="hover:text-[var(--md-primary)] transition-colors">
              Riwayat
            </Link>
            <Link href="/arduino" className="hover:text-[var(--md-primary)] transition-colors">
              Firmware ESP32
            </Link>
            <Link href="/settings" className="hover:text-[var(--md-primary)] transition-colors">
              Pengaturan
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
