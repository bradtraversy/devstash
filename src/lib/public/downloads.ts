import type { PublicItem } from '@/lib/db/public';
import { languageFileName } from '@/lib/languages';
import { slugify } from '@/lib/slugs';
import { commandCopyText } from './copy';

export interface SourceFile {
  name: string;
  text: string;
}

type SourceItem = Pick<PublicItem, 'itemType' | 'title' | 'content' | 'url' | 'fileUrl' | 'language' | 'fileName' | 'fileSize'>;

export function sourceFile(item: SourceItem): SourceFile {
  const { title, content, itemType } = item;
  const type = itemType.name;
  const extension = type === 'snippet' ? languageFileName(item.language, content) : null;
  const text = content ?? '';
  if (extension === 'Dockerfile') return { name: 'Dockerfile', text };

  const suffix = typeof extension === 'string' ? extension : type === 'note' ? '.md' : type === 'command' ? '.sh' : '.txt';
  const stem = title.toLowerCase().endsWith(suffix) ? title.slice(0, -suffix.length) : title;
  const name = (slugify(stem) || 'resource') + suffix;

  switch (type) {
    case 'command':
      return { name, text: commandCopyText(content) };
    case 'link':
      return { name, text: item.url ?? '' };
    case 'image':
      return { name, text: item.fileUrl ?? '' };
    case 'file': {
      const label = item.fileName ?? title;
      return { name, text: item.fileSize == null ? label : `${label} (${item.fileSize} bytes)` };
    }
    default:
      return { name, text };
  }
}

export async function collectionZip(files: SourceFile[]) {
  const { zipSync, strToU8 } = await import('fflate');
  const entries = files.map(({ name, text }, index) => [
    `${String(index + 1).padStart(3, '0')}-${name}`,
    strToU8(text),
  ]);
  return zipSync(Object.fromEntries(entries), { level: 0 });
}
