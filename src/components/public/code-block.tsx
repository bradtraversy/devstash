import { highlightCode } from "@/lib/public/highlight";
import { SHIKI_HTML_CLASS } from "./code-fence";

interface CodeBlockProps {
  code: string;
  language: string | null;
  linePrefix?: string;
}

export default async function CodeBlock({ code, language, linePrefix }: CodeBlockProps) {
  const html = await highlightCode(code, language, linePrefix);

  return (
    <div
      className={SHIKI_HTML_CLASS}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
