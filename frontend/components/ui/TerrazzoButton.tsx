"use client";
import { useEffect, useRef, useState } from "react";
import "./TerrazzoButton.css";
import { DEFAULT_STONES, type Palette } from "./palettes";
import { generateChips } from "./terrazzo";
import { frontProgress, hexToRgb, startSweep, sweepDelay, type SweepChip } from "./terrazzoSweep";

type Phase = "idle" | "laying" | "laid";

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
  /** Id of the element explaining why the button is locked. */
  "aria-describedby"?: string;
};

export function TerrazzoButton({
  children,
  className = "",
  stones = DEFAULT_STONES,
  disabled = false,
  "aria-describedby": describedBy,
}: TerrazzoButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cancelRef = useRef<() => void>(() => {});
  const startedRef = useRef(false);
  const [phase, setPhase] = useState<Phase>("idle");

  useEffect(() => () => cancelRef.current(), []);

  const onLaid = () => {
    setPhase("laid");
    // TODO: navigate to the builder once it exists, e.g. router.push("/builder").
  };

  const handleClick = () => {
    // Ignore clicks while laying or once laid, so the animation never restarts or stacks.
    // The ref guard also covers two clicks landing before React re-renders.
    const button = buttonRef.current;
    const canvas = canvasRef.current;
    if (disabled || startedRef.current || !button || !canvas) return;
    startedRef.current = true;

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
      aria-busy={phase === "laying"}
      data-phase={phase}
      className={`btn btn-lg tz-button rounded-none border-2 border-[#f3ecdf] bg-transparent px-10 text-[#f3ecdf] shadow-none ${
        disabled ? "cursor-not-allowed opacity-40" : "hover:border-[#f3ecdf] hover:bg-[#f3ecdf]/10"
      } ${className}`}
    >
      {children}
      <canvas ref={canvasRef} className="tz-canvas" aria-hidden="true" />
      {phase !== "idle" && (
        <span className="tz-ink-label" aria-hidden="true">
          {children}
        </span>
      )}
    </button>
  );
}
