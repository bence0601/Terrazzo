/**
 * Procedural terrazzo: irregular stone chips scattered over a surface.
 * Shared by the Start Building button (fresh random pattern per click) and the
 * navbar (seeded, so server and client always render the same pattern).
 * Colours come from palettes.ts.
 */

import { DEFAULT_STONES, stoneColor, type Palette } from "./palettes";

export type Chip = {
  /** SVG `points` attribute. */
  points: string;
  /** Same outline as flat [x0, y0, x1, y1, …] numbers, for canvas drawing. */
  coords: number[];
  /** Colour in the palette the chips were generated with. */
  fill: string;
  /** Fixed random number in [0, 1) that picks the chip's colour in any palette (see stoneColor). */
  tone: number;
  /** Chip centre, e.g. to time when an animation front reaches it. */
  x: number;
  y: number;
};

/** Returns a float in [0, 1). */
export type Rng = () => number;

/** Small deterministic PRNG (mulberry32) for patterns that must be stable. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Scatter chips over a w × h surface: many tiny flecks, some medium chips and
 * a few large shards. Larger chips avoid overlapping each other.
 *
 * - `rng`: random source; pass `seededRng(n)` for a stable pattern.
 * - `scale`: length the chip sizes are relative to (defaults to h).
 * - `density`: multiplier on the number of chips (1 = the button's look).
 * - `palette`: stone colours (see palettes.ts); defaults to the multicolour one.
 */
export function generateChips(
  w: number,
  h: number,
  {
    rng = Math.random,
    scale = h,
    density = 1,
    palette = DEFAULT_STONES,
  }: { rng?: Rng; scale?: number; density?: number; palette?: Palette } = {},
): Chip[] {
  const rand = (min: number, max: number) => min + rng() * (max - min);

  // Irregular, angular shard: jittered vertices around a centre, stretched and rotated.
  const shard = (cx: number, cy: number, r: number, vertices: number) => {
    const stretch = rand(1, 1.9);
    const rotation = rand(0, Math.PI * 2);
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    const coords: number[] = [];
    for (let i = 0; i < vertices; i++) {
      const a = ((i + rand(-0.3, 0.3)) / vertices) * Math.PI * 2;
      const d = r * rand(0.55, 1);
      const x = Math.cos(a) * d * stretch;
      const y = Math.sin(a) * d;
      coords.push(
        Math.round((cx + x * cos - y * sin) * 10) / 10,
        Math.round((cy + x * sin + y * cos) * 10) / 10,
      );
    }
    return coords;
  };

  // Counts scale with area measured in units of `scale`, so density is size-independent.
  const unitArea = ((w * h) / (scale * scale)) * density;
  const tiers = [
    { count: Math.round(unitArea * 4), rMin: 0.12, rMax: 0.24, verts: [4, 6] },
    { count: Math.round(unitArea * 14), rMin: 0.05, rMax: 0.1, verts: [5, 7] },
    { count: Math.round(unitArea * 65), rMin: 0.012, rMax: 0.035, verts: [4, 6] },
  ];
  const placed: Array<{ x: number; y: number; r: number }> = [];
  const chips: Chip[] = [];

  for (const tier of tiers) {
    for (let n = 0; n < tier.count; n++) {
      const r = scale * rand(tier.rMin, tier.rMax);
      const isFleck = r < scale * 0.04;
      let x = 0;
      let y = 0;
      for (let attempt = 0; attempt < 10; attempt++) {
        x = rand(-r * 0.5, w + r * 0.5);
        y = rand(-r * 0.5, h + r * 0.5);
        if (isFleck) break; // flecks may land anywhere
        if (!placed.some((p) => Math.hypot(p.x - x, p.y - y) < (p.r + r) * 0.95)) break;
      }
      if (!isFleck) placed.push({ x, y, r });
      const verts = Math.round(rand(tier.verts[0], tier.verts[1]));
      const coords = shard(x, y, r, verts);
      const points = coords
        .reduce<string[]>((acc, v, i) => (i % 2 ? acc : [...acc, `${v},${coords[i + 1]}`]), [])
        .join(" ");
      const tone = rng();
      chips.push({ points, coords, fill: stoneColor(palette, tone), tone, x, y });
    }
  }
  return chips;
}
