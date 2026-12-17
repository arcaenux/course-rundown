"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useState, type CSSProperties } from "react";
import {
  CALC_TRICKS,
  type CalcTrick,
} from "@/lib/linearAlgebra/calculatorTricks";
import {
  INITIAL_SCREEN,
  KEYS,
  KEYPAD_ROWS,
  TOPIC_LABELS,
  screenText,
  type CalcKeyId,
  type CalcScreen,
  type KeyDef,
  type ScreenBlock,
} from "@/lib/linearAlgebra/calculatorModel";

const KEY_DELAY = 210;
const HOLD_DELAY = 720;
const START_DELAY = 520;
const SPEEDS = [0.25, 0.5, 0.75, 1, 1.5] as const;
type CalcSpeed = (typeof SPEEDS)[number];

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

function Key({
  def,
  active,
  held,
  onPress,
  style,
}: {
  def: KeyDef;
  active: boolean;
  held: boolean;
  onPress: (id: CalcKeyId) => void;
  style?: CSSProperties;
}) {
  const surface = def.surface ?? "dark";
  const isRound = surface === "round";
  const isArrow = def.kind === "arrow";
  const surfaceClass = isRound
    ? "bg-transparent text-[#1b1f22]"
    : surface === "white"
      ? "border-[#b9bec2] bg-[#f1f2ef] text-[#171a1c] shadow-[0_2px_0_rgba(0,0,0,0.38)]"
      : surface === "blue"
        ? "border-[#1d4f86] bg-[#2c6fae] text-white shadow-[0_2px_0_rgba(0,0,0,0.38)]"
        : "border-[#3f464c] bg-[#2d3338] text-[#e8ecef] shadow-[0_2px_0_rgba(0,0,0,0.45)]";
  const primaryClass =
    surface === "white" ? "text-[#171a1c]" : surface === "blue" ? "text-white" : "text-[#f4f6f8]";
  const captionColor =
    def.kind === "shift" ? "text-[#ffc857]" : def.kind === "alpha" ? "text-[#ff8b86]" : "text-[#eef0f2]";
  const onWhite = surface === "white";
  const labelTop = onWhite ? "top-1.5" : "top-0.5";
  const shiftLabelClass = onWhite ? "text-[#9a6200]" : "text-[#ffc857]";
  const alphaLabelClass = onWhite ? "text-[#a11a68]" : "text-[#e879b8]";
  const modeLabelClass = onWhite ? "text-[#1d5fa8]" : "text-[#6fb7ff]";
  const arrowWidth = def.id === "up" || def.id === "down" ? "w-[85%]" : "w-[1.55rem]";

  return (
    <button
      type="button"
      onClick={() => onPress(def.id)}
      aria-label={def.aria ?? def.primary}
      title={`Jump to the next step that uses ${def.aria ?? def.primary}`}
      style={style}
      className={cx(
        "relative flex h-[2.45rem] min-w-0 items-center justify-center transition-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffcf6b]",
        isRound ? "rounded-full" : "rounded-md border px-0.5",
        surfaceClass,
        active && "scale-95 ring-2 ring-[#ffcf6b] brightness-125",
        held && !active && "ring-1 ring-[#ffcf6b]/70"
      )}
    >
      {isRound ? (
        <>
          {!isArrow ? (
            <span
              className={cx(
                "absolute left-1/2 top-0 -translate-x-1/2 whitespace-nowrap text-[0.42rem] font-semibold leading-none",
                captionColor
              )}
            >
              {def.primary}
              {def.shift ? <span className="ml-0.5 text-[#ffc857]">{def.shift}</span> : null}
            </span>
          ) : null}
          <span
            className={cx(
              "flex items-center justify-center rounded-full border border-[#73797d] bg-[linear-gradient(145deg,#f3f4f1,#a7acae)] text-[#1b1f22] shadow-[0_2px_0_rgba(0,0,0,0.45)]",
              isArrow ? cx("h-[1.55rem]", arrowWidth) : "mt-1 h-[1.55rem] w-[1.55rem]"
            )}
          >
            {isArrow ? <span className="text-[0.65rem] leading-none">{def.primary}</span> : null}
          </span>
        </>
      ) : (
        <>
          {def.shift ? (
            <span className={cx("absolute left-0.5 max-w-[85%] truncate text-[0.4rem] leading-none", labelTop, shiftLabelClass)}>
              {def.shift}
            </span>
          ) : null}
          {def.alpha ? (
            <span className={cx("absolute right-0.5 text-[0.4rem] leading-none", labelTop, alphaLabelClass)}>{def.alpha}</span>
          ) : null}
          {def.mode ? (
            <span className={cx("absolute right-0.5 text-[0.38rem] leading-none", labelTop, modeLabelClass)}>{def.mode}</span>
          ) : null}
          <span
            className={cx(
              "font-medium leading-none",
              primaryClass,
              def.primary.length > 4 ? "text-[0.5rem]" : def.primary.length > 2 ? "text-[0.6rem]" : "text-[0.72rem]"
            )}
          >
            {def.primary}
          </span>
        </>
      )}
    </button>
  );
}

