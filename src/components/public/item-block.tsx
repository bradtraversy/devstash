import SaveButton from "./save-button";
import { sourceFile } from "@/lib/public/downloads";
import { isCopyableType, isTextType } from "@/lib/constants/item-types";
import { SourceDownload } from "./source-download";
import { BlockToggle } from "./collection-disclosure";
import CopyLink from "./copy-link";
import { blockAnchor } from "@/lib/public/links";
import { Code } from "lucide-react";
import { ITEM_TYPE_ICONS } from "@/lib/constants/item-types";
import { COMMAND_LANGUAGE, languageLabel, snippetFileLabel } from "@/lib/languages";
import { itemCopyText } from "@/lib/public/copy";
import type { PublicItem } from "@/lib/db/public";
import CopyButton from "./copy-button";
import CodeBlock from "./code-block";
import MarkdownBlock from "./markdown-block";
import NoteView from "./note-view";
import LinkBlock from "./link-block";
import { FileBlock, ImageBlock, isRenderableImage } from "./media-block";

interface ItemBlockProps {
  item: PublicItem;
  /** 1-based position inside a collection page; drives the #b{n} anchor. */
  position?: number;
  /** The block is the whole page: the title is the h1 and there is no anchor. */
  standalone?: boolean;
  lineLinks?: boolean;
  collection?: { handle: string; slug: string };
  /** Overrides the title's heading level where the block sits inside another page's outline. */
  headingLevel?: "h1" | "h2" | "h3" | "h4";
}

function labelFor(item: PublicItem): string | null {
  switch (item.itemType.name) {
    case "snippet":
      return snippetFileLabel(item.language, item.content);
    case "command":
      return "Terminal";
    default:
      return null;
  }
}

interface BlockBodyProps extends Pick<ItemBlockProps, "item" | "position" | "lineLinks"> {
  anchor: string | null;
}

function BlockBody({ item, anchor, position, lineLinks }: BlockBodyProps) {
  switch (item.itemType.name) {
    case "snippet":
      return (
        <CodeBlock
          code={item.content ?? ""}
          language={item.language}
          linePrefix={lineLinks ? (anchor ? `${anchor}-` : "") : undefined}
        />
      );
    case "command":
      return <CodeBlock code={item.content ?? ""} language={COMMAND_LANGUAGE} />;
    case "link":
      return item.url ? <LinkBlock title={item.title} url={item.url} /> : null;
    case "image":
      return isRenderableImage(item) ? <ImageBlock item={item} /> : <FileBlock item={item} />;
    case "file":
      return <FileBlock item={item} />;
    default:
      return item.content ? (
        <MarkdownBlock
          content={item.content}
          includeContents={!anchor && item.itemType.name === "note"}
          headingIdPrefix={anchor ? `${anchor}-` : ""}
          legacyPrefix={anchor ? `b${position}-` : undefined}
        />
      ) : null;
  }
}

interface BlockHeadingProps extends Pick<ItemBlockProps, "item" | "standalone" | "headingLevel"> {
  anchor: string | null;
}

function BlockHeading({ item, standalone, headingLevel, anchor }: BlockHeadingProps) {
  const Heading = headingLevel ?? (standalone ? "h1" : "h2");
  const IconComponent = ITEM_TYPE_ICONS[item.itemType.icon] ?? Code;
  const label = labelFor(item);

  return (
    <>
      {anchor && <BlockToggle anchor={anchor} title={item.title} />}
      <IconComponent className="h-4 w-4 shrink-0" style={{ color: item.itemType.color }} />
      <Heading
        className={`min-w-0 flex-1 wrap-anywhere font-mono font-medium text-foreground ${standalone ? "text-base" : "text-sm"}`}
      >
        {item.title}
      </Heading>
      {label && (
        <span
          className="hidden shrink-0 font-mono text-xs text-muted-foreground sm:inline"
          title={item.itemType.name === "snippet" ? languageLabel(item.language) : undefined}
        >
          {item.itemType.name === "snippet" ? (
            <>
              <span aria-hidden="true">{label}</span>
              <span className="sr-only">{languageLabel(item.language)}</span>
            </>
          ) : (
            label
          )}
        </span>
      )}
      {anchor && <CopyLink anchor={anchor} label={`Copy link to ${item.title}`} />}
    </>
  );
}

export default function ItemBlock({ item, position, standalone = false, headingLevel, lineLinks, collection }: ItemBlockProps) {
  const anchor = !standalone && position !== undefined ? blockAnchor(item.id) : null;
  const copyText = itemCopyText(item);
  const heading = (
    <BlockHeading item={item} standalone={standalone} headingLevel={headingLevel} anchor={anchor} />
  );
  const description = item.description && (
    <p className="px-4 pt-3 text-sm text-muted-foreground">{item.description}</p>
  );
  const body = <BlockBody item={item} anchor={anchor} position={position} lineLinks={lineLinks} />;

  return (
    <section
      id={anchor ?? undefined}
      className="shared-block group scroll-mt-6 overflow-hidden rounded-lg border border-border bg-card"
    >
      {anchor && <span id={`b${position}`} className="block scroll-mt-6" />}
      {item.itemType.name === "note" ? (
        <NoteView heading={heading} description={description} source={copyText ?? ""}>
          {body}
        </NoteView>
      ) : (
        <>
          <header className="flex items-center gap-1 sm:gap-3 border-b border-border px-4 py-2">
            {heading}
            {copyText !== null && <CopyButton text={copyText} />}
          </header>
          {description}
          {body}
        </>
      )}
      {anchor && (isTextType(item.itemType.name) || (collection && isCopyableType(item.itemType.name))) && (
        <footer className="flex flex-wrap items-center gap-3 border-t border-border px-4 py-2">
          {collection && <SaveButton target={{ kind: "member", ...collection, itemId: item.id }} />}
          {isTextType(item.itemType.name) && <SourceDownload file={sourceFile(item)} />}
        </footer>
      )}
    </section>
  );
}
