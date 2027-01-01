"use client";

import { useCallback, useEffect, useRef, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { BookmarkPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { saveSharedCollection, saveSharedItem } from "@/actions/save";
import { blockAnchor } from "@/lib/public/links";
import { UNAUTHORIZED_ERROR } from "@/lib/constants/action-errors";

export type SaveTarget =
  | { kind: "item"; shortId: string }
  | { kind: "member"; handle: string; slug: string; itemId: string }
  | { kind: "collection"; handle: string; slug: string };

interface SaveButtonProps {
  target: SaveTarget;
  /** Icon plus `Save`, for the collection header's action group. */
  compact?: boolean;
}

const LABEL = "Save to your stash";

// Set on the return URL from sign-in so the save the viewer started finishes without a second click.
const SAVE_QUERY = "save";

// Match each sign-in return to a short-lived intent, including when session storage is full.
function memberIntent(pathname: string, key: string, nonce: string) {
  return `__Host-ds-save-${nonce}=${encodeURIComponent(pathname + "#" + key)}`;
}

interface Outcome {
  message: string;
  href: string;
}

async function runSave(target: SaveTarget): Promise<{ error: string } | Outcome> {
  if (target.kind !== "collection") {
    const result = await saveSharedItem(target.kind === "item"
      ? { shortId: target.shortId }
      : { handle: target.handle, slug: target.slug, itemId: target.itemId }
    );
    if (!result.success || !result.data) {
      return { error: result.error ?? "Failed to save item" };
    }
    return { message: "Saved to your stash", href: `/items/${result.data.typeName}s` };
  }

  const result = await saveSharedCollection({ handle: target.handle, slug: target.slug });
  if (!result.success || !result.data) {
    return { error: result.error ?? "Failed to save collection" };
  }
  const { collectionId, copied, skipped } = result.data;
  const noun = copied === 1 ? "item" : "items";
  const files = skipped > 0 ? `, ${skipped} ${skipped === 1 ? "file" : "files"} skipped` : "";
  return {
    message: `Saved ${copied} ${noun} to your stash${files}`,
    href: `/collections/${collectionId}`,
  };
}

export default function SaveButton({ target, compact = false }: SaveButtonProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const resumed = useRef(false);
  const key = target.kind === "member" ? blockAnchor(target.itemId) : "1";
  const label = target.kind === "member" ? "Save item" : LABEL;

  // A resumed save that finds no session stays quiet: the viewer came back without signing in.
  const save = useCallback((resume: boolean) => {
    startTransition(async () => {
      const outcome = await runSave(target);

      if ("error" in outcome) {
        if (outcome.error === UNAUTHORIZED_ERROR) {
          if (resume) return;
          let returnTo = `${pathname}?${SAVE_QUERY}=${encodeURIComponent(key)}`;
          if (target.kind === "member") {
            const nonce = crypto.randomUUID();
            document.cookie = `${memberIntent(pathname, key, nonce)}; Path=/; Max-Age=600; SameSite=Lax; Secure`;
            returnTo += `&intent=${nonce}`;
          }
          router.push(`/sign-in?callbackUrl=${encodeURIComponent(returnTo)}`);
          return;
        }
        toast.error(outcome.error);
        return;
      }

      toast.success(outcome.message, {
        action: { label: "Open", onClick: () => router.push(outcome.href) },
      });
    });
  }, [key, pathname, router, target]);

  useEffect(() => {
    if (resumed.current) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get(SAVE_QUERY) !== key) return;
    if (target.kind === "member") {
      const nonce = params.get("intent");
      if (!nonce || !/^[a-f0-9-]{36}$/.test(nonce)) return;
      const expected = memberIntent(pathname, key, nonce);
      if (!document.cookie.split("; ").includes(expected)) return;
      document.cookie = `__Host-ds-save-${nonce}=; Path=/; Max-Age=0; SameSite=Lax; Secure`;
      params.delete("intent");
    }

    resumed.current = true;
    params.delete(SAVE_QUERY);
    const query = params.toString();
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`
    );
    save(true);
  }, [key, pathname, save, target.kind]);

  return (
    <Button
      variant="outline"
      size="sm"
      className={compact ? "h-7" : undefined}
      onClick={() => save(false)}
      disabled={pending}
      aria-label={label}
      title={label}
    >
      {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <BookmarkPlus className="h-4 w-4" />}
      {compact ? <span className="hidden sm:inline">Save</span> : label}
    </Button>
  );
}
