"use client";

/**
 * The shared play / step / replay bar under animated diagrams.
 * `step` is -1 when nothing is selected (the "whole picture" view).
 */
export default function StepControls({
  step,
  total,
  onStep,
  onReplay,
  playing,
  onPlay,
  label = "Step",
}: {
  step: number;
  total: number;
  onStep: (next: number) => void;
  onReplay?: () => void;
  playing?: boolean;
  onPlay?: () => void;
  label?: string;
}) {
  const btn =
    "inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] border border-card-border bg-card px-3 text-sm font-medium text-heading transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="flex flex-wrap items-center gap-2">
      {onPlay && (
        <button type="button" className={btn} onClick={onPlay} aria-pressed={playing}>
          <span aria-hidden="true">{playing ? "❚❚" : "▶"}</span>
          {playing ? "Pause" : "Play"}
        </button>
      )}
      <button type="button" className={btn} onClick={() => onStep(Math.max(0, step - 1))} disabled={step <= 0}>
        <span aria-hidden="true">←</span> Back
      </button>
      <button type="button" className={btn} onClick={() => onStep(Math.min(total - 1, step + 1))} disabled={step >= total - 1}>
        Next <span aria-hidden="true">→</span>
      </button>
      {onReplay && (
        <button type="button" className={btn} onClick={onReplay}>
          <span aria-hidden="true">↻</span> Replay
        </button>
      )}
      <span className="ml-auto font-mono text-xs text-secondary" aria-live="polite">
        {step >= 0 ? `${label} ${step + 1} of ${total}` : `${total} ${label.toLowerCase()}s`}
      </span>
    </div>
  );
}
