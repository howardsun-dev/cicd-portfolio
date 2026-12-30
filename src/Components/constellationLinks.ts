export type Point = { x: number; y: number };

export const MAX_LINKS = 600;
export const STAR_LINK_DISTANCE = 120;
export const CURSOR_LINK_DISTANCE = 190;

/**
 * Writes line segments (two xyz vertices each) between nearby stars, and from the cursor to the
 * stars around it. Only the alpha of the rgba colors is set, fading with distance. Returns the
 * number of segments written.
 */
export function writeLinks(
  stars: Point[],
  cursor: Point | null,
  positions: Float32Array,
  colors: Float32Array,
): number {
  let count = 0;

  const connect = (a: Point, b: Point, maxDistance: number, strength: number) => {
    const distance = Math.hypot(a.x - b.x, a.y - b.y);
    if (distance >= maxDistance || count >= MAX_LINKS) return;
    positions.set([a.x, a.y, 0, b.x, b.y, 0], count * 6);
    const alpha = strength * (1 - distance / maxDistance);
    colors[count * 8 + 3] = alpha;
    colors[count * 8 + 7] = alpha;
    count += 1;
  };

  // Cursor links go first so the cap can never drop them.
  if (cursor) stars.forEach((star) => connect(cursor, star, CURSOR_LINK_DISTANCE, 1));
  stars.forEach((star, i) => {
    for (let j = i + 1; j < stars.length; j += 1) connect(star, stars[j], STAR_LINK_DISTANCE, 0.35);
  });

  return count;
}
