/**
 * Display helpers for seeds.
 *
 * The database stores the overall seed (1 to 64, ranked by upvotes). The bracket has 4 regions, so the
 * NCAA style seed line is the overall seed divided by 4, rounded up: overall 1 to 4 are the four 1 seeds,
 * 17 to 20 are the 5 seeds, 45 to 48 are the 12 seeds, 61 to 64 are the 16 seeds.
 * Display only. Pairings, tiebreaks and advancement keep using the overall seed.
 */
export function seedLine(overall: number): number {
  return Math.ceil(overall / 4);
}

/** "5 seed, #20 overall" */
export function seedLabel(overall: number): string {
  return `${seedLine(overall)} seed, #${overall} overall`;
}
