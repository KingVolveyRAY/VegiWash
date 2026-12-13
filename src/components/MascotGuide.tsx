"use client";

import { motion, AnimatePresence } from "motion/react";
import Image from "next/image";
import { cn } from "@/lib/utils";

export type MascotMood = "greet" | "monitor" | "harvest";

const MASCOT_SRC: Record<MascotMood, { src: string; alt: string }> = {
  greet: {
    src: "/media/images/mascot/vegi-01-greet.png",
    alt: "Maskot Vegi melambaikan tangan menyapa operator VegiWash",
  },
  monitor: {
    src: "/media/images/mascot/vegi-02-monitor.png",
    alt: "Maskot Vegi memegang tablet telemetri pH dan kekeruhan air",
  },
  harvest: {
    src: "/media/images/mascot/vegi-03-harvest.png",
    alt: "Maskot Vegi membawa keranjang sayuran segar hasil pencucian",
  },
};

interface MascotGuideProps {
  mood?: MascotMood;
  message?: string;
  size?: number;
  className?: string;
  priority?: boolean;
}

export function MascotGuide({
  mood = "greet",
  message,
  size = 180,
  className,
  priority = false,
}: MascotGuideProps) {
  const asset = MASCOT_SRC[mood];

  return (
    <div className={cn("relative inline-flex flex-col items-center", className)}>
      <div className="relative animate-vegi-float">
        <div
          aria-hidden="true"
          className="absolute inset-4 rounded-full blur-2xl opacity-35 dark:opacity-25 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle, var(--md-secondary) 0%, var(--md-primary) 55%, transparent 72%)",
          }}
        />
        <AnimatePresence mode="wait">
          <motion.div
            key={mood}
            initial={{ opacity: 0, scale: 0.9, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: -6 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="relative"
          >
            <Image
              src={asset.src}
              alt={asset.alt}
              width={size}
              height={size}
              priority={priority}
              className="object-contain select-none drop-shadow-[0_14px_24px_rgba(11,107,138,0.18)]"
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {message && (
        <motion.div
          key={message}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="mt-2 max-w-xs px-4 py-2.5 rounded-2xl bg-[var(--md-card)] border border-[var(--md-border)] text-xs sm:text-sm font-medium text-[var(--md-on-surface)] text-center shadow-sm"
        >
          {message}
        </motion.div>
      )}
    </div>
  );
}
