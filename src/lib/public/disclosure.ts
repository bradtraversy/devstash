export function setCollapsed(current: ReadonlySet<string>, id: string, collapsed: boolean) {
  if (current.has(id) === collapsed) return current;
  const next = new Set(current);
  if (collapsed) next.add(id);
  else next.delete(id);
  return next;
}