function ScreenBlockView({ block, reduced }: { block: ScreenBlock; reduced: boolean }) {
  switch (block.kind) {
    case "text":
      return (
        <p
          className={cx(
            "whitespace-pre-wrap break-words font-mono leading-snug",
            block.small ? "text-[0.55rem]" : "text-[0.72rem]",
            block.tone === "muted" && "opacity-65",
            block.tone === "result" && "font-semibold",
            block.tone === "accent" && "font-semibold",
            block.tone === "error" && "font-semibold text-[#7c231b]"
          )}
        >
          {block.text.trim() === "" ? "\u00a0" : block.text}
        </p>
      );
    case "menu":
      return (
        <div className="space-y-0.5">
          {block.title ? <p className="font-mono text-[0.55rem] font-semibold opacity-70">{block.title}</p> : null}
          <div className={cx("grid gap-x-2 gap-y-0.5", block.columns === 2 ? "grid-cols-2" : "grid-cols-1")}>
            {block.items.map((item, index) => (
              <p
                key={item}
                className={cx(
                  "truncate rounded-sm px-1 font-mono text-[0.6rem] leading-tight",
                  index === block.selected && "bg-[#1f2a1c] font-semibold text-[#d8e4c6]"
                )}
              >
                {item}
              </p>
            ))}
          </div>
          {block.footer ? <p className="text-right font-mono text-[0.5rem] opacity-60">{block.footer}</p> : null}
        </div>
      );
    case "matrix":
    case "matrixResult": {
      const isResult = block.kind === "matrixResult";
      return (
        <div className="space-y-1">
          {block.label ? (
            <p className={cx("font-mono text-[0.55rem]", isResult ? "font-semibold" : "opacity-70")}>{block.label}</p>
          ) : null}
          <div className="flex items-stretch gap-1">
            <span className={cx("w-1 shrink-0 border-y-2 border-l-2 border-[#1f2a1c]", isResult && "border-[#1f2a1c]")} />
            <div className="space-y-0.5 py-0.5">
              {block.rows.map((row, rowIndex) => (
                <div key={rowIndex} className="flex items-center gap-1">
                  {row.map((cell, columnIndex) => {
                    const selected =
                      block.kind === "matrix" &&
                      block.cursor?.[0] === rowIndex &&
                      block.cursor?.[1] === columnIndex;
                    const divider = block.kind === "matrix" && block.divider === columnIndex + 1;
                    return (
                      <span
                        key={columnIndex}
                        className={cx(
                          "min-w-[2.05rem] rounded-[2px] px-1 text-center font-mono text-[0.65rem] leading-tight",
                          selected && "bg-[#1f2a1c]/20 outline outline-1 outline-[#1f2a1c]",
                          divider && "mr-1 border-r border-[#1f2a1c]/70 pr-2"
                        )}
                      >
                        {cell === "" ? "\u00a0" : cell}
                      </span>
                    );
                  })}
                </div>
              ))}
            </div>
            <span className="w-1 shrink-0 border-y-2 border-r-2 border-[#1f2a1c]" />
          </div>
        </div>
      );
    }
    case "table": {
      const cols = block.columns.length;
      return (
        <div className="space-y-1">
          {block.title ? <p className="font-mono text-[0.55rem] font-semibold opacity-70">{block.title}</p> : null}
          <div
            className="grid gap-x-2 gap-y-0.5 rounded-sm bg-[#1f2a1c]/5 p-1"
            style={{ gridTemplateColumns: `repeat(${Math.max(1, cols)}, minmax(0, 1fr))` }}
          >
            {block.columns.map((column) => (
              <span key={column} className="text-center font-mono text-[0.52rem] font-semibold opacity-60">
                {column}
              </span>
            ))}
            {block.rows.map((row, rowIndex) =>
              row.map((cell, columnIndex) => {
                const selected = block.cursor?.[0] === rowIndex && block.cursor?.[1] === columnIndex;
                return (
                  <span
                    key={`${rowIndex}-${columnIndex}`}
                    className={cx(
                      "truncate rounded-[2px] px-0.5 text-center font-mono text-[0.6rem] leading-tight",
                      selected && "bg-[#1f2a1c] font-semibold text-[#d8e4c6]"
                    )}
                  >
                    {cell === "" ? "\u00a0" : cell}
                  </span>
                );
              })
            )}
          </div>
        </div>
      );
    }
    case "prompt":
      return (
        <div className="space-y-1">
          <p className="font-mono text-[0.66rem] leading-tight">{block.label}</p>
          {block.hint ? <p className="font-mono text-[0.55rem] opacity-65">{block.hint}</p> : null}
          <div className="flex items-center gap-1 font-mono text-[0.66rem]">
            {block.value ? <span>{block.value}</span> : null}
            <span className={cx("inline-block h-3 w-1 bg-[#1f2a1c]", !reduced && "animate-pulse")} aria-hidden="true" />
          </div>
        </div>
      );
    case "result":
      return (
        <div className="space-y-0.5">
          {block.items.map((item) => (
            <div key={`${item.label}-${item.value}`} className="flex items-baseline justify-between gap-2 font-mono text-[0.68rem]">
              {item.label ? <span className="opacity-75">{item.label}</span> : <span />}
              <span className="font-semibold">{item.value}</span>
            </div>
          ))}
        </div>
      );
    default:
      return null;
  }
}

