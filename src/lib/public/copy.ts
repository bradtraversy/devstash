import type { PublicItem } from '@/lib/db/public';

/** Clipboard text for a command block: a leading "$ " prompt is dropped from every line. */
export function commandCopyText(content: string | null | undefined): string {
  if (!content) return '';
  return content
    .split('\n')
    .map((line) => line.replace(/^\$ /, ''))
    .join('\n');
}

export function itemCopyText(
  item: Pick<PublicItem, 'itemType' | 'content' | 'url' | 'fileUrl'>
): string | null {
  switch (item.itemType.name) {
    case 'command':
      return commandCopyText(item.content);
    case 'link':
      return item.url;
    case 'image':
      return item.fileUrl;
    case 'file':
      return null;
    default:
      return item.content ?? '';
  }
}
