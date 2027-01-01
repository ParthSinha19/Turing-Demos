export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const touches = (a: Box, b: Box) =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/** Greedy pick: lowest priority number first, skipping anything that would overlap. */
export function pickVisible<T extends { priority: number; rect: Box }>(
  items: T[],
  blocked: Box[],
): Set<T> {
  const taken = [...blocked];
  const shown = new Set<T>();
  for (const item of [...items].sort((a, b) => a.priority - b.priority)) {
    if (taken.some((box) => touches(box, item.rect))) continue;
    taken.push(item.rect);
    shown.add(item);
  }
  return shown;
}
