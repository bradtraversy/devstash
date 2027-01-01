interface ReaderDocument {
  documentElement: Pick<HTMLElement, 'requestFullscreen'>;
  fullscreenEnabled: boolean;
  fullscreenElement: Element | null;
}

export async function enterReader(doc: ReaderDocument): Promise<'fullscreen' | 'expanded'> {
  if (doc.fullscreenEnabled && !doc.fullscreenElement) {
    try {
      await doc.documentElement.requestFullscreen();
      return 'fullscreen';
    } catch {
      // Embedded browsers can reject fullscreen even when the API is available.
    }
  }
  return 'expanded';
}
