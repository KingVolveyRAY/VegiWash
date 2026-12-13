"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { cn } from "@/lib/utils";

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface WordRevealProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "p";
  className?: string;
  accentWord?: string;
  accentClassName?: string;
  immediate?: boolean;
  delay?: number;
}

/**
 * StrictMode-proof GSAP + ScrollTrigger word-by-word reveal headline.
 * Animates GPU-only yPercent (110 -> 0) and opacity (0 -> 1) and honors prefers-reduced-motion.
 */
export function WordReveal({
  text,
  as: Tag = "h2",
  className,
  accentWord,
  accentClassName = "text-[var(--md-primary)]",
  immediate = false,
  delay = 0,
}: WordRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const words = text.split(/\s+/).filter(Boolean);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const el = containerRef.current;
        const targets = el?.querySelectorAll(".gsap-word-inner");
        if (!el || !targets || !targets.length) return;

        if (immediate) {
          gsap.fromTo(
            targets,
            { yPercent: 110, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.62,
              delay,
              stagger: 0.055,
              ease: "power3.out",
            }
          );
        } else {
          gsap.fromTo(
            targets,
            { yPercent: 110, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.62,
              stagger: 0.055,
              ease: "power3.out",
              scrollTrigger: {
                trigger: el,
                start: "top 92%",
                once: true,
              },
            }
          );
        }
      });
      return () => mm.revert();
    },
    { scope: containerRef, dependencies: [text, immediate, delay] }
  );

  return (
    <div ref={containerRef}>
      <Tag className={cn("font-display leading-[1.06] tracking-tight", className)} aria-label={text}>
        {words.map((word, idx) => {
          const isAccent =
            accentWord &&
            word.toLowerCase().replace(/[^a-z0-9]/gi, "") ===
              accentWord.toLowerCase().replace(/[^a-z0-9]/gi, "");
          return (
            <span
              key={`${word}-${idx}`}
              className="inline-block overflow-hidden align-bottom py-[0.06em] mr-[0.28em] last:mr-0"
              aria-hidden="true"
            >
              <span className={cn("gsap-word-inner inline-block will-change-transform", isAccent && accentClassName)}>
                {word}
              </span>
            </span>
          );
        })}
      </Tag>
    </div>
  );
}
