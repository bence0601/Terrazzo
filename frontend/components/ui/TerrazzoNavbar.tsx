"use client";
import { useEffect, useRef, useState } from "react";
import { stoneColor, stonesFor, TERRAZZO_BASE, type Palette, type ProviderId } from "./palettes";
import { generateChips, seededRng } from "./terrazzo";
import { hexToRgb, paintSweep, startSweep, sweepDelay, type SweepChip } from "./terrazzoSweep";

/** One seamless tile of the navbar pattern, repeated across the full width. */
const TILE_W = 800;
const TILE_H = 64;
/** How strongly the terrazzo shows through on the dark navbar. */
const CHIP_OPACITY = 0.3;
const BASE_OPACITY = 0.04;
/** Chips are at most ~30px from their centre; anything further outside is skipped. */
const CHIP_REACH = 40;

// Seeded, so the server-rendered pattern is identical on every request. Each
// chip keeps its shape and position forever; only its colour follows the palette.
const tileChips = generateChips(TILE_W, TILE_H, { rng: seededRng(20261130), density: 0.6 });

/**
 * The tile repeated over a w × h surface as canvas chips. Tiles at -1 and past
 * the right edge supply chips that poke over a tile boundary, so there are no seams.
 */
function tileSurface(w: number, h: number, palette: Palette) {
  const chips: SweepChip[] = [];
  /** tones[i] is chips[i]'s tone, which picks its colour in any palette. */
  const tones: number[] = [];
  for (let ty = 0; ty < Math.ceil(h / TILE_H); ty++) {
    for (let tx = -1; tx <= Math.ceil(w / TILE_W); tx++) {
      const ox = tx * TILE_W;
      const oy = ty * TILE_H;
      for (const chip of tileChips) {
        const x = chip.x + ox;
        if (x < -CHIP_REACH || x > w + CHIP_REACH) continue;
        const color = hexToRgb(stoneColor(palette, chip.tone));
        chips.push({
          coords: chip.coords.map((v, i) => v + (i % 2 ? oy : ox)),
          x,
          y: chip.y + oy,
          delay: 0,
          from: color,
          to: color,
          current: color,
        });
        tones.push(chip.tone);
      }
    }
  }
  return { chips, tones };
}

type Surface = { ctx: CanvasRenderingContext2D; w: number; h: number } & ReturnType<typeof tileSurface>;

export function TerrazzoNavbar({ provider }: { provider: ProviderId | null }) {
  const navRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const surfaceRef = useRef<Surface | null>(null);
  const cancelRef = useRef<() => void>(() => {});
  /** Palette the stones are showing or sweeping towards. */
  const paletteRef = useRef(stonesFor(provider));
  // Until the canvas has painted, the server-rendered SVG shows the same stones.
  const [canvasReady, setCanvasReady] = useState(false);

  // (Re)build the canvas surface at the navbar's size, in the target palette, without animating.
  useEffect(() => {
    const nav = navRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!nav || !canvas || !ctx) return;

    const observer = new ResizeObserver(() => {
      cancelRef.current();
      const w = nav.clientWidth;
      const h = nav.clientHeight;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const surface = { ctx, w, h, ...tileSurface(w, h, paletteRef.current) };
      surfaceRef.current = surface;
      paintSweep(ctx, w, h, surface.chips, Infinity, "recolor", "ltr");
      setCanvasReady(true);
    });
    observer.observe(nav);
    return () => {
      observer.disconnect();
      cancelRef.current();
    };
  }, []);

  // Provider changed: sweep left → right from the colours currently showing to the new palette.
  useEffect(() => {
    const palette = stonesFor(provider);
    if (palette === paletteRef.current) return;
    paletteRef.current = palette;
    const surface = surfaceRef.current;
    if (!surface) return; // not painted yet; the resize observer will use the new palette

    cancelRef.current(); // an interrupted sweep leaves each chip's `current` colour in place
    surface.chips.forEach((chip, i) => {
      chip.from = chip.current;
      chip.to = hexToRgb(stoneColor(palette, surface.tones[i]));
      chip.delay = sweepDelay(chip.x, surface.w, "ltr");
    });
    const { ctx, w, h, chips } = surface;
    cancelRef.current = startSweep({ ctx, w, h, chips, mode: "recolor", direction: "ltr" });
  }, [provider]);

  const ssrPalette = stonesFor(provider);

  return (
    <nav
      ref={navRef}
      aria-label="Main"
      className="navbar relative isolate overflow-hidden border-b border-white/10 bg-zinc-900 px-4 sm:px-6"
    >
      {/* Static background: never animated. */}
      <div
        className="absolute inset-0 -z-10"
        style={{ backgroundColor: TERRAZZO_BASE, opacity: BASE_OPACITY }}
        aria-hidden="true"
      />
      {!canvasReady && (
        <svg className="absolute inset-0 -z-10 h-full w-full" aria-hidden="true">
          <defs>
            <pattern id="tz-nav-pattern" width={TILE_W} height={TILE_H} patternUnits="userSpaceOnUse">
              <g opacity={CHIP_OPACITY}>
                <g id="tz-nav-chips">
                  {tileChips.map((chip, i) => (
                    <polygon key={i} points={chip.points} fill={stoneColor(ssrPalette, chip.tone)} />
                  ))}
                </g>
                <use href="#tz-nav-chips" x={-TILE_W} />
                <use href="#tz-nav-chips" x={TILE_W} />
              </g>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#tz-nav-pattern)" />
        </svg>
      )}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
        style={{ opacity: canvasReady ? CHIP_OPACITY : 0 }}
        aria-hidden="true"
      />

      <div className="navbar-start" />
      <div className="navbar-end gap-2">
        {/* TODO: link to the About page once it exists. */}
        <button
          type="button"
          className="btn btn-ghost btn-sm rounded-none text-[#f3ecdf] hover:border-transparent hover:bg-white/10"
        >
          About
        </button>
        {/* TODO: open the sign-in flow once auth exists. */}
        <button
          type="button"
          className="btn btn-sm rounded-none border-[#f3ecdf] bg-zinc-950/70 text-[#f3ecdf] shadow-none hover:border-[#f3ecdf] hover:bg-[#f3ecdf] hover:text-zinc-950"
        >
          Sign in
        </button>
      </div>
    </nav>
  );
}
