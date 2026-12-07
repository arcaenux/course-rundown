"use client";

import { useState } from "react";
import Chart from "@/components/mdx/Chart";
import Slider from "./Slider";

type Circuit = "half" | "centre-tap" | "bridge";

const circuits: { id: Circuit; label: string; diodesOn: number; note: string }[] = [
  { id: "half", label: "Half-wave (1 diode)", diodesOn: 1, note: "Only the positive half-cycle reaches the load." },
  {
    id: "centre-tap",
    label: "Centre-tapped full-wave (2 diodes)",
    diodesOn: 1,
    note: "D1 conducts on one half-cycle and D2 on the other; one diode drop at a time. Peak is per half of the secondary.",
  },
  { id: "bridge", label: "Bridge full-wave (4 diodes)", diodesOn: 2, note: "Two diodes conduct on each half-cycle, so the load sees two diode drops." },
];

const FREQ = 50; // Hz — mains frequency
const CYCLES = 3;

/**
 * Shows the input sine wave, the rectified output and (optionally) the output
 * with a capacitor-input filter, for the three rectifier circuits in the slides.
 * The diode is modelled with the constant-voltage-drop model (0.7 V or ideal).
 */
export default function RectifierExplorer() {
  const [circuit, setCircuit] = useState<Circuit>("half");
  const [vp, setVp] = useState(12);
  const [realDiode, setRealDiode] = useState(true);
  const [filter, setFilter] = useState(false);
  const [rcMs, setRcMs] = useState(40); // load time constant R·C in milliseconds

  const c = circuits.find((x) => x.id === circuit)!;
  const drop = realDiode ? 0.7 * c.diodesOn : 0;
  const period = 1 / FREQ;
  const dt = period / 200;
  const rc = rcMs / 1000;

  const input: [number, number][] = [];
  const rectified: [number, number][] = [];
  const filtered: [number, number][] = [];
  let vCap = 0;
  // Run one extra cycle first so the capacitor starts charged (steady state).
  for (let step = -200; step <= CYCLES * 200; step++) {
    const t = step * dt;
    const vin = vp * Math.sin(2 * Math.PI * FREQ * t);
    const source = circuit === "half" ? vin : Math.abs(vin);
    const vr = Math.max(0, source - drop);
    vCap = Math.max(vr, vCap * Math.exp(-dt / rc));
    if (step < 0 || step % 2) continue;
    const ms = Number((t * 1000).toFixed(2));
    input.push([ms, Number(vin.toFixed(3))]);
    rectified.push([ms, Number(vr.toFixed(3))]);
    filtered.push([ms, Number(vCap.toFixed(3))]);
  }

  const peakOut = Math.max(0, vp - drop);
  const minFiltered = Math.min(...filtered.map((p) => p[1]));
  const ripple = peakOut - minFiltered;
  const outFreq = circuit === "half" ? FREQ : 2 * FREQ;

  const series = [
    { name: "Input", data: input, dashed: true },
    filter ? { name: "Output with capacitor", data: filtered } : { name: "Output", data: rectified, area: true },
  ];

  return (
    <div className="not-prose my-6 space-y-4 rounded-[var(--radius-md)] border border-card-border bg-muted p-4 sm:p-5">
      <p className="text-sm font-semibold text-heading">Try it: rectifier waveforms</p>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-heading">Circuit</legend>
        <div className="flex flex-wrap gap-2">
          {circuits.map((x) => (
            <label
              key={x.id}
              className={`inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm ${
                circuit === x.id ? "border-accent bg-accent-bg text-heading" : "border-card-border bg-card text-body"
              }`}
            >
              <input type="radio" name="rectifier-circuit" value={x.id} checked={circuit === x.id} onChange={() => setCircuit(x.id)} className="accent-[var(--accent)]" />
              {x.label}
            </label>
          ))}
        </div>
        <p className="text-sm text-secondary">{c.note}</p>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Slider label="Peak input voltage Vp(in)" value={vp} min={3} max={30} step={1} display={`${vp} V`} onChange={setVp} />
        <Slider
          label="Filter time constant R·C"
          value={rcMs}
          min={5}
          max={200}
          step={5}
          display={filter ? `${rcMs} ms` : "no capacitor"}
          onChange={(v) => {
            setRcMs(v);
            setFilter(true);
          }}
        />
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-body">
        <label className="inline-flex min-h-6 cursor-pointer items-center gap-2">
          <input type="checkbox" checked={realDiode} onChange={(e) => setRealDiode(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
          Silicon diode drop (0.7 V each)
        </label>
        <label className="inline-flex min-h-6 cursor-pointer items-center gap-2">
          <input type="checkbox" checked={filter} onChange={(e) => setFilter(e.target.checked)} className="h-4 w-4 accent-[var(--accent)]" />
          Capacitor-input filter
        </label>
      </div>

      <dl className="grid gap-3 text-sm sm:grid-cols-3">
        <div className="rounded-[var(--radius-sm)] bg-card p-3">
          <dt className="text-secondary">Peak output</dt>
          <dd className="font-mono text-lg text-heading">{peakOut.toFixed(1)} V</dd>
        </div>
        <div className="rounded-[var(--radius-sm)] bg-card p-3">
          <dt className="text-secondary">Output pulse frequency</dt>
          <dd className="font-mono text-lg text-heading">{outFreq} Hz</dd>
        </div>
        <div className="rounded-[var(--radius-sm)] bg-card p-3">
          <dt className="text-secondary">Ripple (peak to peak)</dt>
          <dd className="font-mono text-lg text-heading">{filter ? `${ripple.toFixed(2)} V` : "—"}</dd>
        </div>
      </dl>

      <Chart
        title="Input and output voltage over three mains cycles"
        description={`A ${vp} V peak, ${FREQ} Hz sine wave feeding a ${c.label.toLowerCase()} rectifier${
          realDiode ? " with 0.7 V silicon diodes" : " with ideal diodes"
        }. The output peaks at ${peakOut.toFixed(1)} V and repeats at ${outFreq} Hz.${
          filter ? ` With the capacitor filter (R·C = ${rcMs} ms) the output stays between ${minFiltered.toFixed(1)} V and ${peakOut.toFixed(1)} V.` : ""
        }`}
        series={series}
        xLabel="Time (ms)"
        yLabel="Voltage (V)"
        xMin={0}
        xMax={CYCLES * 20}
        yMin={-vp}
        yMax={vp}
        height={300}
      />
    </div>
  );
}
