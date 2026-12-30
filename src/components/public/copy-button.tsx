"use client";

import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useClipboard } from "@/hooks/use-clipboard";

interface CopyButtonProps {
  text: string;
  label?: string;
  showLabelOnMobile?: boolean;
}

export default function CopyButton({ text, label = "Copy", showLabelOnMobile = false }: CopyButtonProps) {
  const { copied, copy } = useClipboard();

  return (
    <Button
      variant="ghost"
      size="sm"
      className="h-7 shrink-0 text-muted-foreground hover:text-foreground"
      onClick={() => copy(text)}
      aria-label={label}
      title={label}
    >
      {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
      <span className={showLabelOnMobile ? "grid" : "hidden sm:grid"}>
        <span className={copied ? "invisible col-start-1 row-start-1" : undefined}>{label}</span>
        {copied && <span className="col-start-1 row-start-1">Copied</span>}
      </span>
    </Button>
  );
}
