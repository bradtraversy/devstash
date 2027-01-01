export function blockAnchor(itemId: string): string {
  return `item-${itemId}`;
}

export function sharedLink(location: Pick<Location, 'origin' | 'pathname'>, anchor?: string): string {
  const url = new URL(location.origin);
  url.pathname = location.pathname;
  url.hash = anchor ?? '';
  return url.href;
}
