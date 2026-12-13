"use client";

import { motion } from "motion/react";
import {
  ArrowCounterClockwiseIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  DropIcon,
  SunHorizonIcon,
  WindIcon,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export type StageKey = "idle" | "washing" | "sterilizing" | "drying" | "done";

const STAGES: {
  key: Exclude<StageKey, "idle">;
  label: string;
  detail: string;
  icon: typeof DropIcon;
}[] = [
  { key: "washing", label: "Pencucian", detail: "Motor DC + Nozzle air", icon: DropIcon },
  { key: "sterilizing", label: "Sterilisasi UV", detail: "Konveyor + Sinar UV-C", icon: SunHorizonIcon },
  { key: "drying", label: "Pengeringan", detail: "Blower angin terukur", icon: WindIcon },
  { key: "done", label: "Siap Kemas", detail: "Aktuator berhenti aman", icon: CheckCircleIcon },
];

const ORDER: StageKey[] = ["idle", "washing", "sterilizing", "drying", "done"];

interface PipelineStagesProps {
  stage: StageKey;
  onAdvance?: () => void;
  onReset?: () => void;
  onSelectStage?: (stage: StageKey) => void;
  busy?: boolean;
}

export function PipelineStages({
  stage = "idle",
  onAdvance,
  onReset,
  onSelectStage,
  busy = false,
}: PipelineStagesProps) {
  const currentIdx = ORDER.indexOf(stage);
  const progressPct =
    currentIdx <= 1 ? 0 : currentIdx === 2 ? 33.3 : currentIdx === 3 ? 66.6 : 100;

  return (
    <div className="md-card p-5 sm:p-6" data-testid="pipeline-stages">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <span className="inline-block text-xs font-semibold text-[var(--md-secondary)] mb-1">
            Alur Otomasi 4 Tahap
          </span>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[var(--md-on-surface)]">
            Tahapan Proses Mesin
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onAdvance && stage !== "idle" && stage !== "done" && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              disabled={busy}
              onClick={onAdvance}
              data-testid="advance-pipeline-btn"
              className="h-11 px-5 rounded-full bg-[var(--md-primary)] hover:bg-[var(--md-primary-hover)] text-[var(--md-on-primary)] font-semibold text-sm inline-flex items-center gap-2 disabled:opacity-60 transition-colors"
            >
              <span>Lanjut ke Tahap Berikutnya</span>
              <ArrowRightIcon size={16} weight="bold" aria-hidden="true" />
            </motion.button>
          )}
          {onReset && stage !== "idle" && (
            <button
              type="button"
              disabled={busy}
              onClick={onReset}
              data-testid="reset-pipeline-btn"
              className="h-11 px-4 rounded-full bg-[var(--md-surface-low)] border border-[var(--md-border)] hover:bg-[var(--md-danger-container)] hover:text-[var(--md-on-danger-container)] hover:border-transparent text-[var(--md-on-surface)] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <ArrowCounterClockwiseIcon size={16} weight="bold" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Progress Track */}
      <div className="relative">
        <div className="hidden sm:block absolute top-7 left-10 right-10 h-1.5 rounded-full bg-[var(--md-surface-high)] overflow-hidden">
          <motion.div
            className="h-full w-full origin-left rounded-full will-change-transform"
            style={{
              background: "linear-gradient(90deg, var(--md-secondary), var(--md-primary))",
            }}
            initial={false}
            animate={{ scaleX: progressPct / 100 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 relative">
          {STAGES.map((s, i) => {
            const Icon = s.icon;
            const stageIdx = i + 1;
            const isActive = stage === s.key;
            const isPast = currentIdx > stageIdx;
            const interactive = Boolean(onSelectStage);

            const content = (
              <div
                className={cn(
                  "flex flex-col items-center text-center p-3.5 rounded-2xl border transition-[background-color,border-color,color] duration-200",
                  isActive
                    ? "bg-[var(--md-primary-container)]/65 border-[var(--md-primary)]"
                    : isPast
                    ? "bg-[var(--md-surface-low)] border-[var(--md-primary)]/40"
                    : "bg-[var(--md-surface-low)]/60 border-[var(--md-border)]",
                  interactive && "cursor-pointer hover:border-[var(--md-primary)]"
                )}
              >
                <motion.div
                  animate={isActive ? { scale: [1, 1.07, 1] } : { scale: 1 }}
                  transition={{ repeat: isActive ? Infinity : 0, duration: 2.2, ease: "easeInOut" }}
                  className={cn(
                    "w-12 h-12 rounded-2xl flex items-center justify-center mb-2.5",
                    isActive
                      ? "bg-[var(--md-primary)] text-[var(--md-on-primary)]"
                      : isPast
                      ? "bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)]"
                      : "bg-[var(--md-surface-high)] text-[var(--md-on-surface-variant)]"
                  )}
                >
                  <Icon size={22} weight={isActive || isPast ? "duotone" : "regular"} aria-hidden="true" />
                </motion.div>

                <span className="font-display font-bold text-sm text-[var(--md-on-surface)]">{s.label}</span>
                <span className="text-xs text-[var(--md-on-surface-variant)] mt-0.5">{s.detail}</span>

                {isActive && (
                  <span className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[8px] bg-[var(--md-card)] text-[var(--md-primary)] text-[11px] font-semibold border border-[var(--md-primary)]/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--md-primary)] animate-pulse" />
                    Sedang Aktif
                  </span>
                )}
              </div>
            );

            return interactive ? (
              <button
                key={s.key}
                type="button"
                onClick={() => onSelectStage?.(s.key)}
                className="text-left"
                data-testid={`stage-select-${s.key}`}
              >
                {content}
              </button>
            ) : (
              <div key={s.key}>{content}</div>
            );
          })}
        </div>
      </div>

      {stage === "idle" && (
        <p className="mt-4 px-4 py-3 rounded-2xl bg-[var(--md-surface-low)] text-xs sm:text-sm text-[var(--md-on-surface-variant)] text-center">
          Tekan <strong className="text-[var(--md-on-surface)]">Mulai Pencucian</strong> untuk mengaktifkan tahap pertama secara otomatis.
        </p>
      )}
    </div>
  );
}
