"use client";
import { useLayoutEffect, useRef, useState } from "react";
import "./TerrazzoButton.css";
import { DEFAULT_STONES, type Palette } from "./palettes";
import { generateChips } from "./terrazzo";
import { frontProgress, hexToRgb, startSweep, sweepDelay, type SweepChip } from "./terrazzoSweep";

/** "fading": a repeatable button's terrazzo fading out before it resets to idle. */
type Phase = "idle" | "laying" | "laid" | "fading";

/** Fresh random chips in `palette`, each timed to the front passing its centre. */
function layChips(w: number, h: number, palette: Palette): SweepChip[] {
  return generateChips(w, h, { palette }).map(({ coords, x, y, fill }) => {
    const color = hexToRgb(fill);
    return { coords, x, y, delay: sweepDelay(x, w, "ltr"), from: color, to: color, current: color };
  });
}

type TerrazzoButtonProps = {
  children: React.ReactNode;
  className?: string;
  /**
   * Stone colours for the next sweep. Changing it does not animate anything;
   * to reset an already-laid button, remount it (e.g. via `key`).
   */
  stones?: Palette;
  /**
   * Locked: clicks do nothing. Uses aria-disabled rather than `disabled` so the
   * button stays focusable and screen readers still announce it.
   */
  disabled?: boolean;
  /** Id of the element describing the button (e.g. why it is locked). */
  "aria-describedby"?: string;
  "aria-label"?: string;
  /** Called once the sweep has finished, e.g. to navigate away. */
  onLaid?: () => void;
  size?: "lg" | "sm";
  /**
   * "solid": opaque terrazzo; the label flips to dark ink as the front passes.
   * "subtle": terrazzo laid at SUBTLE_OPACITY underneath the label, which stays
   * light and on top, so the stones never compete with the text.
   */
  variant?: "solid" | "subtle";
  /**
   * Can be clicked any number of times: a click during a sweep (or its hold/fade)
   * restarts the sweep from the beginning, and each completed sweep fades out and
   * resets. Otherwise the button ignores clicks once started and stays laid.
   */
  repeatable?: boolean;
  /**
   * Called on every accepted click, at once. Unlike `onLaid`, it also fires for
   * clicks that restart an unfinished sweep, so it counts every click.
   */
  onPress?: () => void;
};

/** How long a repeatable button shows the finished terrazzo before it starts fading. */
const REPEAT_HOLD_MS = 700;
/** Fade-out before the reset; keep in sync with the transition in TerrazzoButton.css. */
const REPEAT_FADE_MS = 600;

/** Opacity of the laid terrazzo in the "subtle" variant. */
const SUBTLE_OPACITY = 0.35;

const SIZE_CLASSES = {
  lg: "btn-lg border-2 px-10",
  sm: "btn-sm border px-4 font-medium",
} as const;

export function TerrazzoButton({
  children,
  className = "",
  stones = DEFAULT_STONES,
  disabled = false,
  "aria-describedby": describedBy,
  "aria-label": ariaLabel,
  onLaid: onLaidProp,
  size = "lg",
  variant = "solid",
  repeatable = false,
  onPress,
}: TerrazzoButtonProps) {
  const subtle = variant === "subtle";
  const buttonRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cancelRef = useRef<() => void>(() => {});
  const startedRef = useRef(false);
  const [phase, setPhase] = useState<Phase>("idle");

  const resetTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  /** Back to the pre-click state: no terrazzo, clickable again. */
  const reset = () => {
    cancelRef.current();
    clearTimeout(resetTimerRef.current);
    startedRef.current = false;
    setPhase("idle");
    if (canvasRef.current) canvasRef.current.width = 0; // clears the painted terrazzo
    buttonRef.current?.style.removeProperty("--front");
  };

  // Runs on unmount and also when Next.js hides the page with <Activity> after a
  // navigation: reset, so going back shows a usable button.
  useLayoutEffect(() => reset, []);

  const onLaid = () => {
    setPhase("laid");
    onLaidProp?.();
    // Repeatable: hold the finished terrazzo, fade it out (CSS), then clear it for the next click.
    if (!repeatable) return;
    resetTimerRef.current = setTimeout(() => {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduceMotion) return reset();
      setPhase("fading");
      resetTimerRef.current = setTimeout(reset, REPEAT_FADE_MS);
    }, REPEAT_HOLD_MS);
  };

  const handleClick = () => {
    const button = buttonRef.current;
    const canvas = canvasRef.current;
    if (disabled || !button || !canvas) return;
    // Already started: a one-shot button ignores the click (the ref guard also covers two
    // clicks landing before React re-renders); a repeatable one restarts from scratch.
    if (startedRef.current) {
      if (!repeatable) return;
      cancelRef.current();
      clearTimeout(resetTimerRef.current);
    }
    startedRef.current = true;
    onPress?.();

    const w = button.clientWidth;
    const h = button.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return onLaid();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // --front drives the dark label's clip so the text flips exactly at the front.
    const setFront = (elapsed: number) =>
      button.style.setProperty("--front", `${(frontProgress(elapsed) * 100).toFixed(2)}%`);

    setPhase("laying");
    cancelRef.current = startSweep({
      ctx,
      w,
      h,
      chips: layChips(w, h, stones),
      mode: "lay",
      direction: "ltr",
      onFrame: setFront,
      onDone: onLaid,
    });
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={handleClick}
      aria-disabled={disabled || undefined}
      aria-describedby={describedBy}
      aria-label={ariaLabel}
      aria-busy={phase === "laying"}
      data-phase={phase}
      className={`btn tz-button rounded-none border-[#f3ecdf] bg-transparent text-[#f3ecdf] shadow-none ${SIZE_CLASSES[size]} ${
        disabled ? "cursor-not-allowed opacity-40" : "hover:border-[#f3ecdf] hover:bg-[#f3ecdf]/10"
      } ${className}`}
    >
      {/* Subtle: the label is raised above the faint terrazzo instead of being swapped for ink. */}
      {subtle ? <span className="tz-label-raised">{children}</span> : children}
      <canvas
        ref={canvasRef}
        className="tz-canvas"
        style={subtle ? { opacity: SUBTLE_OPACITY } : undefined}
        aria-hidden="true"
      />
      {!subtle && phase !== "idle" && (
        <span className="tz-ink-label" aria-hidden="true">
          {children}
        </span>
      )}
    </button>
  );
}
