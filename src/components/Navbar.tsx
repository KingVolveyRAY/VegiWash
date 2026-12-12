"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { motion, AnimatePresence } from "motion/react";
import {
  ActivityIcon,
  BellIcon,
  BellSlashIcon,
  ClockCounterClockwiseIcon,
  CpuIcon,
  DropIcon,
  GearSixIcon,
  HouseIcon,
  ListIcon,
  MoonIcon,
  SignOutIcon,
  SunIcon,
  XIcon,
} from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { cn, urlBase64ToUint8Array } from "@/lib/utils";

const NAV_PUBLIC = [
  { href: "/", label: "Beranda", icon: HouseIcon },
  { href: "/dashboard", label: "Console", icon: ActivityIcon },
  { href: "/arduino", label: "ESP32", icon: CpuIcon },
];

const NAV_AUTH = [
  { href: "/dashboard", label: "Console", icon: ActivityIcon },
  { href: "/history", label: "Riwayat", icon: ClockCounterClockwiseIcon },
  { href: "/arduino", label: "ESP32", icon: CpuIcon },
  { href: "/settings", label: "Pengaturan", icon: GearSixIcon },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pushOn, setPushOn] = useState(false);

  const navItems = user ? NAV_AUTH : NAV_PUBLIC;

  useEffect(() => {
    setMounted(true);
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!user) return;
    if ("serviceWorker" in navigator && "PushManager" in window) {
      navigator.serviceWorker.getRegistration().then((reg) => {
        reg?.pushManager?.getSubscription().then((sub) => setPushOn(!!sub));
      });
    }
  }, [user]);

  const togglePush = async () => {
    try {
      if (!window.isSecureContext) {
        toast.error("Web Push membutuhkan HTTPS atau localhost.");
        return;
      }
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        toast.error("Browser ini belum mendukung Web Push PWA.");
        return;
      }
      if (Notification.permission === "denied") {
        toast.error("Izin notifikasi ditolak di pengaturan browser Anda.");
        return;
      }

      let reg = await navigator.serviceWorker.getRegistration();
      if (!reg) {
        reg = await navigator.serviceWorker.register("/service-worker.js", { scope: "/" });
      }
      await navigator.serviceWorker.ready;

      const existing = await reg.pushManager.getSubscription();
      if (existing) {
        await existing.unsubscribe();
        setPushOn(false);
        toast.success("Notifikasi push dimatikan.");
        return;
      }

      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        toast.warning("Izin notifikasi belum diberikan.");
        return;
      }

      const vapidRes = await fetch("/api/notifications/vapid-public");
      const vapidData = await vapidRes.json();
      if (!vapidData.public_key) {
        toast.info("Tambahkan VAPID keys di environment variable untuk mengaktifkan Web Push.");
        return;
      }

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidData.public_key) as BufferSource,
      });

      const subJson = sub.toJSON();
      const saveRes = await fetch("/api/notifications/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ endpoint: subJson.endpoint, keys: subJson.keys }),
      });

      if (!saveRes.ok) throw new Error("Gagal menyimpan langganan push");
      setPushOn(true);
      toast.success("Notifikasi push VegiWash aktif!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal mengatur notifikasi");
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success("Anda telah keluar dari sesi.");
    router.push("/login");
  };

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <header className="sticky top-0 z-50 w-full px-3 sm:px-6 transition-all duration-300 pointer-events-none">
      <motion.div
        layout
        transition={{ type: "spring", stiffness: 320, damping: 32 }}
        className={cn(
          "pointer-events-auto mx-auto flex items-center justify-between transition-all duration-300",
          scrolled
            ? "mt-3 max-w-5xl h-14 px-3 sm:px-4 rounded-full bg-[var(--md-nav-bg)] backdrop-blur-md border border-[var(--md-border)] shadow-[0_10px_30px_-14px_rgba(15,41,26,0.22)]"
            : "mt-0 max-w-[1440px] h-[72px] px-2 sm:px-3 rounded-none bg-transparent border-b border-[var(--md-border)]/70"
        )}
        data-testid="app-header"
      >
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-2xl text-[var(--md-on-surface)] hover:bg-[var(--md-surface)] transition-colors"
            aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
            aria-expanded={mobileOpen}
            data-testid="mobile-menu-toggle"
          >
            {mobileOpen ? <XIcon size={22} weight="bold" /> : <ListIcon size={22} weight="bold" />}
          </button>

          <Link href="/" className="flex items-center gap-2.5 group" data-testid="brand-logo">
            <div className="w-10 h-10 rounded-[14px] bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)] flex items-center justify-center border border-[var(--md-primary)]/20 transition-transform duration-300 group-hover:scale-105">
              <DropIcon size={22} weight="duotone" aria-hidden="true" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-display font-extrabold text-[17px] tracking-tight text-[var(--md-on-surface)]">
                VegiWash
              </span>
              <span className="text-[11px] font-medium text-[var(--md-on-surface-variant)] mt-0.5">
                WashOps IoT
              </span>
            </div>
          </Link>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1 bg-[var(--md-surface-low)]/90 p-1 rounded-full border border-[var(--md-border)]/80" aria-label="Navigasi utama">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                data-testid={`nav-${item.label.toLowerCase()}`}
                className={cn(
                  "relative px-4 h-10 inline-flex items-center gap-2 rounded-full text-sm font-semibold transition-colors",
                  active
                    ? "text-[var(--md-on-primary-container)]"
                    : "text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: "spring", stiffness: 360, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-[var(--md-primary-container)] -z-10"
                  />
                )}
                <Icon size={17} weight={active ? "duotone" : "regular"} aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            className="w-11 h-11 inline-flex items-center justify-center rounded-full bg-[var(--md-surface-low)] border border-[var(--md-border)] text-[var(--md-on-surface)] hover:bg-[var(--md-surface)] transition-colors"
            aria-label={isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
            data-testid="theme-toggle-btn"
          >
            {mounted ? (
              isDark ? <SunIcon size={19} weight="duotone" /> : <MoonIcon size={19} weight="duotone" />
            ) : (
              <SunIcon size={19} weight="duotone" />
            )}
          </button>

          {user ? (
            <>
              <button
                type="button"
                onClick={togglePush}
                data-testid="push-toggle-btn"
                aria-label={pushOn ? "Matikan notifikasi push" : "Aktifkan notifikasi push"}
                aria-pressed={pushOn}
                className={cn(
                  "w-11 h-11 inline-flex items-center justify-center rounded-full border transition-colors",
                  pushOn
                    ? "bg-[var(--md-secondary-container)] border-[var(--md-secondary)]/40 text-[var(--md-on-secondary-container)]"
                    : "bg-[var(--md-surface-low)] border-[var(--md-border)] text-[var(--md-on-surface-variant)] hover:text-[var(--md-on-surface)]"
                )}
              >
                {pushOn ? <BellIcon size={19} weight="duotone" /> : <BellSlashIcon size={19} weight="regular" />}
              </button>

              <div className="hidden lg:flex items-center gap-2 pl-1.5 pr-3 h-11 rounded-full bg-[var(--md-surface-low)] border border-[var(--md-border)]">
                <div className="w-8 h-8 rounded-full bg-[var(--md-primary)] text-[var(--md-on-primary)] text-xs font-bold flex items-center justify-center uppercase">
                  {user.name.slice(0, 1)}
                </div>
                <span className="text-sm font-semibold text-[var(--md-on-surface)] max-w-[120px] truncate" data-testid="user-name">
                  {user.name}
                </span>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                data-testid="logout-btn"
                aria-label="Keluar dari akun"
                className="w-11 h-11 inline-flex items-center justify-center rounded-full bg-[var(--md-surface-low)] border border-[var(--md-border)] text-[var(--md-on-surface-variant)] hover:bg-[var(--md-danger-container)] hover:text-[var(--md-on-danger-container)] hover:border-transparent transition-colors"
              >
                <SignOutIcon size={19} weight="bold" />
              </button>
            </>
          ) : (
            <Link
              href="/login"
              data-testid="nav-login-btn"
              className="h-11 px-5 inline-flex items-center justify-center rounded-full bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] text-sm font-semibold transition-colors"
            >
              Masuk Console
            </Link>
          )}
        </div>
      </motion.div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.22 }}
            className="pointer-events-auto md:hidden mt-2 mx-auto max-w-md rounded-[24px] bg-[var(--md-card)] border border-[var(--md-border)] p-3 shadow-xl"
            data-testid="mobile-nav-drawer"
          >
            <div className="flex flex-col gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    data-testid={`mobile-nav-${item.label.toLowerCase()}`}
                    className={cn(
                      "flex items-center gap-3 px-4 min-h-[46px] rounded-2xl text-sm font-semibold transition-colors",
                      active
                        ? "bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]"
                        : "text-[var(--md-on-surface)] hover:bg-[var(--md-surface-low)]"
                    )}
                  >
                    <Icon size={20} weight={active ? "duotone" : "regular"} aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
