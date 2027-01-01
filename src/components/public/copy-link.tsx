"use client";

import { Check, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useClipboard } from "@/hooks/use-clipboard";
import { sharedLink } from "@/lib/public/links";

interface CopyLinkProps {
  anchor?: string;
  label?: string;
}

export default function CopyLink({ anchor, label = "Copy link" }: CopyLinkProps) {
  const { copied, copy } = useClipboard();

  return (
    <Button
      variant="ghost"
      size="sm"
      className="h-8 text-muted-foreground"
      title={label}
      aria-label={label}
      onClick={() => copy(sharedLink(window.location, anchor), "Link copied")}
    >
      {copied ? <Check className="text-emerald-500" /> : <Link2 />}
      {!anchor && <span>Copy link</span>}
    </Button>
  );
}
