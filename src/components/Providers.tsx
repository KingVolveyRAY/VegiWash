"use client";

import { ThemeProvider } from "next-themes";
import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/AuthContext";
import { SmoothScroll } from "@/components/SmoothScroll";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange={false}>
      <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 360, damping: 28 }}>
        <AuthProvider>
          <SmoothScroll>{children}</SmoothScroll>
          <Toaster
            position="top-right"
            richColors
            toastOptions={{
              style: {
                borderRadius: "18px",
                fontFamily: "var(--font-sans)",
              },
            }}
          />
        </AuthProvider>
      </MotionConfig>
    </ThemeProvider>
  );
}