function Lcd({
  screen,
  reduced,
  compact = false,
  ariaHidden = false,
}: {
  screen: CalcScreen;
  reduced: boolean;
  compact?: boolean;
  ariaHidden?: boolean;
}) {
  return (
    <div
      className="relative overflow-hidden rounded-md border-[3px] border-[#454d43] bg-[#c9d6b8] px-2 pb-2 pt-1 shadow-[inset_0_2px_8px_rgba(0,0,0,0.35)]"
      role={ariaHidden ? undefined : "img"}
      aria-hidden={ariaHidden || undefined}
      aria-label={ariaHidden ? undefined : `Calculator screen: ${screenText(screen)}`}
    >
      <div className="mb-1 flex items-center justify-between border-b border-[#1f2a1c]/20 pb-0.5 font-mono text-[0.48rem] leading-none text-[#1f2a1c]/70">
        <span className="truncate">{screen.status?.join(" ") || "\u00a0"}</span>
        <span className="font-semibold tracking-wide">{screen.modeLabel}</span>
      </div>
      <div className={cx("space-y-1.5 pt-0.5", compact ? "min-h-[7.5rem]" : "min-h-[11.5rem]")}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={screenText(screen)}
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.12 }}
            className="space-y-1.5"
          >
            {screen.blocks.map((block, index) => (
              <ScreenBlockView key={index} block={block} reduced={reduced} />
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:linear-gradient(rgba(15,25,12,0.8)_1px,transparent_1px),linear-gradient(90deg,rgba(15,25,12,0.8)_1px,transparent_1px)] [background-size:3px_3px]" />
    </div>
  );
}

