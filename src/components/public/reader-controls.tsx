"use client";

import { useState, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import CopyLink from "./copy-link";
import FullscreenButton from "./fullscreen-button";

const THEME_KEY = "devstash:reader-theme";

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  return () => window.removeEventListener("storage", notify);
}

function prefersLight() {
  try {
    return localStorage.getItem(THEME_KEY) === "light";
  } catch {
    return false;
  }
}

export default function ReaderControls() {
  const savedLight = useSyncExternalStore(subscribe, prefersLight, () => false);
  const [temporary, setTemporary] = useState<boolean>();
  const light = temporary ?? savedLight;
  const label = light ? "Switch to dark mode" : "Switch to light mode";

  function switchTheme() {
    try {
      localStorage.setItem(THEME_KEY, light ? "dark" : "light");
      setTemporary(undefined);
      window.dispatchEvent(new StorageEvent("storage", { key: THEME_KEY }));
    } catch {
      setTemporary(!light);
    }
  }

  return (
    <div className="flex items-center gap-1" data-reader-theme={light ? "light" : "dark"}>
      <Button variant="ghost" size="icon-sm" title={label} aria-label={label} onClick={switchTheme}>
        {light ? <Moon /> : <Sun />}
      </Button>
      <FullscreenButton />
      <CopyLink />
    </div>
  );
}
