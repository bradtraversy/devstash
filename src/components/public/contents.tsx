import type { ReactNode } from "react";
import { ChevronRight, List } from "lucide-react";

export default function Contents({ children }: { children?: ReactNode }) {
  return (
    <details className="not-prose group/contents rounded-lg border border-border bg-card text-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-4 py-3 font-medium hover:bg-muted/50">
        <List size={16} />
        Contents
        <ChevronRight size={16} className="ml-auto group-open/contents:rotate-90" />
      </summary>
      <nav
        aria-label="Contents"
        className="grid max-h-[50vh] overflow-y-auto border-t border-border p-2 [&_a]:rounded-md [&_a]:px-3 [&_a]:py-2 [&_a]:wrap-anywhere [&_a]:text-muted-foreground [&_a:hover]:bg-muted [&_a:hover]:text-foreground"
      >
        {children}
      </nav>
    </details>
  );
}
