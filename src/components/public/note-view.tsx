"use client";

import { useState, type ReactNode } from "react";
import { CodeXml, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import CopyButton from "./copy-button";

interface NoteViewProps {
  heading: ReactNode;
  description: ReactNode;
  source: string;
  children: ReactNode;
}

export default function NoteView({ heading, description, source, children }: NoteViewProps) {
  const [showSource, setShowSource] = useState(false);
  const action = showSource ? "Show preview" : "Show Markdown source";

  return (
    <>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border px-4 py-2">
        <div className="flex min-w-0 flex-[1_1_12rem] items-center gap-3">{heading}</div>
        <div className="flex flex-wrap items-center sm:gap-1 max-sm:[&_button]:text-xs max-sm:[&_svg]:hidden">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="source-toggle h-7 min-w-24 text-muted-foreground max-sm:min-w-16"
            onClick={() => setShowSource(!showSource)}
            aria-label={action}
            title={action}
          >
            {showSource ? <Eye /> : <CodeXml />}
            {showSource ? "Preview" : "Source"}
          </Button>
          <CopyButton text={source} label="Copy as Markdown" showLabelOnMobile />
        </div>
      </header>
      {description}
      {showSource ? (
        <pre className="p-4 font-mono text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere">
          <code>{source}</code>
        </pre>
      ) : (
        children
      )}
    </>
  );
}
