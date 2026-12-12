"use client";

export interface TickerItem {
  label: string;
  value: string;
  tone?: "primary" | "secondary" | "accent" | "neutral";
}

const DOT_TONE = {
  primary: "var(--md-primary)",
  secondary: "var(--md-secondary)",
  accent: "var(--md-accent)",
  neutral: "var(--md-on-surface-variant)",
};

export function TickerStrip({ items }: { items: TickerItem[] }) {
  if (!items.length) return null;
  const doubled = [
    ...items.map((it, idx) => ({ ...it, key: `a-${idx}` })),
    ...items.map((it, idx) => ({ ...it, key: `b-${idx}` })),
  ];

  return (
    <div
      className="w-full overflow-hidden border-b border-[var(--md-border)] bg-[var(--md-surface-low)]/80"
      data-testid="status-ticker"
      aria-label="Ringkasan status sensor langsung"
    >
      <div className="flex whitespace-nowrap marquee-track py-2.5">
        {doubled.map((it) => (
          <div
            key={it.key}
            className="inline-flex items-center gap-2 px-5 text-xs font-mono tabular-nums"
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: DOT_TONE[it.tone || "neutral"] }}
            />
            <span className="text-[var(--md-on-surface-variant)] font-medium">{it.label}</span>
            <span className="text-[var(--md-on-surface)] font-semibold">{it.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