function Calculator({
  screen,
  activeKeys,
  onKey,
}: {
  screen: CalcScreen;
  activeKeys: Set<CalcKeyId>;
  onKey: (id: CalcKeyId) => void;
}) {
  const reduced = useReducedMotion() ?? false;
  return (
    <figure
      className="not-prose rounded-[2rem] border border-black/20 bg-[#1b1f22] p-3 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.65)] sm:p-4"
      aria-label="Casio fx-991EX ClassWiz calculator simulation"
    >
      <div className="mb-2 flex items-end justify-between gap-3 px-1">
        <div className="leading-none">
          <p className="text-[0.58rem] font-semibold tracking-[0.32em] text-[#d9dde1]">CASIO</p>
          <p className="mt-1 text-[0.5rem] font-semibold tracking-[0.12em] text-[#e8ecef]">fx-991EX</p>
          <p className="mt-0.5 text-[0.48rem] font-medium tracking-[0.18em] text-[#d95c7a]">CLASSWIZ</p>
        </div>
        <div className="flex items-center gap-1.5 rounded-sm border border-[#3f464c] bg-[#252a2e] px-1.5 py-1">
          <span className="h-3 w-4 rounded-[1px] bg-[#2f3d4a]" />
          <span className="h-3 w-4 rounded-[1px] bg-[#2f3d4a]" />
          <span className="h-3 w-4 rounded-[1px] bg-[#2f3d4a]" />
          <span className="h-3 w-4 rounded-[1px] bg-[#2f3d4a]" />
        </div>
      </div>

      <Lcd screen={screen} reduced={reduced} />

      <div className="mt-3 space-y-1.5" role="group" aria-label="Calculator keypad">
        {KEYPAD_ROWS.map((row, rowIndex) => (
          <div
            key={rowIndex}
            className="grid gap-1.5"
            style={{ gridTemplateColumns: `repeat(${row.columns}, minmax(0, 1fr))` }}
          >
            {row.keys.map(({ id, col, span }) => (
              <Key
                key={id}
                def={KEYS[id]}
                active={activeKeys.has(id)}
                held={false}
                onPress={onKey}
                style={{ gridColumn: `${col} / span ${span ?? 1}` }}
              />
            ))}
          </div>
        ))}
      </div>

      <p className="mt-2 px-1 text-center text-[0.55rem] leading-snug text-[#8f989f]">
        Tap any key to jump to the next step that presses it · S⇔D gives exact fractions
      </p>
      <figcaption className="sr-only">
        Scripted Casio fx-991EX ClassWiz with the current screen and highlighted keys. This is a teaching simulation, not Casio
        firmware.
      </figcaption>
    </figure>
  );
}

function KeyLabel({ id, active }: { id: CalcKeyId; active: boolean }) {
  return (
    <span
      className={cx(
        "rounded border px-1.5 py-0.5 font-mono text-[0.58rem]",
        active ? "border-accent bg-accent text-accent-contrast" : "border-card-border bg-card text-body"
      )}
    >
      {KEYS[id].primary}
    </span>
  );
}

