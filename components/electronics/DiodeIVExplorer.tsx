"use client";

import { useState } from "react";
import Chart from "@/components/mdx/Chart";
import Slider from "./Slider";

const K_OVER_Q = 8.617e-5; // Boltzmann constant ÷ electron charge, in V/K

/**
 * Plots the diode equation i = Is(e^(v/nVT) − 1) and lets the learner change
 * Is, n and the temperature, so they can see what moves the "0.7 V knee".
 */
export default function DiodeIVExplorer() {
  const [isExp, setIsExp] = useState(-14); // Is = 10^isExp A
  const [n, setN] = useState(1);
  const [tempC, setTempC] = useState(27);

  const Is = 10 ** isExp;
  const VT = K_OVER_Q * (tempC + 273.15);
  const points: [number, number][] = [];
  for (let v = 0; v <= 0.9001; v += 0.01) {
    const iMa = Is * (Math.exp(v / (n * VT)) - 1) * 1000;
    if (iMa > 12) break;
    points.push([Number(v.toFixed(2)), Number(iMa.toFixed(4))]);
  }
  // Voltage at which the diode carries 1 mA: v = nVT ln(1 mA / Is)
  const vAt1mA = n * VT * Math.log(1e-3 / Is);
  const perDecade = 2.3 * n * VT * 1000;

  return (
    <div className="not-prose my-6 space-y-4 rounded-[var(--radius-md)] border border-card-border bg-muted p-4 sm:p-5">
      <p className="text-sm font-semibold text-heading">Try it: the diode equation</p>
      <div className="grid gap-4 sm:grid-cols-3">
        <Slider
          label="Saturation current Is"
          value={isExp}
          min={-16}
          max={-12}
          step={1}
          display={`10^${isExp} A`}
          onChange={setIsExp}
        />
        <Slider label="Ideality factor n" value={n} min={1} max={2} step={0.1} display={n.toFixed(1)} onChange={setN} />
        <Slider label="Temperature" value={tempC} min={-25} max={125} step={5} display={`${tempC} °C`} onChange={setTempC} />
      </div>
      <dl className="grid gap-3 text-sm sm:grid-cols-3">
        <div className="rounded-[var(--radius-sm)] bg-card p-3">
          <dt className="text-secondary">Thermal voltage VT = kT/q</dt>
          <dd className="font-mono text-lg text-heading">{(VT * 1000).toFixed(1)} mV</dd>
        </div>
        <div className="rounded-[var(--radius-sm)] bg-card p-3">
          <dt className="text-secondary">Voltage for 1 mA</dt>
          <dd className="font-mono text-lg text-heading">{vAt1mA.toFixed(3)} V</dd>
        </div>
        <div className="rounded-[var(--radius-sm)] bg-card p-3">
          <dt className="text-secondary">Change per decade of current (2.3nVT)</dt>
          <dd className="font-mono text-lg text-heading">{perDecade.toFixed(0)} mV</dd>
        </div>
      </dl>
      <Chart
        title="Forward current against forward voltage"
        description={`Diode current in milliamps for forward voltages from 0 to 0.9 volts, with Is = 10^${isExp} A, n = ${n.toFixed(1)} and ${tempC} °C. The current stays near zero, then rises steeply; it reaches 1 mA at about ${vAt1mA.toFixed(2)} V.`}
        series={[{ name: "i (mA)", data: points, area: true }]}
        xLabel="Forward voltage v (V)"
        yLabel="Current i (mA)"
        xMin={0}
        xMax={0.9}
        yMin={0}
        yMax={12}
        markers={vAt1mA > 0 && vAt1mA < 0.9 ? [{ x: Number(vAt1mA.toFixed(2)), label: "1 mA" }] : undefined}
        height={300}
      />
    </div>
  );
}
