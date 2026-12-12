"use client";

import { useEffect, useState } from "react";

interface LiveWaveformProps {
  active?: boolean;
  bars?: number;
}

export function LiveWaveform({ active = false, bars = 18 }: LiveWaveformProps) {
  const [heights, setHeights] = useState<number[]>(() =>
    Array.from({ length: bars }, (_, idx) => (active ? 0.35 + ((idx % 5) * 0.12) : 0.18))
  );

  useEffect(() => {
    if (!active) {
      setHeights(Array.from({ length: bars }, () => 0.18));
      return;
    }
    const id = setInterval(() => {
      setHeights((prev) => prev.map(() => 0.22 + Math.random() * 0.78));
    }, 200);
    return () => clearInterval(id);
  }, [active, bars]);

  return (
    <div className="flex items-end gap-[3px] h-9" aria-hidden="true">
      {heights.map((h, i) => (
        <span
          key={i}
          className="w-[3px] rounded-full transition-all duration-200"
          style={{
            height: `${Math.round(h * 100)}%`,
            backgroundColor: active ? "var(--md-primary)" : "var(--md-border)",
            opacity: active ? 0.55 + h * 0.45 : 0.5,
          }}
        />
      ))}
    </div>
  );
}
