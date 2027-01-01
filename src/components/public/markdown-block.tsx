import Contents from "./contents";
import { isValidElement, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Hash } from "lucide-react";
import { fenceCopyText, fenceFromCodeProps } from "@/lib/public/fence";
import { nodeText, rehypeHeadingIds } from "@/lib/public/headings";
import CodeBlock from "./code-block";
import CodeFence from "./code-fence";

interface MarkdownBlockProps {
  content: string;
  /** Keeps heading ids unique when several blocks share a page, e.g. `b3-`. */
  headingIdPrefix?: string;
  legacyPrefix?: string;
  includeContents?: boolean;
}

type CodeProps = { className?: string; children?: ReactNode };

// react-markdown renders a fence as <pre><code class="language-x">; the pre is replaced by a Shiki
// block so fenced code in a note matches a snippet block. Inline code keeps the default element.
function FencedPre({ children }: { children?: ReactNode }) {
  if (!isValidElement<CodeProps>(children)) {
    return <pre>{children}</pre>;
  }
  const fence = fenceFromCodeProps(children.props);
  return (
    <CodeFence language={fence.language} copyText={fenceCopyText(fence)}>
      <CodeBlock code={fence.code} language={fence.language} />
    </CodeFence>
  );
}

type HeadingTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

function anchoredHeading(Tag: HeadingTag, prefix: string, legacyPrefix?: string) {
  return function AnchoredHeading({
    id,
    className,
    children,
  }: {
    id?: string;
    className?: string;
    children?: ReactNode;
  }) {
    // Headings that arrive with a class, like the hidden footnotes label, keep their markup and get no link.
    if (!id || className) {
      return (
        <Tag id={id} className={className}>
          {children}
        </Tag>
      );
    }
    // ":" never appears in a slug, so the label id cannot collide with another heading's id.
    const labelId = `${id}:text`;
    return (
      <Tag id={id} aria-labelledby={labelId} className="group/heading scroll-mt-6">
        {legacyPrefix && <span id={legacyPrefix + id.slice(prefix.length)} className="scroll-mt-6" />}
        <span id={labelId}>{children}</span>
        <a
          href={`#${id}`}
          className="ml-2 inline-block align-middle text-muted-foreground no-underline opacity-0 transition-opacity hover:text-foreground focus:opacity-100 group-hover/heading:opacity-100"
          aria-label={`Link to ${nodeText(children)}`}
          title="Link to this section"
        >
          <Hash className="h-4 w-4" />
        </a>
      </Tag>
    );
  };
}

export default function MarkdownBlock({ content, headingIdPrefix = "", legacyPrefix, includeContents = false }: MarkdownBlockProps) {
  const components: Components = { pre: FencedPre, nav: Contents };
  for (const tag of ["h1", "h2", "h3", "h4", "h5", "h6"] as const) {
    components[tag] = anchoredHeading(tag, headingIdPrefix, legacyPrefix);
  }
  return (
    <div className="prose reader-dark:prose-invert max-w-none p-4">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[[rehypeHeadingIds, headingIdPrefix, includeContents]]}
        components={components}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
