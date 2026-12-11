const W = 120;
const H = 44;
const N = 120;

/** Sample a waveform over two mains cycles into an SVG path. `f` returns a value in [-1, 1]. */
function wave(f: (t: number) => number, zero: number, amp: number): string {
  let d = "";
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * 4 * Math.PI;
    d += `${i ? "L" : "M"}${((i / N) * W).toFixed(1)} ${(zero - f(t) * amp).toFixed(1)}`;
  }
  return d;
}

/** A capacitor-filtered full-wave output: follows each peak, then sags until the next one catches it. */
function rippleFn() {
  const out: number[] = [];
  let c = 0;
  for (let i = 0; i <= N; i++) {
    const s = Math.abs(Math.sin((i / N) * 4 * Math.PI));
    c = Math.max(s, c - 0.006);
    out.push(c);
  }
  return (t: number) => out[Math.round((t / (4 * Math.PI)) * N)];
}

const STAGES = [
  { name: "AC mains", does: "Alternating voltage from the wall socket.", shows: "large sine wave", path: wave(Math.sin, 22, 18), zero: 22 },
  { name: "Transformer", does: "Steps the voltage down to a useful level. Still AC.", shows: "smaller sine wave", path: wave(Math.sin, 22, 8), zero: 22 },
  { name: "Rectifier", does: "Diodes let current through one way only: pulsating DC.", shows: "humps, all above zero", path: wave((t) => Math.abs(Math.sin(t)), 38, 18), zero: 38 },
  { name: "Filter", does: "A capacitor fills the gaps between humps: DC with ripple.", shows: "high level with small ripple", path: wave(rippleFn(), 38, 18), zero: 38 },
  { name: "Regulator", does: "Removes the remaining ripple and holds the output steady.", shows: "flat line", path: wave(() => 0.72, 38, 18), zero: 38 },
];

/**
 * The stages of a DC power supply, each with a sketch of the voltage it hands to the next stage.
 * Static: the point is the change in the waveform from stage to stage, which the sketches show directly.
 */
export default function PowerSupplyStages() {
  return (
    <figure className="not-prose my-6 space-y-2" role="group" aria-label="The stages of a DC power supply, with the waveform after each stage.">
      <ol className="rounded-[var(--radius-md)] border border-card-border bg-card p-3 sm:p-4">
        {STAGES.map((s, i) => (
          <li key={s.name}>
            <div className="grid grid-cols-[minmax(0,104px)_1fr] items-center gap-3 sm:grid-cols-[128px_1fr]">
              <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Output of the ${s.name.toLowerCase()}: ${s.shows}`}>
                <line x1={0} x2={W} y1={s.zero} y2={s.zero} stroke="var(--card-border)" strokeDasharray="3 3" />
                <path d={s.path} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" />
              </svg>
              <div>
                <p className="text-sm font-semibold text-heading">
                  <span className="mr-1.5 text-xs text-secondary">{i + 1}.</span>
                  {s.name}
                </p>
                <p className="text-sm text-body">{s.does}</p>
              </div>
            </div>
            {i < STAGES.length - 1 && (
              <p aria-hidden="true" className="w-[104px] py-0.5 text-center text-secondary sm:w-[128px]">
                ↓
              </p>
            )}
          </li>
        ))}
      </ol>
      <figcaption className="text-sm text-secondary">
        The stages of a DC power supply. Each sketch is the voltage leaving that stage (dashed line = 0 V); the rectifier shown is full-wave.
      </figcaption>
    </figure>
  );
}
