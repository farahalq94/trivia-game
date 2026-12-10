/** Fisher–Yates shuffle; returns a new array. */
export function shuffle<T>(items: readonly T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Shuffle, retrying so the result never matches the previous order
 * (when there is more than one way to order the items).
 */
export function shuffleUnlike<T>(items: readonly T[], previous?: readonly T[]): T[] {
  if (!previous || items.length < 2) return shuffle(items);
  let next = shuffle(items);
  while (next.every((item, i) => item === previous[i])) next = shuffle(items);
  return next;
}
