"use client";

import { useState } from "react";
import SimFrame from "@/components/sim/SimFrame";
import Slider from "./Slider";

const VZ = 5.1;
const IZ_MIN = 5; // mA, the minimum Zener current the lesson asks for

const ohms = (r: number) => (r >= 1000 ? `${(r / 1000).toFixed(r % 1000 ? 2 : 0)} kΩ` : `${r} Ω`);
const mA = (i: number) => `${i.toFixed(1)} mA`;

/** A subscripted label such as V_in, drawn in SVG text. */
function Sub({ x, y, base, sub, anchor = "middle", className = "fill-[var(--heading)]", extra }: { x: number; y: number; base: string; sub: string; anchor?: "start" | "middle" | "end"; className?: string; extra?: string }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={13} className={className}>
      {base}
      <tspan dy={4} fontSize={10}>
        {sub}
      </tspan>
      {extra ? <tspan dy={-4}>{extra}</tspan> : null}
    </text>
  );
}

/** A small filled arrowhead on a wire, pointing right or down. */
const Arrow = ({ x, y, dir }: { x: number; y: number; dir: "right" | "down" }) => (
  <polygon
    points={dir === "right" ? `${x - 6},${y - 5} ${x + 4},${y} ${x - 6},${y + 5}` : `${x - 5},${y - 6} ${x},${y + 4} ${x + 5},${y - 6}`}
    fill="var(--accent)"
  />
);

/**
 * The Zener regulator as a circuit: V_in, the series resistor R1, and the Zener and load in parallel from the
 * output node to ground. Sliders change V_in, R1 and the load; the readouts show where the current through R1
 * goes (I = I_Z + I_L) and warn when the Zener no longer gets its minimum current.
 */
