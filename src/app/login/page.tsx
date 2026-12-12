"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowRightIcon,
  CircleNotchIcon,
  DropIcon,
  EyeIcon,
  EyeSlashIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { MascotGuide } from "@/components/MascotGuide";
import { Navbar } from "@/components/Navbar";

export default function LoginPage() {
  const { login, user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/dashboard");
    }
  }, [authLoading, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await login(email, password);
      toast.success("Berhasil masuk ke VegiWash Console.");
      router.push("/dashboard");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal masuk ke akun";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--md-bg)] text-[var(--md-on-surface)] flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-10">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left editorial botanical stage */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="hidden lg:flex lg:col-span-6 md-card-tonal p-8 xl:p-10 flex-col justify-between relative overflow-hidden"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-[14px] bg-[var(--md-primary)] text-[var(--md-on-primary)] flex items-center justify-center">
                <DropIcon size={22} weight="duotone" aria-hidden="true" />
              </div>
              <div>
                <div className="font-display font-extrabold text-lg">VegiWash</div>
                <div className="text-xs text-[var(--md-on-surface-variant)]">WashOps IoT Console</div>
              </div>
            </div>

            <div className="flex flex-col items-center my-6">
              <MascotGuide
                mood="greet"
                size={210}
                message="Selamat datang kembali! Sensor pH, turbidity, dan kontrol aktuator siap diakses."
              />
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-2xl font-extrabold leading-tight">
                Pantau kualitas bilasan dan kendalikan mesin dari mana saja.
              </h2>
              <p className="text-sm text-[var(--md-on-surface-variant)]">
                Terhubung langsung ke database Neon PostgreSQL dengan sesi aman berbasis JWT.
              </p>
            </div>
          </motion.div>

          {/* Right login form */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="lg:col-span-6 md-card p-6 sm:p-10 flex flex-col justify-center"
          >
            <div className="mb-7">
              <span className="inline-block text-xs font-semibold text-[var(--md-primary)] mb-1.5">
                Autentikasi Operator
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold">
                Masuk ke Console
              </h1>
              <p className="text-sm text-[var(--md-on-surface-variant)] mt-1.5">
                Gunakan email dan password akun operator VegiWash Anda.
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-5 px-4 py-3 rounded-2xl bg-[var(--md-danger-container)] text-[var(--md-on-danger-container)] text-sm font-medium"
                data-testid="login-error-alert"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" data-testid="login-form">
              <div>
                <label htmlFor="login-email" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-2">
                  Email Operator
                </label>
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operator@vegiwash.id"
                  data-testid="login-email-input"
                  className="w-full h-12 px-4 rounded-[14px] bg-[var(--md-surface-low)] border border-[var(--md-border)] text-sm text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)]/60 focus:border-[var(--md-primary)] transition-colors"
                />
              </div>

              <div>
                <label htmlFor="login-password" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-2">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPwd ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password"
                    data-testid="login-password-input"
                    className="w-full h-12 pl-4 pr-12 rounded-[14px] bg-[var(--md-surface-low)] border border-[var(--md-border)] text-sm text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)]/60 focus:border-[var(--md-primary)] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label={showPwd ? "Sembunyikan password" : "Tampilkan password"}
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded-xl text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]"
                  >
                    {showPwd ? <EyeSlashIcon size={18} /> : <EyeIcon size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                data-testid="login-submit-btn"
                className="shimmer-cta w-full h-12 rounded-full bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] font-semibold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60 transition-colors mt-2"
              >
                {submitting ? (
                  <>
                    <CircleNotchIcon size={18} className="animate-spin" />
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk Console</span>
                    <ArrowRightIcon size={17} weight="bold" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            <p className="text-sm text-[var(--md-on-surface-variant)] text-center mt-7">
              Belum memiliki akun operator?{" "}
              <Link
                href="/register"
                className="font-semibold text-[var(--md-primary)] hover:underline underline-offset-4"
                data-testid="register-link"
              >
                Daftar akun baru
              </Link>
            </p>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
