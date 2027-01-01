import { expect, it } from 'vitest';
import { strFromU8, unzipSync } from 'fflate';
import { sourceFile, collectionZip } from './downloads';

function sample(name: string, title: string, language: string | null = null) {
  return { title, language, itemType: { name, icon: '', color: '' }, content: '$ hello\n', url: null, fileUrl: null, fileName: null, fileSize: null };
}

it('downloads source with its original whitespace and a safe file name', () => {
  expect(sourceFile(sample('note', '../My note.md'))).toEqual({ name: 'my-note.md', text: '$ hello\n' });
  expect(sourceFile(sample('command', 'Run'))).toEqual({ name: 'run.sh', text: 'hello\n' });
  expect(sourceFile(sample('prompt', 'Plan')).name).toBe('plan.txt');
  expect(sourceFile(sample('snippet', 'App.ts', 'typescript')).name).toBe('app.ts');
  expect(sourceFile(sample('snippet', 'App', 'dockerfile')).name).toBe('Dockerfile');
  expect(sourceFile(sample('snippet', 'App', '../bad')).name).toBe('app.txt');
});

it('keeps duplicate titles, Unicode and link references in separate ordered ZIP entries', async () => {
  const note = sourceFile({ ...sample('note', 'Intro'), content: '## Résumé' });
  const image = sourceFile({ ...sample('image', 'Photo'), fileUrl: 'https://example.org/photo.jpg' });
  const files = unzipSync(await collectionZip([note, note, image]));
  expect(Object.keys(files)).toEqual(['001-intro.md', '002-intro.md', '003-photo.txt']);
  expect(strFromU8(files['002-intro.md'])).toBe(note.text);
  expect(strFromU8(files['003-photo.txt'])).toBe('https://example.org/photo.jpg');
});

it('keeps attachment URLs out of browser props and the ZIP', async () => {
  const file = sourceFile({
    ...sample('file', 'Guide'),
    fileName: 'original.pdf',
    fileSize: 23,
    fileUrl: 'https://example.org/private-object',
  });
  expect(file).toEqual({ name: 'guide.txt', text: 'original.pdf (23 bytes)' });
  const files = unzipSync(await collectionZip([file]));
  expect(strFromU8(files['001-guide.txt'])).toBe('original.pdf (23 bytes)');
});
