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
 * Where the right answer goes in each of `count` questions with `slots`
 * options: every slot gets used before any repeats, and no two questions
 * in a row share a slot.
 */
export function answerSlots(count: number, slots = 4): number[] {
  const all = Array.from({ length: slots }, (_, i) => i);
  const out: number[] = [];
  while (out.length < count) {
    let round = shuffle(all);
    while (slots > 1 && round[0] === out[out.length - 1]) round = shuffle(all);
    out.push(...round);
  }
  return out.slice(0, count);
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
