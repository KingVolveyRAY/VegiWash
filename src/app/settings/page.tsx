"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import {
  BellRingingIcon,
  CheckCircleIcon,
  CircleNotchIcon,
  CpuIcon,
  DesktopIcon,
  DropIcon,
  FlaskIcon,
  MoonIcon,
  PlayCircleIcon,
  ShieldWarningIcon,
  SunIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { WordReveal } from "@/components/WordReveal";
import { cn } from "@/lib/utils";

const ALERT_RULES = [
  {
    icon: PlayCircleIcon,
    title: "Sesi Pencucian Dimulai",
    desc: "Dikirim saat tombol Mulai Pencucian ditekan dari Console.",
    cooldown: "Langsung",
  },
  {
    icon: CheckCircleIcon,
    title: "Pencucian Selesai",
    desc: "Mengirim ringkasan durasi, pH rata-rata, dan turbidity rata-rata saat sesi disimpan.",
    cooldown: "Langsung",
  },
  {
    icon: ShieldWarningIcon,
    title: "Auto Stop Kekeruhan",
    desc: "Saat Auto Mode aktif dan turbidity melewati batas, mesin otomatis berhenti.",
    cooldown: "Cooldown 60 dtk",
  },
  {
    icon: DropIcon,
    title: "Peringatan Air Keruh",
    desc: "Pengingat mengganti air saat turbidity tinggi pada mode manual.",
    cooldown: "Cooldown 180 dtk",
  },
  {
    icon: FlaskIcon,
    title: "pH di Luar Rentang Aman",
    desc: "Aktif ketika pH berada di bawah batas minimum atau di atas batas maksimum.",
    cooldown: "Cooldown 180 dtk",
  },
];

export default function SettingsPage() {
  const { user, loading: authLoading } = useAuth();
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [authLoading, user, router]);

  const sendTestPush = async () => {
    setSendingTest(true);
    try {
      const res = await fetch("/api/notifications/test", {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "Gagal mengirim notifikasi uji");
      if (data.sent > 0) {
        toast.success(`Notifikasi uji terkirim ke ${data.sent} perangkat.`);
      } else {
        toast.info("Belum ada perangkat terdaftar atau VAPID key belum diisi. Klik ikon lonceng di header lebih dulu.");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengirim notifikasi uji");
    } finally {
      setSendingTest(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-[var(--md-bg)] flex items-center justify-center">
        <CircleNotchIcon size={32} className="animate-spin text-[var(--md-primary)]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--md-bg)] text-[var(--md-on-surface)] pb-16">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        <div>
          <span className="text-xs font-semibold text-[var(--md-primary)]">Akun &amp; Preferensi</span>
          <WordReveal as="h1" immediate text="Pengaturan Operator VegiWash" className="text-3xl sm:text-4xl font-extrabold mt-1" />
        </div>

        {/* Profile */}
        <section className="md-card p-6 space-y-4">
          <h2 className="font-display text-lg font-bold">Profil Operator</h2>
          <div className="divide-y divide-[var(--md-border)] text-sm">
            <div className="flex justify-between py-3 gap-4">
              <span className="text-[var(--md-on-surface-variant)]">Nama</span>
              <span className="font-semibold">{user.name}</span>
            </div>
            <div className="flex justify-between py-3 gap-4">
              <span className="text-[var(--md-on-surface-variant)]">Email</span>
              <span className="font-mono text-xs sm:text-sm">{user.email}</span>
            </div>
            <div className="flex justify-between py-3 gap-4">
              <span className="text-[var(--md-on-surface-variant)]">ID Akun</span>
              <span className="font-mono text-xs text-[var(--md-on-surface-variant)] truncate max-w-[220px] sm:max-w-none">
                {user.id}
              </span>
            </div>
          </div>
        </section>

        {/* Material You Theme Selector */}
        <section className="md-card p-6 space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold">Tampilan Material You</h2>
            <p className="text-xs sm:text-sm text-[var(--md-on-surface-variant)] mt-0.5">
              Pilih palet botani terang, gelap, atau ikuti preferensi perangkat Anda.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                { key: "light", label: "Terang", icon: SunIcon },
                { key: "dark", label: "Gelap", icon: MoonIcon },
                { key: "system", label: "Sistem", icon: DesktopIcon },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = mounted && theme === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setTheme(opt.key)}
                  data-testid={`theme-option-${opt.key}`}
                  className={cn(
                    "min-h-[52px] px-4 rounded-2xl border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors",
                    active
                      ? "bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] border-[var(--md-primary)]"
                      : "bg-[var(--md-surface-low)] border-[var(--md-border)] hover:border-[var(--md-primary)]"
                  )}
                >
                  <Icon size={18} weight={active ? "duotone" : "regular"} aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* PWA Push Notifications */}
        <section className="md-card p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold">Notifikasi Push PWA</h2>
              <p className="text-xs sm:text-sm text-[var(--md-on-surface-variant)] mt-0.5">
                Klik ikon lonceng di bilah navigasi untuk mengaktifkan notifikasi langsung di ponsel atau desktop.
              </p>
            </div>
            <button
              type="button"
              disabled={sendingTest}
              onClick={sendTestPush}
              data-testid="test-notification-btn"
              className="h-11 px-5 rounded-full bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] font-semibold text-sm inline-flex items-center gap-2 disabled:opacity-60 transition-colors"
            >
              <BellRingingIcon size={17} weight="duotone" aria-hidden="true" />
              <span>{sendingTest ? "Mengirim..." : "Kirim Notifikasi Uji"}</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {ALERT_RULES.map((rule) => {
              const Icon = rule.icon;
              return (
                <div key={rule.title} className="md-panel p-4 flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-[var(--md-card)] border border-[var(--md-border)] text-[var(--md-primary)] flex items-center justify-center shrink-0">
                    <Icon size={20} weight="duotone" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-sm">{rule.title}</span>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-[8px] bg-[var(--md-surface-high)] text-[var(--md-on-surface-variant)]">
                        {rule.cooldown}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--md-on-surface-variant)] mt-1 leading-relaxed">{rule.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Hardware Shortcut */}
        <section className="md-card-tonal p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CpuIcon size={24} weight="duotone" className="text-[var(--md-secondary)] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-bold">Integrasi Hardware ESP32</h2>
              <p className="text-xs sm:text-sm text-[var(--md-on-surface-variant)] mt-0.5">
                Salin kode firmware ESP32, LCD I2C 20x4, dan token JWT Anda dari halaman ESP32.
              </p>
            </div>
          </div>
          <Link
            href="/arduino"
            className="h-11 px-5 rounded-full bg-[var(--md-card)] border border-[var(--md-border)] hover:border-[var(--md-primary)] text-sm font-semibold inline-flex items-center justify-center shrink-0 transition-colors"
          >
            Buka Halaman ESP32
          </Link>
        </section>
      </main>
    </div>
  );
}
