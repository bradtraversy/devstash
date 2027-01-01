"use client";

import { useEffect, useState } from "react";
import { Maximize, Minimize } from "lucide-react";
import { Button } from "@/components/ui/button";
import { enterReader } from "@/lib/public/fullscreen";

export default function FullscreenButton() {
  const [mode, setMode] = useState<"fullscreen" | "expanded" | null>(null);
  const label = mode ? "Exit reading mode" : "Read fullscreen";

  useEffect(() => {
    if (!mode) return;
    function onChange() {
      if (!document.fullscreenElement) setMode(null);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && mode === "expanded") setMode(null);
    }
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("keydown", onKey);
      if (mode === "fullscreen" && document.fullscreenElement === document.documentElement) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, [mode]);

  return (
    <Button
      variant={mode ? "outline" : "ghost"}
      size="icon-sm"
      className={mode ? "fixed right-4 bottom-4 z-50 size-10 bg-card shadow-md" : undefined}
      title={label}
      aria-label={label}
      data-reading={mode ?? undefined}
      onClick={async () => setMode(mode ? null : await enterReader(document))}
    >
      {mode ? <Minimize /> : <Maximize />}
    </Button>
  );
}