export default function CalculatorSim({ initialTrickId }: { initialTrickId?: string }) {
  const initial = useMemo(
    () => CALC_TRICKS.find((trick) => trick.id === initialTrickId) ?? CALC_TRICKS[0],
    [initialTrickId]
  );
  const [trick, setTrick] = useState<CalcTrick>(initial);
  const [stepIndex, setStepIndex] = useState(0);
  const [keyCursor, setKeyCursor] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [speed, setSpeed] = useState<CalcSpeed>(1);
  const [revealed, setRevealed] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const reduced = useReducedMotion() ?? false;

  const lastIndex = trick.steps.length - 1;
  const step = trick.steps[Math.min(stepIndex, lastIndex)];
  const keysDone = keyCursor >= step.keys.length;
  const pressedEnough = !playing || keysDone;
  const screen = pressedEnough ? step.screen : stepIndex > 0 ? trick.steps[stepIndex - 1].screen : INITIAL_SCREEN;
  const atEnd = stepIndex >= lastIndex && (!playing || keysDone);

  const activeKeys = useMemo(() => {
    const set = new Set<CalcKeyId>();
    if (playing && keyCursor < step.keys.length) {
      const key = step.keys[keyCursor];
      set.add(key);
      if (key !== "shift" && step.keys[keyCursor - 1] === "shift") set.add("shift");
    }
    return set;
  }, [playing, keyCursor, step]);

  useEffect(() => {
    if (!playing) return;
    if (keyCursor < step.keys.length) {
      const delay = (reduced ? 0 : KEY_DELAY) / speed;
      const id = window.setTimeout(() => setKeyCursor((value) => value + 1), keyCursor === 0 ? START_DELAY / speed : delay);
      return () => window.clearTimeout(id);
    }
    if (stepIndex >= lastIndex) {
      const id = window.setTimeout(() => setPlaying(false), (reduced ? 100 : HOLD_DELAY) / speed);
      return () => window.clearTimeout(id);
    }
    const id = window.setTimeout(
      () => {
        setStepIndex((value) => value + 1);
        setKeyCursor(0);
      },
      (reduced ? 100 : HOLD_DELAY) / speed
    );
    return () => window.clearTimeout(id);
  }, [playing, keyCursor, step, stepIndex, lastIndex, speed, reduced]);

  function reset(next: CalcTrick) {
    setTrick(next);
    setStepIndex(0);
    setKeyCursor(0);
    setPlaying(false);
    setStarted(false);
    setRevealed(false);
    setShowTranscript(false);
  }

  function go(next: number) {
    const bounded = Math.max(0, Math.min(lastIndex, next));
    setStepIndex(bounded);
    setKeyCursor(0);
    setPlaying(false);
    setStarted(true);
    setRevealed(false);
  }

  function onKey(id: CalcKeyId) {
    setStarted(true);
    for (let offset = 0; offset <= trick.steps.length; offset++) {
      const index = (stepIndex + offset) % trick.steps.length;
      if (trick.steps[index].keys.includes(id)) {
        setStepIndex(index);
        setKeyCursor(0);
        setPlaying(false);
        setRevealed(false);
        return;
      }
    }
  }

  function togglePlay() {
    setStarted(true);
    setRevealed(false);
    if (!playing && stepIndex >= lastIndex && keysDone) {
      setStepIndex(0);
      setKeyCursor(0);
      setPlaying(true);
      return;
    }
    setPlaying((value) => !value);
  }

  function replay() {
    setStepIndex(0);
    setKeyCursor(0);
    setPlaying(true);
    setStarted(true);
    setRevealed(false);
  }

  const shownAnswer = atEnd || revealed;
  const currentKeys = step.keys;

  return (
    <section className="space-y-6" aria-labelledby="calculator-lab-heading">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a calculator walkthrough">
        {CALC_TRICKS.map((item) => {
          const on = item.id === trick.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={on}
              onClick={() => reset(item)}
              className={cx(
                "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                on
                  ? "border-accent bg-accent text-accent-contrast"
                  : "border-card-border bg-card text-body hover:border-accent"
              )}
              title={item.title}
            >
              {item.shortTitle}
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(340px,430px)] xl:grid-cols-[minmax(0,1fr)_460px]">
        <div className="min-w-0 space-y-4">
          <div className="rounded-2xl border border-card-border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-full bg-accent/10 px-2.5 py-1 font-semibold text-accent">{TOPIC_LABELS[trick.topic]}</span>
              <span className="rounded-full border border-card-border px-2.5 py-1 text-secondary">{trick.method}</span>
              <span className="ml-auto text-secondary">{trick.source}</span>
            </div>
            <h2 id="calculator-lab-heading" className="mt-3 text-xl font-semibold text-heading">
              {trick.title}
            </h2>
            <p className="mt-2 text-base leading-relaxed text-body">{trick.prompt}</p>
            <p className="mt-3 text-sm leading-relaxed text-secondary">{trick.intro}</p>
          </div>

          <div className="rounded-2xl border border-card-border bg-card p-5 sm:p-6">
            <div className="mb-2 lg:hidden">
              <p className="mb-1 text-[0.6rem] font-semibold uppercase tracking-wider text-secondary">
                Live calculator screen
              </p>
              <Lcd screen={screen} reduced={reduced} compact ariaHidden />
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-secondary">
                Step {stepIndex + 1} of {trick.steps.length}
              </p>
              <p className="text-xs text-secondary">{"Playback " + speed + "×"}</p>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Walkthrough progress" aria-valuenow={stepIndex + 1} aria-valuemin={1} aria-valuemax={trick.steps.length}>
              <div
                className="h-full bg-accent transition-all"
                style={{ width: `${((stepIndex + 1) / trick.steps.length) * 100}%` }}
              />
            </div>

            <div className="mt-4 min-h-[5.5rem]" aria-live="polite">
              <p className="text-base font-medium leading-relaxed text-heading">{step.narration}</p>
              {step.tip ? (
                <p className="mt-2 rounded-lg border border-accent/30 bg-accent/5 px-3 py-2 text-sm leading-relaxed text-body">
                  <span className="font-semibold text-accent">Trick: </span>
                  {step.tip}
                </p>
              ) : null}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-1.5" aria-label="Keys for this step">
              <span className="text-xs font-semibold text-secondary">Keys:</span>
              {currentKeys.length ? (
                currentKeys.map((id, index) => (
                  <KeyLabel
                    key={`${id}-${index}`}
                    id={id}
                    active={playing && keyCursor === index}
                  />
                ))
              ) : (
                <span className="text-xs text-secondary">—</span>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover"
              >
                {playing ? "Pause" : started ? "Play" : "Play the walkthrough"}
              </button>
              <button
                type="button"
                onClick={replay}
                className="rounded-full border border-card-border bg-card px-4 py-2 text-sm font-medium text-heading transition-colors hover:border-accent"
              >
                Replay
              </button>
              <button
                type="button"
                onClick={() => go(stepIndex - 1)}
                disabled={stepIndex === 0}
                className="rounded-full border border-card-border bg-card px-4 py-2 text-sm font-medium text-heading transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-40"
              >
                ◀ Previous
              </button>
              <button
                type="button"
                onClick={() => go(stepIndex + 1)}
                disabled={stepIndex >= lastIndex}
                className="rounded-full border border-card-border bg-card px-4 py-2 text-sm font-medium text-heading transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next ▶
              </button>
              <label className="ml-auto flex items-center gap-2 text-xs font-medium text-secondary">
                <span>Speed</span>
                <select
                  aria-label="Playback speed"
                  value={speed}
                  onChange={(event) => setSpeed(Number(event.target.value) as CalcSpeed)}
                  className="rounded-full border border-card-border bg-card px-3 py-2 text-xs font-medium text-heading transition-colors hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {SPEEDS.map((value) => (
                    <option key={value} value={value}>
                      {value}×
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="mt-4 rounded-xl border border-card-border bg-muted/40 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-secondary">Worked answer</p>
                <button
                  type="button"
                  onClick={() => setRevealed((value) => !value)}
                  className="text-xs font-medium text-accent hover:underline"
                >
                  {shownAnswer ? "Hide" : "Show answer"}
                </button>
              </div>
              {shownAnswer ? (
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-body">{trick.answer}</p>
              ) : (
                <p className="mt-1 text-sm text-secondary">Play to the last step, or reveal it now.</p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-card-border bg-card p-5 sm:p-6">
            <button
              type="button"
              onClick={() => setShowTranscript((value) => !value)}
              aria-expanded={showTranscript}
              className="flex w-full items-center justify-between gap-2 text-left"
            >
              <span className="text-sm font-semibold text-heading">Full keystroke transcript</span>
              <span className="text-xs text-secondary">{showTranscript ? "Hide" : "Show all steps"}</span>
            </button>
            {showTranscript ? (
              <ol className="mt-4 max-h-80 space-y-2 overflow-y-auto pr-1">
                {trick.steps.map((item, index) => (
                  <li key={`${item.narration}-${index}`}>
                    <button
                      type="button"
                      onClick={() => go(index)}
                      className={cx(
                        "w-full rounded-lg border px-3 py-2 text-left transition-colors",
                        index === stepIndex
                          ? "border-accent bg-accent/10"
                          : "border-card-border bg-muted/30 hover:border-accent"
                      )}
                    >
                      <span className="flex flex-wrap items-center gap-1">
                        <span className="mr-1 text-xs font-semibold text-secondary">{index + 1}.</span>
                        {item.keys.map((id, keyIndex) => (
                          <span key={`${id}-${keyIndex}`} className="rounded border border-card-border bg-card px-1 font-mono text-[0.55rem] text-body">
                            {KEYS[id].primary}
                          </span>
                        ))}
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-body">{item.narration}</span>
                    </button>
                  </li>
                ))}
              </ol>
            ) : null}
          </div>
        </div>

        <div className="min-w-0 self-start lg:sticky lg:top-20">
          <Calculator screen={screen} activeKeys={activeKeys} onKey={onKey} />
          <p className="mt-3 rounded-lg border border-card-border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-secondary">
            Scripted teaching simulation of the fx-991EX ClassWiz. The key sequences, matrices and exact fractions are real; the
            animation is not Casio firmware. Tap a key to jump to the next step that uses it.
          </p>
        </div>
      </div>
    </section>
  );
}
