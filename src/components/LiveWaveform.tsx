"use client";

import { useEffect, useState } from "react";

interface LiveWaveformProps {
  active?: boolean;
  bars?: number;
}

export function LiveWaveform({ active = false, bars = 18 }: LiveWaveformProps) {
  const [scales, setScales] = useState<number[]>(() =>
    Array.from({ length: bars }, (_, idx) => (active ? 0.35 + (idx % 5) * 0.12 : 0.18))
  );

  useEffect(() => {
    if (!active) {
      setScales(Array.from({ length: bars }, () => 0.18));
      return;
    }
    const id = setInterval(() => {
      setScales((prev) => prev.map(() => 0.22 + Math.random() * 0.78));
    }, 200);
    return () => clearInterval(id);
  }, [active, bars]);

  return (
    <div className="flex items-end gap-[3px] h-9" aria-hidden="true">
      {scales.map((s, i) => (
        <span
          key={i}
          className="w-[3px] h-full rounded-full origin-bottom transition-[transform,opacity] duration-200 will-change-transform"
          style={{
            transform: `scaleY(${s.toFixed(3)})`,
            backgroundColor: active ? "var(--md-primary)" : "var(--md-border)",
            opacity: active ? 0.55 + s * 0.45 : 0.5,
          }}
        />
      ))}
    </div>
  );
}
