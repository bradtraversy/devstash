import { expect, it, vi } from 'vitest';
import { enterReader } from './fullscreen';

function readerDocument(enabled = true) {
  const request = vi.fn().mockResolvedValue(undefined);
  const documentElement = { requestFullscreen: request };
  return { documentElement, fullscreenEnabled: enabled, fullscreenElement: null };
}

it('enters native fullscreen when supported', async () => {
  const doc = readerDocument();
  expect(await enterReader(doc)).toBe('fullscreen');
  expect(doc.documentElement.requestFullscreen).toHaveBeenCalledOnce();
});

it('expands in the tab if the browser rejects or lacks fullscreen', async () => {
  const doc = readerDocument();
  vi.mocked(doc.documentElement.requestFullscreen).mockRejectedValueOnce(new Error('Denied'));
  expect(await enterReader(doc)).toBe('expanded');
  const unsupported = readerDocument(false);
  expect(await enterReader(unsupported)).toBe('expanded');
  expect(unsupported.documentElement.requestFullscreen).not.toHaveBeenCalled();
});
