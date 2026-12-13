"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

interface SensorGaugeProps {
  value: number;
  min: number;
  max: number;
  unit: string;
  label: string;
  status: "success" | "warning" | "danger" | "info";
  testId: string;
  history?: number[];
  icon?: React.ReactNode;
  subtitle?: string;
}

const STATUS_STYLE = {
  success: {
    stroke: "var(--md-primary)",
    chipBg: "bg-[var(--md-primary-container)] text-[var(--md-on-primary-container)]",
    label: "Normal",
  },
  info: {
    stroke: "var(--md-secondary)",
    chipBg: "bg-[var(--md-secondary-container)] text-[var(--md-on-secondary-container)]",
    label: "Siaga",
  },
  warning: {
    stroke: "var(--md-accent)",
    chipBg: "bg-[var(--md-accent-container)] text-[var(--md-on-accent-container)]",
    label: "Waspada",
  },
  danger: {
    stroke: "var(--md-danger)",
    chipBg: "bg-[var(--md-danger-container)] text-[var(--md-on-danger-container)]",
    label: "Melewati Batas",
  },
};

export function SensorGauge({
  value,
  min,
  max,
  unit,
  label,
  status,
  testId,
  history = [],
  icon,
  subtitle,
}: SensorGaugeProps) {
  const clamped = Math.max(min, Math.min(max, value));
  const pct = (clamped - min) / (max - min || 1);
  const style = STATUS_STYLE[status];

  const [display, setDisplay] = useState(clamped);
  const prevRef = useRef(clamped);

  useEffect(() => {
    const from = prevRef.current;
    const to = clamped;
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 480);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (to - from) * eased);
      if (t < 1) raf = requestAnimationFrame(step);
      else prevRef.current = to;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [clamped]);

  const cx = 100;
  const cy = 96;
  const r = 74;
  const angleAtPct = (p: number) => -120 + p * 240;
  const point = (angleDeg: number, rr = r) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + rr * Math.cos(rad), y: cy + rr * Math.sin(rad) };
  };

  const buildArc = (fromPct: number, toPct: number, segs = 64) => {
    const pts: string[] = [];
    for (let i = 0; i <= segs; i++) {
      const p = fromPct + (toPct - fromPct) * (i / segs);
      const pt = point(angleAtPct(p), r);
      pts.push(`${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`);
    }
    return pts.join(" ");
  };

  const trackPath = buildArc(0, 1);
  const fillPath = pct > 0.005 ? buildArc(0, pct) : "";
  const needleAngle = angleAtPct(pct);
  const decimals = max <= 14 ? 2 : unit === "% Bersih" ? 0 : 1;

  const spark = history.slice(-24);
  const sMin = spark.length ? Math.min(...spark, clamped) : clamped;
  const sMax = spark.length ? Math.max(...spark, clamped) : clamped + 1;
  const sRange = sMax - sMin || 1;
  const sparkPath = spark
    .map((val, idx) => {
      const x = (idx / Math.max(1, spark.length - 1)) * 100;
      const y = 20 - ((val - sMin) / sRange) * 18;
      return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.99 }}
      transition={{ type: "spring", stiffness: 360, damping: 28 }}
      className="md-card p-5 sm:p-6 flex flex-col justify-between"
      data-testid={testId}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {icon && (
            <div className="w-9 h-9 rounded-xl bg-[var(--md-surface)] text-[var(--md-primary)] flex items-center justify-center shrink-0">
              {icon}
            </div>
          )}
          <div>
            <h3 className="font-display font-bold text-base text-[var(--md-on-surface)]">{label}</h3>
            {subtitle && <p className="text-xs text-[var(--md-on-surface-variant)]">{subtitle}</p>}
          </div>
        </div>
        <span className={cn("px-2.5 py-1 rounded-[10px] text-xs font-semibold shrink-0", style.chipBg)}>
          {style.label}
        </span>
      </div>

      <div className="relative flex flex-col items-center my-2">
        <svg width="200" height="128" viewBox="0 0 200 128" className="overflow-visible" aria-hidden="true">
          <path
            d={trackPath}
            fill="none"
            stroke="var(--md-surface-high)"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {fillPath && (
            <path
              d={fillPath}
              fill="none"
              stroke={style.stroke}
              strokeWidth="12"
              strokeLinecap="round"
            />
          )}
          <g
            style={{
              transform: `rotate(${needleAngle.toFixed(1)}deg)`,
              transformOrigin: `${cx}px ${cy}px`,
              transition: "transform 420ms cubic-bezier(0.2,0,0,1)",
            }}
          >
            <line
              x1={cx}
              y1={cy}
              x2={cx}
              y2={cy - r * 0.78}
              stroke={style.stroke}
              strokeWidth="3"
              strokeLinecap="round"
            />
          </g>
          <circle cx={cx} cy={cy} r="7.5" fill="var(--md-card)" stroke={style.stroke} strokeWidth="2.5" />
          <circle cx={cx} cy={cy} r="2.8" fill={style.stroke} />
        </svg>

        <div className="-mt-1 text-center">
          <div className="font-mono tabular-nums text-4xl font-semibold text-[var(--md-on-surface)] leading-none">
            {display.toFixed(decimals)}
          </div>
          <div className="text-xs font-semibold text-[var(--md-on-surface-variant)] mt-1.5">{unit}</div>
        </div>
      </div>

      {spark.length >= 2 && (
        <div className="mt-3 pt-3 border-t border-[var(--md-border)]">
          <div className="flex items-center justify-between text-[11px] text-[var(--md-on-surface-variant)] mb-1.5">
            <span>Tren 24 pembacaan terakhir</span>
            <span className="font-mono tabular-nums">
              {sMin.toFixed(decimals)} s.d. {sMax.toFixed(decimals)}
            </span>
          </div>
          <svg viewBox="0 0 100 22" className="w-full h-6" preserveAspectRatio="none" aria-hidden="true">
            <path d={sparkPath} fill="none" stroke={style.stroke} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
      )}
    </motion.div>
  );
}
