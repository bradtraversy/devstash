"use client";

import { useState } from "react";
import { Download, FileArchive } from "lucide-react";
import { toast } from "sonner";
import { collectionZip, type SourceFile } from "@/lib/public/downloads";

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

const style = "inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground";

export function SourceDownload({ file }: { file: SourceFile }) {
  return (
    <button
      className={style}
      title={file.name}
      onClick={() => download(new Blob([file.text], { type: "application/octet-stream" }), file.name)}
    >
      <Download size={16} /> Download source
    </button>
  );
}

interface ArchiveDownloadProps {
  slug: string;
  files: SourceFile[];
}

export function ArchiveDownload({ slug, files }: ArchiveDownloadProps) {
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      const bytes = await collectionZip(files);
      download(new Blob([bytes], { type: "application/zip" }), `${slug}.zip`);
    } catch {
      toast.error("Could not create the ZIP. Try downloading Markdown instead.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button className={style} onClick={save} disabled={busy}>
      <FileArchive size={16} /> {busy ? "Preparing ZIP" : "Download ZIP"}
    </button>
  );
}
