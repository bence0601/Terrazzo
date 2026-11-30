/**
 * The terrazzo sweep, shared by the Start Building button and the navbar.
 *
 * A front crosses the canvas; each chip reacts once the front reaches it.
 * - "lay":     cream base and chips are poured in behind the front (button).
 * - "recolor": chips stay put and only fade from `from` to `to` colour (navbar).
 *              The canvas is cleared to transparent, so whatever is behind it
 *              (the navbar background) is never touched.
 *
 * Everything is painted on a canvas by one requestAnimationFrame loop; per-chip
 * CSS/SVG animations can't be composited and repaint far too much.
 */

import { TERRAZZO_BASE } from "./palettes";

/** Duration of the front crossing the surface. */
export const SWEEP_MS = 900;
/** How long each chip takes to settle (lay) or change colour (recolor) once reached. */
export const SETTLE_MS = 260;
/** The wet front's glow (lay mode) fades out over this long after the sweep ends. */
const FRONT_FADE_MS = 180;
const TOTAL_MS = SWEEP_MS + SETTLE_MS;

export type SweepMode = "lay" | "recolor";
/** Which way the front travels. */
export type SweepDirection = "ltr" | "rtl";
export type Rgb = readonly [r: number, g: number, b: number];

export type SweepChip = {
  /** Outline as flat [x0, y0, x1, y1, …] in canvas CSS pixels. */
  coords: number[];
  /** Centre. */
  x: number;
  y: number;
  /** When the front reaches this chip, in ms from the start (see sweepDelay). */
  delay: number;
  /** Colour before the front arrives (recolor only). */
  from: Rgb;
  /** Colour after the front has passed. */
  to: Rgb;
  /** Colour as last painted. Updated by recolor, so an interrupted sweep can restart from it. */
  current: Rgb;
};

export const hexToRgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgbCss = ([r, g, b]: Rgb) => `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)})`;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Symmetric ease-in-out (sine): no sudden burst, no long crawl at the end. */
const easeSweep = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;
/** Inverse of easeSweep: progress (0–1) → time fraction (0–1). */
const sweepTimeFor = (p: number) => Math.acos(1 - 2 * p) / Math.PI;
/** Small overshoot so chips "settle" into the cement. */
const easeSettle = (t: number) => {
  const c1 = 1.4;
  return 1 + (c1 + 1) * (t - 1) ** 3 + c1 * (t - 1) ** 2;
};
/** No overshoot for colour: it must not pass the target. */
const easeColor = (t: number) => t * t * (3 - 2 * t);

/** How far the front has travelled (0–1) `elapsed` ms in. */
export const frontProgress = (elapsed: number) => easeSweep(clamp01(elapsed / SWEEP_MS));

/** Delay until the front passes a chip centred at `x` (plus a little jitter). */
export function sweepDelay(x: number, w: number, direction: SweepDirection): number {
  const p = clamp01(direction === "ltr" ? x / w : 1 - x / w);
  return Math.max(0, sweepTimeFor(p) * SWEEP_MS + (Math.random() * 60 - 25));
}

function tracePath(ctx: CanvasRenderingContext2D, c: number[], dx = 0, dy = 0) {
  ctx.beginPath();
  ctx.moveTo(c[0] - dx, c[1] - dy);
  for (let i = 2; i < c.length; i += 2) ctx.lineTo(c[i] - dx, c[i + 1] - dy);
}

/** Paint the surface as it looks `elapsed` ms into the sweep (w × h in CSS pixels). */
export function paintSweep(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  chips: SweepChip[],
  elapsed: number,
  mode: SweepMode,
  direction: SweepDirection,
) {
  ctx.clearRect(0, 0, w, h);
  if (mode === "recolor") {
    for (const chip of chips) {
      const k = easeColor(clamp01((elapsed - chip.delay) / SETTLE_MS));
      const { from, to } = chip;
      chip.current =
        k >= 1 ? to : [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, from[2] + (to[2] - from[2]) * k];
      ctx.fillStyle = rgbCss(chip.current);
      tracePath(ctx, chip.coords);
      ctx.fill();
    }
    return;
  }

  const travelled = frontProgress(elapsed) * w;
  if (travelled <= 0) return;
  const ltr = direction === "ltr";
  const frontX = ltr ? travelled : w - travelled;

  ctx.save();
  ctx.beginPath();
  if (ltr) ctx.rect(0, 0, frontX, h);
  else ctx.rect(frontX, 0, w - frontX, h);
  ctx.clip();

  ctx.fillStyle = TERRAZZO_BASE;
  ctx.fillRect(0, 0, w, h);

  for (const chip of chips) {
    const local = (elapsed - chip.delay) / SETTLE_MS;
    if (local <= 0) continue;
    ctx.fillStyle = rgbCss(chip.to);
    if (local >= 1) {
      // Settled: draw in place without transform work.
      tracePath(ctx, chip.coords);
      ctx.fill();
      continue;
    }
    const e = easeSettle(local);
    const rest = 1 - e;
    // Chips drop in from slightly behind the front.
    const back = ltr ? -1 : 1;
    ctx.save();
    ctx.globalAlpha = clamp01(local / 0.5);
    ctx.translate(chip.x + 3 * back * rest, chip.y - 4 * rest);
    ctx.rotate(-back * 0.44 * rest);
    const s = 0.35 + 0.65 * e;
    ctx.scale(s, s);
    tracePath(ctx, chip.coords, chip.x, chip.y);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Wet leading edge of the pour, fading out once it reaches the far side.
  const glow = elapsed < SWEEP_MS ? 1 : 1 - clamp01((elapsed - SWEEP_MS) / FRONT_FADE_MS);
  if (glow > 0) {
    const gx = Math.min(Math.max(frontX, 0), w);
    const ahead = ltr ? 1 : -1;
    const grad = ctx.createLinearGradient(gx - 12 * ahead, 0, gx + 6 * ahead, 0);
    grad.addColorStop(0, "rgba(255,250,240,0)");
    grad.addColorStop(0.45, `rgba(224,181,74,${0.35 * glow})`);
    grad.addColorStop(0.7, `rgba(255,250,240,${0.95 * glow})`);
    grad.addColorStop(1, "rgba(255,250,240,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(ltr ? gx - 12 : gx - 6, 0, 18, h);
  }
}

type SweepOptions = {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  chips: SweepChip[];
  mode: SweepMode;
  direction: SweepDirection;
  /** Called after each painted frame (e.g. to sync a clip to the front). */
  onFrame?: (elapsed: number) => void;
  onDone?: () => void;
};

/**
 * Run one sweep. Returns a cancel function; cancelling leaves the last painted
 * frame on screen (and, in recolor mode, each chip's `current` colour).
 * With prefers-reduced-motion the end state is painted at once.
 */
export function startSweep({ ctx, w, h, chips, mode, direction, onFrame, onDone }: SweepOptions): () => void {
  const draw = (elapsed: number) => {
    paintSweep(ctx, w, h, chips, elapsed, mode, direction);
    onFrame?.(elapsed);
  };

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    draw(Infinity);
    onDone?.();
    return () => {};
  }

  let raf = 0;
  let start: number | undefined;
  const frame = (now: number) => {
    start ??= now;
    const elapsed = now - start;
    if (elapsed < TOTAL_MS) {
      draw(elapsed);
      raf = requestAnimationFrame(frame);
    } else {
      // Paint the exact end state so jittered late chips are fully done.
      draw(Infinity);
      onDone?.();
    }
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
