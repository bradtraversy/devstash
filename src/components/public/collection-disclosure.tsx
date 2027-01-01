"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { ChevronRight, ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setCollapsed } from "@/lib/public/disclosure";

interface DisclosureState {
  closed: ReadonlySet<string>;
  toggle: (id: string) => void;
}

const Disclosure = createContext<DisclosureState | null>(null);

interface CollectionDisclosureProps {
  anchors: string[];
  children: ReactNode;
}

export default function CollectionDisclosure({ anchors, children }: CollectionDisclosureProps) {
  const [closed, setClosed] = useState<ReadonlySet<string>>(() => new Set());

  useEffect(() => {
    function reveal() {
      let target: HTMLElement | null;
      try {
        target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      } catch {
        return;
      }
      const id = target?.closest("section[id]")?.id;
      if (!id || !target || !closed.has(id)) return;
      setClosed((prev) => setCollapsed(prev, id, false));
      requestAnimationFrame(() => target.scrollIntoView());
    }

    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, [closed]);

  const toggle = (id: string) => setClosed((prev) => setCollapsed(prev, id, !prev.has(id)));
  return (
    <Disclosure.Provider value={{ closed, toggle }}>
      {anchors.length > 1 && (
        <div className="flex justify-end gap-1 text-muted-foreground">
          <Button variant="ghost" size="sm" disabled={!closed.size} onClick={() => setClosed(new Set())}>
            <ChevronsUpDown /> Expand all
          </Button>
          <Button variant="ghost" size="sm" disabled={closed.size === anchors.length} onClick={() => setClosed(new Set(anchors))}>
            <ChevronsDownUp /> Collapse all
          </Button>
        </div>
      )}
      {children}
    </Disclosure.Provider>
  );
}

export function BlockToggle({ anchor, title }: { anchor: string; title: string }) {
  const state = useContext(Disclosure);
  if (!state) return null;
  const open = !state.closed.has(anchor);
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={`${open ? "Collapse" : "Expand"} ${title}`}
      data-block-toggle=""
      aria-expanded={open}
      onClick={() => state.toggle(anchor)}
    >
      <ChevronRight className={open ? "rotate-90" : ""} />
    </Button>
  );
}

export function ContentsLink({ anchor, children }: { anchor: string; children: ReactNode }) {
  const state = useContext(Disclosure);
  return (
    <a href={`#${anchor}`} onClick={() => {
      if (state?.closed.has(anchor)) state.toggle(anchor);
    }}>
      {children}
    </a>
  );
}
