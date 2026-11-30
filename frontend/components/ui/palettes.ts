/**
 * Every terrazzo stone palette lives here. The cream base never changes;
 * only the stones do. To add a provider (e.g. GCP), add one entry to PROVIDERS.
 */

/** Stone colours weighted by how common they are. */
export type Palette = ReadonlyArray<readonly [color: string, weight: number]>;

type Provider = {
  label: string;
  /** Fill of the selected toggle button. */
  accent: string;
  /** Label colour on top of `accent`. */
  accentText: string;
  stones: Palette;
};

/** Cream cement base the chips are set in. */
export const TERRAZZO_BASE = "#f3ecdf";

/** Original multicolour terrazzo, shown while no provider is selected. */
export const DEFAULT_STONES: Palette = [
  ["#c8553d", 24], // terracotta
  ["#d9693a", 12], // burnt orange
  ["#d9a441", 14], // ochre
  ["#e0b54a", 8], // mustard
  ["#d8b98c", 16], // sandy beige
  ["#2f5d50", 10], // bottle green
  ["#1f3d36", 6], // deep green
  ["#7a9a8a", 5], // sage fleck
  ["#1e1e1c", 5], // near-black
];

export const PROVIDERS = {
  azure: {
    label: "Azure",
    accent: "#0078D4",
    accentText: "#ffffff",
    stones: [
      ["#a7d8fa", 10], // light sky
      ["#50a8ec", 14], // sky blue
      ["#0078d4", 24], // Azure blue (anchor)
      ["#005a9e", 16], // deep azure
      ["#003a6c", 12], // navy
      ["#0b1a2e", 6], // near-black blue
    ],
  },
  aws: {
    label: "AWS",
    accent: "#FF9900",
    accentText: "#232F3E",
    stones: [
      ["#ffd391", 12], // pale amber
      ["#ffb84d", 12], // light orange
      ["#ff9900", 24], // AWS orange (anchor)
      ["#d9661f", 16], // burnt orange
      ["#9c3d12", 10], // deep rust
      ["#232f3e", 8], // squid ink
    ],
  },
} as const satisfies Record<string, Provider>;

export type ProviderId = keyof typeof PROVIDERS;
export const PROVIDER_IDS = Object.keys(PROVIDERS) as ProviderId[];

export const stonesFor = (provider: ProviderId | null): Palette =>
  provider ? PROVIDERS[provider].stones : DEFAULT_STONES;

/**
 * Colour for a chip's `tone` (a fixed random number in [0, 1)) in a palette.
 * Because the tone stays with the chip, the same chip maps to a matching
 * weighted pick in every palette, so recolouring never needs new chips.
 */
export function stoneColor(palette: Palette, tone: number): string {
  const total = palette.reduce((sum, [, w]) => sum + w, 0);
  let r = tone * total;
  for (const [color, weight] of palette) {
    r -= weight;
    if (r <= 0) return color;
  }
  return palette[palette.length - 1][0];
}
