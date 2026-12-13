"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowDownIcon,
  CameraIcon,
  CheckCircleIcon,
  CircleNotchIcon,
  DropIcon,
  FanIcon,
  FlaskIcon,
  GaugeIcon,
  PlayIcon,
  PowerIcon,
  SlidersHorizontalIcon,
  SunHorizonIcon,
  WarningCircleIcon,
  WavesIcon,
  WindIcon,
  XIcon,
} from "@phosphor-icons/react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { TickerStrip } from "@/components/TickerStrip";
import { WordReveal } from "@/components/WordReveal";
import { MascotGuide, type MascotMood } from "@/components/MascotGuide";
import { LiveWaveform } from "@/components/LiveWaveform";
import { PipelineStages, type StageKey } from "@/components/PipelineStages";
import { SensorGauge } from "@/components/SensorGauge";
import { refreshScrollTriggers } from "@/components/SmoothScroll";
import { cn } from "@/lib/utils";

interface SensorReading {
  id: string;
  ph: number;
  turbidity: number;
  motor_speed: number;
  nozzle_on: boolean;
  servo_position: number;
  source: "simulator" | "esp32";
  timestamp: string;
}

interface ControlState {
  motor_speed: number;
  nozzle_on: boolean;
  servo_push: boolean;
  conveyor_on: boolean;
  conveyor_speed: number;
  uv_light_on: boolean;
  blower_on: boolean;
  blower_speed: number;
  stage: StageKey;
  auto_mode: boolean;
  threshold_turbidity: number;
  threshold_ph_min: number;
  threshold_ph_max: number;
  updated_at: string;
}

interface WashSession {
  id: string;
  started_at: string;
  ended_at: string | null;
  avg_ph: number | null;
  avg_turbidity: number | null;
  cleanliness_score: number | null;
  notes: string | null;
  status: string;
}

interface AnalysisResult {
  cleanliness_score: number;
  description: string;
  recommendations: string[];
  mode?: "gemini" | "local_preview";
}