export default function ZenerRegulator() {
  const [vin, setVin] = useState(12);
  const [r1, setR1] = useState(680);
  const [rl, setRl] = useState(1000);

  // With the Zener conducting, V_out = V_Z. If the divider alone gives less than V_Z, the Zener is off.
  const divider = (vin * rl) / (r1 + rl);
  const on = divider > VZ;
  const vout = on ? VZ : divider;
  const iR1 = ((vin - vout) / r1) * 1000;
  const iL = (vout / rl) * 1000;
  const iZ = on ? iR1 - iL : 0;
  const tone = !on ? "bad" : iZ < IZ_MIN ? "warn" : "ok";

  const zenerStroke = on ? "var(--heading)" : "var(--secondary)";
  const wire = { stroke: "var(--heading)", strokeWidth: 2, fill: "none" } as const;

  return (
    <SimFrame
      title="Zener regulator: where the current goes"
      intro="The current through R₁ splits at the output node: some through the Zener, the rest through the load. Raise the input voltage or lower the load resistance and watch the Zener's share."
      footnote={`Zener voltage ${VZ} V. The lesson asks for at least ${IZ_MIN} mA through the Zener.`}
    >
      <div className="space-y-4">
        <svg viewBox="0 0 400 210" className="mx-auto block h-auto w-full max-w-[480px] rounded-[var(--radius-sm)] border border-card-border bg-card" role="img" aria-label={`Circuit: V_in ${vin} V, R1 ${ohms(r1)}, Zener and load ${ohms(rl)} in parallel to ground. Current through R1 ${mA(iR1)}, Zener ${mA(iZ)}, load ${mA(iL)}.`}>
          {/* source */}
          <path d="M50 40 V90 M50 130 V180" {...wire} />
          <circle cx={50} cy={110} r={20} {...wire} />
          <text x={50} y={104} textAnchor="middle" fontSize={13} className="fill-[var(--heading)]">+</text>
          <text x={50} y={124} textAnchor="middle" fontSize={13} className="fill-[var(--heading)]">−</text>
          <Sub x={22} y={114} base="V" sub="in" anchor="end" />
          <text x={22} y={132} textAnchor="end" fontSize={12} className="fill-[var(--secondary)]">{vin} V</text>

          {/* top wire with R1 */}
          <path d="M50 40 H100 l5 -8 l10 16 l10 -16 l10 16 l10 -16 l10 16 l5 -8 H330" {...wire} />
          <Sub x={130} y={22} base="R" sub="1" extra={` ${ohms(r1)}`} />
          <Arrow x={188} y={40} dir="right" />
          <text x={188} y={60} textAnchor="middle" fontSize={12} className="fill-[var(--accent)] font-semibold">{mA(iR1)}</text>

          {/* output node */}
          <circle cx={230} cy={40} r={4} fill="var(--heading)" />
          <Sub x={230} y={22} base="V" sub="out" extra={` ${vout.toFixed(2)} V`} />

          {/* Zener, reverse biased: cathode up */}
          <path d="M230 40 V98 M230 122 V180" stroke={zenerStroke} strokeWidth={2} fill="none" />
          <polygon points="218,122 242,122 230,100" fill="none" stroke={zenerStroke} strokeWidth={2} />
          <path d="M214 104 l4 -4 H242 l4 -4" stroke={zenerStroke} strokeWidth={2} fill="none" />
          {on && <Arrow x={230} y={78} dir="down" />}
          <Sub x={250} y={106} base="I" sub="Z" anchor="start" className="fill-[var(--accent)]" />
          <text x={250} y={124} textAnchor="start" fontSize={12} className={tone === "ok" ? "fill-[var(--accent)] font-semibold" : "fill-[var(--error)] font-semibold"}>
            {mA(iZ)}
          </text>

          {/* load */}
          <path d="M330 40 V85 l-8 5 l16 10 l-16 10 l16 10 l-8 5 V180" {...wire} />
          <Arrow x={290} y={40} dir="right" />
          <Sub x={290} y={60} base="I" sub="L" extra={` ${mA(iL)}`} className="fill-[var(--accent)]" />
          <Sub x={348} y={106} base="R" sub="L" anchor="start" />
          <text x={348} y={124} textAnchor="start" fontSize={12} className="fill-[var(--secondary)]">{ohms(rl)}</text>

          {/* ground rail */}
          <path d="M50 180 H330 M220 188 H240 M224 194 H236 M228 200 H232" {...wire} />
        </svg>

        <div className="grid gap-3 sm:grid-cols-3">
          <Slider label="Input voltage" value={vin} min={6} max={18} step={0.5} display={`${vin} V`} onChange={setVin} />
          <Slider label="Series resistor R₁" value={r1} min={220} max={2200} step={10} display={ohms(r1)} onChange={setR1} />
          <Slider label="Load resistor" value={rl} min={200} max={5000} step={50} display={ohms(rl)} onChange={setRl} />
        </div>

        <p className="rounded-[var(--radius-sm)] bg-card px-3 py-2 font-mono text-xs text-body sm:text-sm">
          ({vin} − {vout.toFixed(2)}) V ÷ {ohms(r1)} = {mA(iR1)} = I<sub>Z</sub> {mA(iZ)} + I<sub>L</sub> {mA(iL)}
        </p>

        <p
          aria-live="polite"
          className={`min-h-12 rounded-[var(--radius-sm)] px-3 py-2 text-sm ${tone === "ok" ? "bg-success-bg text-success" : tone === "warn" ? "bg-warning-bg text-warning" : "bg-error-bg text-error"}`}
        >
          {tone === "ok" && `Regulating: the Zener gets ${mA(iZ)}, above the ${IZ_MIN} mA minimum, so the output stays at ${VZ} V.`}
          {tone === "warn" && `Only ${mA(iZ)} is left for the Zener, below the ${IZ_MIN} mA minimum. The output is at the edge of regulation: a smaller R₁ would fix it.`}
          {tone === "bad" &&
            `Out of regulation: R₁ and the load form a plain voltage divider giving only ${vout.toFixed(2)} V, below the Zener voltage, so the Zener carries no current and the output follows the input.`}
        </p>
      </div>
    </SimFrame>
  );
}
