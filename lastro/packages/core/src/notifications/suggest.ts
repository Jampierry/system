const tokens = (s: string): Set<string> =>
  new Set(
    s
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z]+/g, ' ')
      .split(' ')
      .filter((t) => t.length >= 2),
  );

const MIN_SIMILARITY = 0.5;

/** Sugere a categoria que você mais usou para estabelecimentos de nome parecido. */
export function suggestCategory(
  merchant: string,
  history: Array<{ merchant: string; categoryId: string }>,
): string | null {
  const target = tokens(merchant);
  if (target.size === 0) return null;
  const score = new Map<string, number>();
  for (const h of history) {
    const other = tokens(h.merchant);
    const shared = [...target].filter((t) => other.has(t)).length;
    const similarity = shared / (target.size + other.size - shared);
    if (similarity >= MIN_SIMILARITY) score.set(h.categoryId, (score.get(h.categoryId) ?? 0) + similarity);
  }
  let best: string | null = null;
  let top = 0;
  for (const [id, s] of score) {
    if (s > top) { best = id; top = s; }
  }
  return best;
}