function ToggleSwitch({
  checked,
  onChange,
  label,
  testId,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  testId: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      data-testid={testId}
      className={cn(
        "relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 transition-colors disabled:opacity-50",
        checked
          ? "bg-[var(--md-primary)] border-[var(--md-primary)]"
          : "bg-[var(--md-surface-high)] border-[var(--md-border)]"
      )}
    >
      <span
        className={cn(
          "inline-block h-6 w-6 rounded-full bg-[var(--md-card)] shadow transition-transform duration-200",
          checked ? "translate-x-6" : "translate-x-0.5"
        )}
      />
    </button>
  );
}

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [latest, setLatest] = useState<SensorReading | null>(null);
  const [history, setHistory] = useState<SensorReading[]>([]);
  const [control, setControl] = useState<ControlState | null>(null);
  const [activeSession, setActiveSession] = useState<WashSession | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);

  const [chartTab, setChartTab] = useState<"combined" | "ph" | "turbidity">("combined");
  const [snapshot, setSnapshot] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);

  const [thrOpen, setThrOpen] = useState(false);
  const [thrTurbidity, setThrTurbidity] = useState("50");
  const [thrPhMin, setThrPhMin] = useState("6.0");
  const [thrPhMax, setThrPhMax] = useState("8.5");

  const fileRef = useRef<HTMLInputElement>(null);
  const mutationSeqRef = useRef(0);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setThrOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const fetchDashboard = useCallback(async () => {
    const seqAtStart = mutationSeqRef.current;
    try {
      const [lRes, hRes, cRes] = await Promise.all([
        fetch("/api/sensors/latest", { credentials: "include" }),
        fetch("/api/sensors/history?limit=40", { credentials: "include" }),
        fetch("/api/control", { credentials: "include" }),
      ]);
      if (lRes.status === 401 || cRes.status === 401) {
        router.replace("/login");
        return;
      }
      if (!lRes.ok || !hRes.ok || !cRes.ok) {
        throw new Error("Gagal mengambil data telemetri dari server.");
      }
      const [lData, hData, cData] = await Promise.all([lRes.json(), hRes.json(), cRes.json()]);
      setLatest(lData);
      setHistory(Array.isArray(hData) ? hData : []);
      if (mutationSeqRef.current === seqAtStart) {
        setControl(cData);
      }
      setFetchError(null);
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : "Koneksi telemetri terganggu");
    } finally {
      setInitialLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!initialLoading) {
      refreshScrollTriggers();
    }
  }, [initialLoading, chartTab]);

  useEffect(() => {
    if (!user) return;
    fetchDashboard();
    const id = setInterval(fetchDashboard, 2500);
    return () => clearInterval(id);
  }, [user, fetchDashboard]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/sessions?limit=1", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : []))
      .then((rows: WashSession[]) => {
        if (rows[0]?.status === "running") setActiveSession(rows[0]);
      })
      .catch(() => {});
  }, [user]);

  const updateControl = async (patch: Partial<ControlState>) => {
    mutationSeqRef.current += 1;
    try {
      const res = await fetch("/api/control", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Gagal memperbarui kontrol");
      setControl(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memperbarui kontrol");
    }
  };

  const startSession = async () => {
    mutationSeqRef.current += 1;
    setBusyAction(true);
    try {
      const res = await fetch("/api/sessions/start", { method: "POST", credentials: "include" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Gagal memulai sesi");
      setActiveSession(data);
      await fetchDashboard();
      toast.success("Sesi pencucian dimulai. Motor DC 60% dan nozzle aktif.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memulai sesi");
    } finally {
      setBusyAction(false);
    }
  };

  const stopSession = async () => {
    if (!activeSession) return;
    mutationSeqRef.current += 1;
    setBusyAction(true);
    try {
      const res = await fetch(`/api/sessions/${activeSession.id}/stop`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Gagal menghentikan sesi");
      await fetch("/api/pipeline/reset", { method: "POST", credentials: "include" });
      setActiveSession(null);
      await fetchDashboard();
      toast.success(`Sesi disimpan. Rata-rata pH: ${data.avg_ph != null ? Number(data.avg_ph).toFixed(2) : "-"}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal menghentikan sesi");
    } finally {
      setBusyAction(false);
    }
  };

  const advancePipeline = async () => {
    mutationSeqRef.current += 1;
    setBusyAction(true);
    try {
      const res = await fetch("/api/pipeline/advance", { method: "POST", credentials: "include" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Gagal lanjut tahap");
      setControl(data);
      const labelMap: Record<string, string> = {
        sterilizing: "Masuk tahap Sterilisasi UV-C & Konveyor",
        drying: "Masuk tahap Pengeringan Blower",
        done: "Pipeline selesai, seluruh aktuator dimatikan",
      };
      toast.success(labelMap[data.stage] || "Tahap diperbarui");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal lanjut tahap");
    } finally {
      setBusyAction(false);
    }
  };

  const resetPipeline = async () => {
    mutationSeqRef.current += 1;
    setBusyAction(true);
    try {
      const res = await fetch("/api/pipeline/reset", { method: "POST", credentials: "include" });
      if (!res.ok) throw new Error("Gagal mereset pipeline");
      const data = await res.json();
      if (data.control) setControl(data.control);
      setActiveSession(null);
      toast.info("Seluruh aktuator dihentikan dan pipeline kembali ke standby.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mereset pipeline");
    } finally {
      setBusyAction(false);
    }
  };

  const triggerServo = async () => {
    await updateControl({ servo_push: true });
    toast.info("Servo mendorong hasil cucian ke konveyor.");
    setTimeout(() => {
      updateControl({ servo_push: false });
    }, 1500);
  };

  const openThresholdModal = () => {
    setThrTurbidity(String(control?.threshold_turbidity ?? 50));
    setThrPhMin(String(control?.threshold_ph_min ?? 6.0));
    setThrPhMax(String(control?.threshold_ph_max ?? 8.5));
    setThrOpen(true);
  };

  const saveThresholds = async (e: React.FormEvent) => {
    e.preventDefault();
    const tu = parseFloat(thrTurbidity);
    const pMin = parseFloat(thrPhMin);
    const pMax = parseFloat(thrPhMax);
    if (Number.isNaN(tu) || Number.isNaN(pMin) || Number.isNaN(pMax)) {
      toast.error("Semua nilai batas harus berupa angka.");
      return;
    }
    if (pMin >= pMax) {
      toast.error("pH Min harus lebih kecil dari pH Max.");
      return;
    }
    await updateControl({
      threshold_turbidity: tu,
      threshold_ph_min: pMin,
      threshold_ph_max: pMax,
    });
    toast.success("Ambang batas Auto Mode berhasil disimpan.");
    setThrOpen(false);
  };

  const handleAnalyzeFile = (file?: File) => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      toast.error("Ukuran gambar maksimal 4 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || "");
      setSnapshot(dataUrl);
      setAnalyzing(true);
      setAnalysis(null);
      try {
        const res = await fetch("/api/ai/analyze-vegetable", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            image_base64: dataUrl,
            session_id: activeSession?.id ?? null,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "Analisa gambar gagal");
        setAnalysis(data);
        toast.success(`Skor kebersihan: ${data.cleanliness_score}/100`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Gagal menganalisa foto");
      } finally {
        setAnalyzing(false);
      }
    };
    reader.readAsDataURL(file);
  };

  if (authLoading || (!user && !fetchError)) {
    return (
      <div className="min-h-screen bg-[var(--md-bg)] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-[var(--md-on-surface-variant)]">
          <CircleNotchIcon size={32} className="animate-spin text-[var(--md-primary)]" />
          <span className="text-sm font-medium">Memuat sesi VegiWash Console...</span>
        </div>
      </div>
    );
  }

  const ph = latest?.ph ?? 0;
  const tu = latest?.turbidity ?? 0;
  const stage: StageKey = control?.stage ?? "idle";
  const phStatus =
    ph === 0
      ? "info"
      : ph < (control?.threshold_ph_min ?? 6) || ph > (control?.threshold_ph_max ?? 8.5)
      ? "danger"
      : "success";
  const tuStatus =
    tu > (control?.threshold_turbidity ?? 50) ? "danger" : tu > 25 ? "warning" : "success";

  const mascotMood: MascotMood =
    stage === "done" ? "harvest" : stage === "idle" ? "greet" : "monitor";
  const mascotMsg =
    stage === "done"
      ? "Proses selesai! Sayuran siap dikemas."
      : stage === "washing"
      ? "Pencucian aktif. pH dan turbidity dipantau setiap 2.5 detik."
      : stage === "sterilizing"
      ? "Konveyor dan sinar UV-C sedang mensterilkan sayuran."
      : stage === "drying"
      ? "Blower mengeringkan sisa tetesan air."
      : "Mesin standby. Siap memulai sesi pencucian baru.";

  const chartData = history.map((r) => ({
    t: new Date(r.timestamp).toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }),
    ph: r.ph,
    turbidity: r.turbidity,
    motor: r.motor_speed,
  }));

  return (
    <div className="min-h-screen bg-[var(--md-bg)] text-[var(--md-on-surface)] pb-16">
      <Navbar />

      <TickerStrip
        items={[
          { label: "pH", value: ph.toFixed(2), tone: "secondary" },
          { label: "TURBIDITY", value: `${tu.toFixed(1)} NTU`, tone: "accent" },
          { label: "MOTOR", value: `${control?.motor_speed ?? 0}%`, tone: "primary" },
          { label: "NOZZLE", value: control?.nozzle_on ? "ON" : "OFF", tone: control?.nozzle_on ? "primary" : "neutral" },
          { label: "CONVEYOR", value: control?.conveyor_on ? `${control?.conveyor_speed ?? 0}%` : "OFF", tone: control?.conveyor_on ? "secondary" : "neutral" },
          { label: "UV-C", value: control?.uv_light_on ? "AKTIF" : "OFF", tone: control?.uv_light_on ? "accent" : "neutral" },
          { label: "BLOWER", value: control?.blower_on ? `${control?.blower_speed ?? 0}%` : "OFF", tone: control?.blower_on ? "primary" : "neutral" },
          { label: "TAHAP", value: stage.toUpperCase(), tone: "primary" },
          { label: "MODE", value: control?.auto_mode ? "AUTO" : "MANUAL", tone: control?.auto_mode ? "secondary" : "neutral" },
          { label: "SUMBER", value: latest?.source === "esp32" ? "ESP32 LIVE" : "SIMULATOR", tone: latest?.source === "esp32" ? "primary" : "accent" },
        ]}
      />

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Error state with Retry (R-27) */}
        {fetchError && (
          <div
            role="alert"
            className="md-card p-4 bg-[var(--md-danger-container)] border-transparent flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            data-testid="dashboard-error-banner"
          >
            <div className="flex items-center gap-3 text-[var(--md-on-danger-container)]">
              <WarningCircleIcon size={22} weight="duotone" />
              <span className="text-sm font-medium">{fetchError}</span>
            </div>
            <button
              type="button"
              onClick={fetchDashboard}
              className="h-10 px-4 rounded-full bg-[var(--md-card)] text-[var(--md-on-surface)] text-xs font-semibold"
            >
              Muat Ulang Data
            </button>
          </div>
        )}

        {/* Loading skeleton on initial fetch (R-27) */}
        {initialLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5" data-testid="dashboard-loading">
            {[1, 2, 3].map((n) => (
              <div key={n} className="md-card p-6 h-56 animate-pulse bg-[var(--md-surface-low)]" />
            ))}
          </div>
        ) : (
          <>
            {/* Hero Status Banner with Reactive Mascot */}
            <section className="md-card-tonal p-5 sm:p-7 relative overflow-hidden">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                  <MascotGuide mood={mascotMood} size={96} className="shrink-0" />
                  <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[10px] bg-[var(--md-card)] border border-[var(--md-border)] text-xs font-semibold text-[var(--md-secondary)] mb-2">
                      <WavesIcon size={14} weight="duotone" aria-hidden="true" />
                      <span>
                        {latest?.source === "esp32" ? "Perangkat ESP32 Terhubung" : "Telemetri Simulator Neon"}
                      </span>
                    </div>
                    <WordReveal
                      as="h1"
                      immediate
                      text={activeSession ? "Sesi Pencucian Berjalan" : "Ruang Kendali VegiWash"}
                      className="text-2xl sm:text-4xl font-extrabold"
                    />
                    <p className="text-sm text-[var(--md-on-surface-variant)] mt-1.5">{mascotMsg}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <LiveWaveform active={Boolean(activeSession) || (control?.motor_speed ?? 0) > 0} />
                  {!activeSession ? (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      disabled={busyAction}
                      onClick={startSession}
                      data-testid="start-session-btn"
                      className="shimmer-cta h-12 px-6 rounded-full bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] font-semibold text-sm inline-flex items-center gap-2 disabled:opacity-60 transition-colors"
                    >
                      <PlayIcon size={18} weight="fill" aria-hidden="true" />
                      <span>Mulai Pencucian</span>
                    </motion.button>
                  ) : (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      disabled={busyAction}
                      onClick={stopSession}
                      data-testid="stop-session-btn"
                      className="h-12 px-6 rounded-full bg-[var(--md-danger)] text-white font-semibold text-sm inline-flex items-center gap-2 disabled:opacity-60 transition-opacity hover:opacity-90"
                    >
                      <PowerIcon size={18} weight="bold" aria-hidden="true" />
                      <span>Stop &amp; Simpan Sesi</span>
                    </motion.button>
                  )}
                </div>
              </div>
            </section>

            {/* Pipeline Stages Visualizer */}
            <PipelineStages
              stage={stage}
              onAdvance={advancePipeline}
              onReset={resetPipeline}
              busy={busyAction}
            />

            {/* KPI Sensor Gauges */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-5" aria-label="Pembacaan sensor utama">
              <SensorGauge
                value={ph}
                min={0}
                max={14}
                unit="pH Air"
                label="Kadar pH Air"
                subtitle={`Batas aman ${(control?.threshold_ph_min ?? 6).toFixed(1)} s.d. ${(control?.threshold_ph_max ?? 8.5).toFixed(1)}`}
                status={phStatus}
                testId="gauge-ph"
                history={history.map((r) => r.ph)}
                icon={<FlaskIcon size={20} weight="duotone" />}
              />
              <SensorGauge
                value={tu}
                min={0}
                max={150}
                unit="NTU"
                label="Kekeruhan Air"
                subtitle={`Ambang batas ${(control?.threshold_turbidity ?? 50).toFixed(0)} NTU`}
                status={tuStatus}
                testId="gauge-turbidity"
                history={history.map((r) => r.turbidity)}
                icon={<DropIcon size={20} weight="duotone" />}
              />
              <SensorGauge
                value={analysis?.cleanliness_score ?? 0}
                min={0}
                max={100}
                unit="% Bersih"
                label="Skor Kebersihan Visual"
                subtitle={analysis ? (analysis.mode === "gemini" ? "Gemini 2.5 Flash" : "Pratinjau Lokal") : "Unggah sampel kamera"}
                status={
                  !analysis
                    ? "info"
                    : analysis.cleanliness_score >= 80
                    ? "success"
                    : analysis.cleanliness_score >= 55
                    ? "warning"
                    : "danger"
                }
                testId="gauge-cleanliness"
                icon={<CheckCircleIcon size={20} weight="duotone" />}
              />
            </section>

            {/* Camera Inspection + Actuator Controls */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Camera + AI Vision (7 cols) */}
              <div className="lg:col-span-7 md-card p-5 sm:p-6 space-y-4" data-testid="camera-card">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold text-[var(--md-secondary)]">
                      Kamera Inspeksi · ESP32-CAM
                    </span>
                    <h2 className="font-display text-xl font-bold">Pratinjau &amp; Analisa Kebersihan</h2>
                  </div>

                  <div>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => handleAnalyzeFile(e.target.files?.[0])}
                      data-testid="camera-upload-input"
                    />
                    <button
                      type="button"
                      disabled={analyzing}
                      onClick={() => fileRef.current?.click()}
                      data-testid="snapshot-analyze-btn"
                      className="h-11 px-5 rounded-full bg-[var(--md-secondary)] hover:bg-[var(--md-secondary-hover)] text-[var(--md-on-secondary)] font-semibold text-sm inline-flex items-center gap-2 disabled:opacity-60 transition-colors"
                    >
                      {analyzing ? (
                        <CircleNotchIcon size={17} className="animate-spin" />
                      ) : (
                        <CameraIcon size={17} weight="duotone" aria-hidden="true" />
                      )}
                      <span>{analyzing ? "Menganalisa..." : "Analisa Sampel Foto"}</span>
                    </button>
                  </div>
                </div>

                <div className="relative aspect-video rounded-[20px] overflow-hidden border border-[var(--md-border)] bg-[#0F291A]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      snapshot ||
                      "https://images.unsplash.com/photo-1700515268322-c462b72cdf5a?crop=entropy&cs=srgb&fm=jpg&q=85"
                    }
                    alt="Tangkapan kamera pencucian sayuran"
                    className="w-full h-full object-cover"
                  />
                  <div className="camera-scan-line" />
                  <div className="absolute top-3 left-3 px-3 py-1 rounded-[10px] bg-black/70 text-white text-[11px] font-mono inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>{snapshot ? "SAMPEL UNGGAHAN" : "PRATINJAU CAM01"}</span>
                  </div>
                  <div className="absolute bottom-3 right-3 px-3 py-1 rounded-[10px] bg-black/70 text-white text-[11px] font-mono tabular-nums">
                    pH {ph.toFixed(2)} · {tu.toFixed(1)} NTU
                  </div>
                </div>

                {analysis ? (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="md-panel p-4 sm:p-5 space-y-3"
                    data-testid="ai-analysis-result"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold text-base">
                        Hasil Inspeksi: {analysis.cleanliness_score}/100
                      </span>
                      <span className="px-2.5 py-1 rounded-[8px] bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] text-xs font-semibold">
                        {analysis.mode === "gemini" ? "Gemini 2.5 Flash" : "Pratinjau Lokal"}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--md-on-surface)] leading-relaxed">{analysis.description}</p>
                    {analysis.recommendations.length > 0 && (
                      <ul className="space-y-1.5 pt-1">
                        {analysis.recommendations.map((rec, idx) => (
                          <li key={idx} className="text-xs sm:text-sm text-[var(--md-on-surface-variant)] flex gap-2">
                            <span className="font-mono font-semibold text-[var(--md-primary)]">0{idx + 1}.</span>
                            <span>{rec}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </motion.div>
                ) : (
                  <div className="md-panel p-4 text-xs sm:text-sm text-[var(--md-on-surface-variant)]">
                    Unggah foto sayuran setelah bilas untuk menilai kebersihan daun dan mencatat skor ke sesi aktif.
                  </div>
                )}
              </div>

              {/* Manual & Auto Actuator Control Panel (5 cols) */}
              <div className="lg:col-span-5 md-card p-5 sm:p-6 space-y-5" data-testid="control-panel">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold text-[var(--md-primary)]">Kendali Aktuator</span>
                    <h2 className="font-display text-xl font-bold">Panel Manual &amp; Auto</h2>
                  </div>
                  <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-2xl bg-[var(--md-surface-low)] border border-[var(--md-border)]">
                    <span className="text-xs font-semibold text-[var(--md-on-surface)]">Auto Mode</span>
                    <ToggleSwitch
                      checked={control?.auto_mode ?? false}
                      onChange={(v) => updateControl({ auto_mode: v })}
                      label="Aktifkan Auto Mode"
                      testId="auto-mode-switch"
                    />
                  </div>
                </div>

                {/* Stage 1: Washing */}
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-[var(--md-on-surface-variant)]">
                    Tahap 1 · Pencucian
                  </div>

                  <div className="md-panel p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold">
                        <GaugeIcon size={18} weight="duotone" className="text-[var(--md-primary)]" aria-hidden="true" />
                        <span>Motor DC Pencuci</span>
                      </span>
                      <span className="font-mono tabular-nums text-lg font-semibold text-[var(--md-primary)]">
                        {control?.motor_speed ?? 0}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={control?.motor_speed ?? 0}
                      onChange={(e) => updateControl({ motor_speed: Number(e.target.value) })}
                      aria-label="Kecepatan Motor DC Pencuci"
                      data-testid="motor-slider"
                      className="md-slider"
                    />
                  </div>

                  <div className="md-panel p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <DropIcon size={20} weight="duotone" className="text-[var(--md-secondary)]" aria-hidden="true" />
                      <div>
                        <div className="text-sm font-semibold">Nozzle Air Bilasan</div>
                        <div className="text-xs text-[var(--md-on-surface-variant)]">
                          {control?.nozzle_on ? "Aliran air terbuka" : "Katup tertutup"}
                        </div>
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={control?.nozzle_on ?? false}
                      onChange={(v) => updateControl({ nozzle_on: v })}
                      label="Sakelar Nozzle Air"
                      testId="nozzle-switch"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={triggerServo}
                    data-testid="servo-push-btn"
                    className="w-full min-h-[46px] px-4 rounded-2xl bg-[var(--md-surface)] hover:bg-[var(--md-primary-container)] hover:text-[var(--md-on-primary-container)] border border-[var(--md-border)] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <ArrowDownIcon size={17} weight="bold" aria-hidden="true" />
                    <span>Dorong Hasil Cucian (Servo SG90)</span>
                  </button>
                </div>

                {/* Stage 2: Sterilization */}
                <div className="space-y-3 pt-3 border-t border-[var(--md-border)]">
                  <div className="text-xs font-semibold text-[var(--md-on-surface-variant)]">
                    Tahap 2 · Konveyor &amp; Sterilisasi UV-C
                  </div>

                  <div className="md-panel p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold">
                        <FanIcon size={18} weight="duotone" className="text-[var(--md-secondary)]" aria-hidden="true" />
                        <span>Konveyor</span>
                      </span>
                      <ToggleSwitch
                        checked={control?.conveyor_on ?? false}
                        onChange={(v) => updateControl({ conveyor_on: v, conveyor_speed: v ? 60 : 0 })}
                        label="Sakelar Konveyor"
                        testId="conveyor-switch"
                      />
                    </div>
                    {control?.conveyor_on && (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-[var(--md-on-surface-variant)]">Kecepatan PWM</span>
                          <span className="font-mono font-semibold">{control.conveyor_speed}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={control.conveyor_speed}
                          onChange={(e) => updateControl({ conveyor_speed: Number(e.target.value) })}
                          aria-label="Kecepatan Konveyor"
                          data-testid="conveyor-slider"
                          className="md-slider"
                        />
                      </div>
                    )}
                  </div>

                  <div className="md-panel p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <SunHorizonIcon size={20} weight="duotone" className="text-[var(--md-accent)]" aria-hidden="true" />
                      <div>
                        <div className="text-sm font-semibold">Lampu Sinar UV-C</div>
                        <div className="text-xs text-[var(--md-on-surface-variant)]">
                          {control?.uv_light_on ? "Sterilisasi aktif (hindari kontak mata)" : "Lampu mati"}
                        </div>
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={control?.uv_light_on ?? false}
                      onChange={(v) => updateControl({ uv_light_on: v })}
                      label="Sakelar Lampu UV-C"
                      testId="uv-switch"
                    />
                  </div>
                </div>

                {/* Stage 3: Drying */}
                <div className="space-y-3 pt-3 border-t border-[var(--md-border)]">
                  <div className="text-xs font-semibold text-[var(--md-on-surface-variant)]">
                    Tahap 3 · Pengeringan
                  </div>

                  <div className="md-panel p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold">
                        <WindIcon size={18} weight="duotone" className="text-[var(--md-primary)]" aria-hidden="true" />
                        <span>Blower Pengering</span>
                      </span>
                      <ToggleSwitch
                        checked={control?.blower_on ?? false}
                        onChange={(v) => updateControl({ blower_on: v, blower_speed: v ? 80 : 0 })}
                        label="Sakelar Blower Pengering"
                        testId="blower-switch"
                      />
                    </div>
                    {control?.blower_on && (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-[var(--md-on-surface-variant)]">Kecepatan Angin</span>
                          <span className="font-mono font-semibold">{control.blower_speed}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={control.blower_speed}
                          onChange={(e) => updateControl({ blower_speed: Number(e.target.value) })}
                          aria-label="Kecepatan Blower"
                          data-testid="blower-slider"
                          className="md-slider"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Threshold Settings Button */}
                <button
                  type="button"
                  onClick={openThresholdModal}
                  data-testid="threshold-settings-btn"
                  className="w-full min-h-[44px] rounded-full border border-[var(--md-border)] hover:bg-[var(--md-surface)] text-xs font-semibold text-[var(--md-on-surface)] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <SlidersHorizontalIcon size={16} weight="duotone" aria-hidden="true" />
                  <span>Atur Ambang Batas Auto Mode</span>
                </button>
              </div>
            </section>

            {/* Telemetry Trend Chart */}
            <section className="md-card p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
                <div>
                  <span className="text-xs font-semibold text-[var(--md-secondary)]">Grafik Telemetri Langsung</span>
                  <h2 className="font-display text-xl font-bold">Riwayat 40 Pembacaan Terakhir</h2>
                </div>

                <div className="inline-flex p-1 rounded-full bg-[var(--md-surface-low)] border border-[var(--md-border)]" role="tablist">
                  {(
                    [
                      { key: "combined", label: "Gabungan" },
                      { key: "ph", label: "pH Air" },
                      { key: "turbidity", label: "Turbidity" },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      role="tab"
                      aria-selected={chartTab === t.key}
                      onClick={() => setChartTab(t.key)}
                      data-testid={`chart-tab-${t.key}`}
                      className={cn(
                        "px-4 h-9 rounded-full text-xs font-semibold transition-colors",
                        chartTab === t.key
                          ? "bg-[var(--md-primary)] text-[var(--md-on-primary)]"
                          : "text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]"
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {chartData.length === 0 ? (
                <div className="h-[260px] flex items-center justify-center text-sm text-[var(--md-on-surface-variant)]">
                  Belum ada data grafik. Pembacaan pertama akan muncul dalam beberapa detik.
                </div>
              ) : (
                <div className="h-[280px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    {chartTab === "combined" ? (
                      <LineChart data={chartData}>
                        <CartesianGrid stroke="var(--md-border)" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="t" stroke="var(--md-on-surface-variant)" tick={{ fontSize: 11 }} />
                        <YAxis stroke="var(--md-on-surface-variant)" tick={{ fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{
                            background: "var(--md-card)",
                            border: "1px solid var(--md-border)",
                            borderRadius: "14px",
                            color: "var(--md-on-surface)",
                            fontSize: "12px",
                          }}
                        />
                        <Line type="monotone" dataKey="ph" name="pH" stroke="var(--md-secondary)" strokeWidth={2.4} dot={false} />
                        <Line type="monotone" dataKey="turbidity" name="Turbidity (NTU)" stroke="var(--md-accent)" strokeWidth={2.4} dot={false} />
                        <Line type="monotone" dataKey="motor" name="Motor (%)" stroke="var(--md-primary)" strokeWidth={1.8} strokeDasharray="4 4" dot={false} />
                      </LineChart>
                    ) : chartTab === "ph" ? (
                      <AreaChart data={chartData}>
                        <CartesianGrid stroke="var(--md-border)" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="t" stroke="var(--md-on-surface-variant)" tick={{ fontSize: 11 }} />
                        <YAxis domain={[5, 9]} stroke="var(--md-on-surface-variant)" tick={{ fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{
                            background: "var(--md-card)",
                            border: "1px solid var(--md-border)",
                            borderRadius: "14px",
                            color: "var(--md-on-surface)",
                            fontSize: "12px",
                          }}
                        />
                        <Area type="monotone" dataKey="ph" name="pH Air" stroke="var(--md-secondary)" fill="var(--md-secondary)" fillOpacity={0.18} strokeWidth={2.4} />
                      </AreaChart>
                    ) : (
                      <AreaChart data={chartData}>
                        <CartesianGrid stroke="var(--md-border)" strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="t" stroke="var(--md-on-surface-variant)" tick={{ fontSize: 11 }} />
                        <YAxis stroke="var(--md-on-surface-variant)" tick={{ fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{
                            background: "var(--md-card)",
                            border: "1px solid var(--md-border)",
                            borderRadius: "14px",
                            color: "var(--md-on-surface)",
                            fontSize: "12px",
                          }}
                        />
                        <Area type="monotone" dataKey="turbidity" name="Turbidity (NTU)" stroke="var(--md-accent)" fill="var(--md-accent)" fillOpacity={0.2} strokeWidth={2.4} />
                      </AreaChart>
                    )}
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {/* Accessible Threshold Modal (closable with Escape or backdrop) */}
      <AnimatePresence>
        {thrOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setThrOpen(false)}
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="threshold-modal-title"
            data-testid="threshold-modal"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.16 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md md-card p-6 space-y-5 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 id="threshold-modal-title" className="font-display text-xl font-bold">
                    Ambang Batas Auto Mode
                  </h3>
                  <p className="text-xs text-[var(--md-on-surface-variant)] mt-1">
                    Mesin otomatis berhenti jika kekeruhan melebihi batas saat Auto Mode menyala.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setThrOpen(false)}
                  aria-label="Tutup dialog"
                  className="w-9 h-9 rounded-full bg-[var(--md-surface-low)] inline-flex items-center justify-center"
                >
                  <XIcon size={18} weight="bold" />
                </button>
              </div>

              <form onSubmit={saveThresholds} className="space-y-4">
                <div>
                  <label htmlFor="thr-tu" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                    Turbidity Maksimal (NTU)
                  </label>
                  <input
                    id="thr-tu"
                    type="number"
                    step="1"
                    min="5"
                    max="300"
                    value={thrTurbidity}
                    onChange={(e) => setThrTurbidity(e.target.value)}
                    data-testid="threshold-turbidity-input"
                    className="w-full h-11 px-4 rounded-[14px] bg-[var(--md-surface-low)] border border-[var(--md-border)] font-mono text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="thr-ph-min" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                      pH Minimum
                    </label>
                    <input
                      id="thr-ph-min"
                      type="number"
                      step="0.1"
                      min="0"
                      max="13"
                      value={thrPhMin}
                      onChange={(e) => setThrPhMin(e.target.value)}
                      data-testid="threshold-ph-min-input"
                      className="w-full h-11 px-4 rounded-[14px] bg-[var(--md-surface-low)] border border-[var(--md-border)] font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="thr-ph-max" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-1.5">
                      pH Maksimum
                    </label>
                    <input
                      id="thr-ph-max"
                      type="number"
                      step="0.1"
                      min="1"
                      max="14"
                      value={thrPhMax}
                      onChange={(e) => setThrPhMax(e.target.value)}
                      data-testid="threshold-ph-max-input"
                      className="w-full h-11 px-4 rounded-[14px] bg-[var(--md-surface-low)] border border-[var(--md-border)] font-mono text-sm"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setThrOpen(false)}
                    className="h-11 px-5 rounded-full bg-[var(--md-surface-low)] border border-[var(--md-border)] text-sm font-semibold"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    data-testid="threshold-save-btn"
                    className="h-11 px-6 rounded-full bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] text-sm font-semibold"
                  >
                    Simpan Batas
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
