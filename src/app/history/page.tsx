"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  CheckCircleIcon,
  CircleNotchIcon,
  ClockIcon,
  DownloadSimpleIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react";
import {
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
import { WordReveal } from "@/components/WordReveal";
import { MascotGuide } from "@/components/MascotGuide";
import { refreshScrollTriggers } from "@/components/SmoothScroll";
import { cn, formatDuration } from "@/lib/utils";

interface SessionItem {
  id: string;
  started_at: string;
  ended_at: string | null;
  avg_ph: number | null;
  avg_turbidity: number | null;
  cleanliness_score: number | null;
  notes: string | null;
  status: string;
}

interface ReadingItem {
  ph: number;
  turbidity: number;
  timestamp: string;
}

export default function HistoryPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [readings, setReadings] = useState<ReadingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [authLoading, user, router]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [sRes, hRes] = await Promise.all([
        fetch("/api/sessions?limit=50", { credentials: "include" }),
        fetch("/api/sensors/history?limit=200", { credentials: "include" }),
      ]);
      if (sRes.status === 401) {
        router.replace("/login");
        return;
      }
      if (!sRes.ok || !hRes.ok) throw new Error("Gagal memuat arsip riwayat dari Neon.");
      const [sData, hData] = await Promise.all([sRes.json(), hRes.json()]);
      setSessions(Array.isArray(sData) ? sData : []);
      setReadings(Array.isArray(hData) ? hData : []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Terjadi kesalahan memuat data");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (user) loadData();
  }, [user, loadData]);

  useEffect(() => {
    if (!loading) {
      refreshScrollTriggers();
    }
  }, [loading, sessions.length]);

  const exportCsv = () => {
    if (!sessions.length) {
      toast.info("Belum ada sesi untuk diekspor.");
      return;
    }
    const header = ["session_id", "status", "started_at", "ended_at", "avg_ph", "avg_turbidity", "cleanliness_score"];
    const lines = [
      header.join(","),
      ...sessions.map((s) =>
        [
          s.id,
          s.status,
          s.started_at,
          s.ended_at ?? "",
          s.avg_ph ?? "",
          s.avg_turbidity ?? "",
          s.cleanliness_score ?? "",
        ].join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vegiwash-sessions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Laporan CSV sesi berhasil diunduh.");
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-[var(--md-bg)] flex items-center justify-center">
        <CircleNotchIcon size={32} className="animate-spin text-[var(--md-primary)]" />
      </div>
    );
  }

  const chart = readings.map((r) => ({
    t: new Date(r.timestamp).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
    ph: r.ph,
    turbidity: r.turbidity,
  }));

  return (
    <div className="min-h-screen bg-[var(--md-bg)] text-[var(--md-on-surface)] pb-16">
      <Navbar />

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-[var(--md-secondary)]">Arsip Quality Control</span>
            <WordReveal as="h1" immediate text="Riwayat Sesi & Tren Sensor" className="text-3xl sm:text-4xl font-extrabold mt-1" />
            <p className="text-sm text-[var(--md-on-surface-variant)] mt-1">
              Seluruh catatan sesi pencucian dan 200 pembacaan sensor terakhir dari Neon PostgreSQL.
            </p>
          </div>
          <button
            type="button"
            onClick={exportCsv}
            data-testid="export-csv-btn"
            className="h-11 px-5 rounded-full bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] font-semibold text-sm inline-flex items-center gap-2 transition-colors self-start sm:self-auto"
          >
            <DownloadSimpleIcon size={18} weight="bold" aria-hidden="true" />
            <span>Ekspor Laporan CSV</span>
          </button>
        </div>

        {errorMsg && (
          <div role="alert" className="md-card p-5 bg-[var(--md-danger-container)] text-[var(--md-on-danger-container)] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <WarningCircleIcon size={22} weight="duotone" />
              <span className="text-sm font-medium">{errorMsg}</span>
            </div>
            <button type="button" onClick={loadData} className="h-10 px-4 rounded-full bg-[var(--md-card)] text-[var(--md-on-surface)] text-xs font-semibold">
              Coba Lagi
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-4" data-testid="history-loading">
            <div className="md-card h-72 animate-pulse bg-[var(--md-surface-low)]" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="md-card h-44 animate-pulse bg-[var(--md-surface-low)]" />
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Long-term Sensor Trend */}
            <section className="md-card p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold mb-4">Tren Sensor Jangka Panjang (200 Pembacaan)</h2>
              {chart.length === 0 ? (
                <div className="h-[240px] flex items-center justify-center text-sm text-[var(--md-on-surface-variant)]">
                  Belum ada riwayat sensor terekam. Buka Console untuk mulai mencatat data.
                </div>
              ) : (
                <div className="h-[270px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chart}>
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
                      <Line type="monotone" dataKey="ph" name="pH Air" stroke="var(--md-secondary)" dot={false} strokeWidth={2.2} />
                      <Line type="monotone" dataKey="turbidity" name="Turbidity (NTU)" stroke="var(--md-accent)" dot={false} strokeWidth={2.2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            {/* Wash Sessions Archive */}
            <section className="space-y-4">
              <h2 className="font-display text-xl font-bold">Daftar Sesi Pencucian ({sessions.length})</h2>
              {sessions.length === 0 ? (
                <div className="md-card p-8 sm:p-12 flex flex-col items-center text-center gap-4" data-testid="no-sessions">
                  <MascotGuide mood="greet" size={140} />
                  <div>
                    <h3 className="font-display text-xl font-bold">Belum Ada Sesi Tercatat</h3>
                    <p className="text-sm text-[var(--md-on-surface-variant)] mt-1 max-w-md">
                      Mulai sesi pencucian pertama Anda dari Console agar rata-rata pH, turbidity, dan skor kebersihan terekam di sini.
                    </p>
                  </div>
                  <Link
                    href="/dashboard"
                    className="h-11 px-6 rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)] text-sm font-semibold inline-flex items-center"
                  >
                    Buka Console Pencucian
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="sessions-grid">
                  {sessions.map((s, idx) => {
                    const start = new Date(s.started_at);
                    const end = s.ended_at ? new Date(s.ended_at) : null;
                    const durSec = end ? Math.round((end.getTime() - start.getTime()) / 1000) : null;
                    return (
                      <motion.article
                        key={s.id}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(idx * 0.04, 0.25) }}
                        whileHover={{ y: -3 }}
                        className="md-card p-5 space-y-4"
                        data-testid={`session-card-${s.id}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={cn(
                              "px-2.5 py-1 rounded-[10px] text-xs font-semibold",
                              s.status === "running"
                                ? "bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)]"
                                : "bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]"
                            )}
                          >
                            {s.status === "running" ? "Sedang Berjalan" : "Selesai"}
                          </span>
                          <span className="font-mono text-xs text-[var(--md-on-surface-variant)]">
                            {start.toLocaleDateString("id-ID")} {start.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div className="md-panel p-3">
                            <div className="text-[11px] text-[var(--md-on-surface-variant)]">Rata-rata pH</div>
                            <div className="font-mono tabular-nums text-xl font-semibold text-[var(--md-secondary)] mt-0.5">
                              {s.avg_ph != null ? s.avg_ph.toFixed(2) : "-"}
                            </div>
                          </div>
                          <div className="md-panel p-3">
                            <div className="text-[11px] text-[var(--md-on-surface-variant)]">Rata-rata NTU</div>
                            <div className="font-mono tabular-nums text-xl font-semibold text-[var(--md-accent)] mt-0.5">
                              {s.avg_turbidity != null ? s.avg_turbidity.toFixed(1) : "-"}
                            </div>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[var(--md-border)] flex items-center justify-between text-xs text-[var(--md-on-surface-variant)]">
                          <span className="inline-flex items-center gap-1.5 font-mono">
                            <ClockIcon size={14} weight="duotone" aria-hidden="true" />
                            <span>{formatDuration(durSec)}</span>
                          </span>
                          {s.cleanliness_score != null && (
                            <span className="inline-flex items-center gap-1 font-semibold text-[var(--md-primary)]">
                              <CheckCircleIcon size={14} weight="duotone" aria-hidden="true" />
                              <span>Kebersihan {s.cleanliness_score}%</span>
                            </span>
                          )}
                        </div>

                        {s.notes && (
                          <p className="text-xs text-[var(--md-on-surface-variant)] line-clamp-2">{s.notes}</p>
                        )}
                      </motion.article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
