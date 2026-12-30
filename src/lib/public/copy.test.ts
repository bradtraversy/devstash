import { describe, it, expect } from 'vitest';
import { commandCopyText, itemCopyText } from './copy';

describe('commandCopyText', () => {
  it('strips a leading prompt from every line', () => {
    expect(commandCopyText('$ npm install\n$ npm run dev')).toBe('npm install\nnpm run dev');
  });

  it('leaves lines without a prompt and inner dollar signs alone', () => {
    expect(commandCopyText('echo $HOME\n  $ indented\ncost $ 5')).toBe(
      'echo $HOME\n  $ indented\ncost $ 5'
    );
  });

  it('keeps a bare dollar sign line', () => {
    expect(commandCopyText('$\n$ ls')).toBe('$\nls');
  });

  it('returns an empty string for missing content', () => {
    expect(commandCopyText(null)).toBe('');
    expect(commandCopyText(undefined)).toBe('');
    expect(commandCopyText('')).toBe('');
  });
});

describe('itemCopyText', () => {
  const note = {
    itemType: { name: 'note', icon: 'StickyNote', color: '#fde047' },
    content: '## Setup\n\n- **Install**\n\n```sh\n$ npm ci\n```\n',
    url: null,
    fileUrl: null,
  };

  it('keeps the complete Markdown source including prompts inside fences and trailing whitespace', () => {
    expect(itemCopyText(note)).toBe(note.content);
  });

  it('only strips shell prompts for command items', () => {
    const item = { ...note, content: '$ npm ci' };
    expect(itemCopyText({ ...item, itemType: { ...item.itemType, name: 'command' } })).toBe('npm ci');
    expect(itemCopyText({ ...item, itemType: { ...item.itemType, name: 'prompt' } })).toBe('$ npm ci');
  });
});
