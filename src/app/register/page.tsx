"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowRightIcon,
  CircleNotchIcon,
  EyeIcon,
  EyeSlashIcon,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { MascotGuide } from "@/components/MascotGuide";
import { Navbar } from "@/components/Navbar";

export default function RegisterPage() {
  const { register, user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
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
    if (password.length < 6) {
      setErrorMsg("Password minimal 6 karakter.");
      return;
    }
    setSubmitting(true);
    try {
      await register(email, password, name);
      toast.success("Akun operator berhasil dibuat.");
      router.push("/dashboard");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal mendaftar akun";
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
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="hidden lg:flex lg:col-span-5 md-card-tonal p-8 flex-col justify-center items-center text-center"
          >
            <MascotGuide
              mood="harvest"
              size={210}
              message="Siap memulai? Akun operator Anda otomatis mendapat kontrol penuh mesin dan riwayat sesi di Neon."
            />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="lg:col-span-7 md-card p-6 sm:p-10 flex flex-col justify-center"
          >
            <div className="mb-7">
              <span className="inline-block text-xs font-semibold text-[var(--md-secondary)] mb-1.5">
                Registrasi Operator Baru
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold">
                Buat Akun VegiWash
              </h1>
              <p className="text-sm text-[var(--md-on-surface-variant)] mt-1.5">
                Akses kontrol motor DC, nozzle, UV-C, blower, dan token JWT khusus untuk ESP32 Anda.
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-5 px-4 py-3 rounded-2xl bg-[var(--md-danger-container)] text-[var(--md-on-danger-container)] text-sm font-medium"
                data-testid="register-error-alert"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" data-testid="register-form">
              <div>
                <label htmlFor="reg-name" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-2">
                  Nama Lengkap
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  minLength={2}
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama operator"
                  data-testid="register-name-input"
                  className="w-full h-12 px-4 rounded-[14px] bg-[var(--md-surface-low)] border border-[var(--md-border)] text-sm text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)]/60 focus:border-[var(--md-primary)] transition-colors"
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-2">
                  Email Operator
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="operator@vegiwash.id"
                  data-testid="register-email-input"
                  className="w-full h-12 px-4 rounded-[14px] bg-[var(--md-surface-low)] border border-[var(--md-border)] text-sm text-[var(--md-on-surface)] placeholder:text-[var(--md-on-surface-variant)]/60 focus:border-[var(--md-primary)] transition-colors"
                />
              </div>

              <div>
                <label htmlFor="reg-password" className="block text-xs font-semibold text-[var(--md-on-surface-variant)] mb-2">
                  Password (minimal 6 karakter)
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPwd ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    data-testid="register-password-input"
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
                data-testid="register-submit-btn"
                className="shimmer-cta w-full h-12 rounded-full bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] font-semibold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-60 transition-colors mt-2"
              >
                {submitting ? (
                  <>
                    <CircleNotchIcon size={18} className="animate-spin" />
                    <span>Menyiapkan akun...</span>
                  </>
                ) : (
                  <>
                    <span>Buat Akun Operator</span>
                    <ArrowRightIcon size={17} weight="bold" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>

            <p className="text-sm text-[var(--md-on-surface-variant)] text-center mt-7">
              Sudah punya akun?{" "}
              <Link
                href="/login"
                className="font-semibold text-[var(--md-primary)] hover:underline underline-offset-4"
                data-testid="login-link"
              >
                Masuk sekarang
              </Link>
            </p>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
