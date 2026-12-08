"use client";

import { useState } from "react";
import { junctionState } from "@/lib/sim/pnJunction";
import Slider from "@/components/electronics/Slider";
import { Readout, ReadoutGrid } from "@/components/sim/SimReadout";
import { useMediaQuery } from "@/components/sim/useMediaQuery";

const BIAS_MIN = -5;
const BIAS_MAX = 0.7;

const STYLE = `
@keyframes pn-wander-right { from { transform: translateX(0); } to { transform: translateX(24px); } }
@keyframes pn-wander-left { from { transform: translateX(0); } to { transform: translateX(-24px); } }
.pn-carrier { animation-timing-function: ease-in-out; animation-iteration-count: infinite; animation-direction: alternate; }
.pn-hole { animation-name: pn-wander-right; }
.pn-electron { animation-name: pn-wander-left; }
[data-motion="paused"] .pn-carrier { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) { .pn-carrier { animation: none; } }
`;

function explanation(bias: number): string {
  if (bias <= -0.05) {
    return "Reverse bias: the depletion layer widens, the barrier grows, and only a tiny leakage current flows.";
  }
  if (bias >= 0.55) {
    return "Strong forward bias: the barrier is nearly gone, so diffusion wins and a large forward current flows.";
  }
  if (bias > 0.05) {
    return "Forward bias: the layer narrows and the barrier falls, so more majority carriers cross the junction.";
  }
  return "Equilibrium: diffusion of majority carriers and drift of minority carriers balance, so there is no net current.";
}

export default function PNJunctionLab() {
  const compact = useMediaQuery("(max-width: 640px)");
  const [bias, setBias] = useState(0);
  const [motionOn, setMotionOn] = useState(true);
  const state = junctionState({ bias });

  // One drawing, two layouts: a narrow 360-unit canvas on phones so the labels
  // and carriers stay legible, and the full 720-unit one elsewhere.
  const layout = compact
    ? {
        width: 360,
        bodyLeft: 16,
        bodyRight: 344,
        centre: 180,
        bandBase: 20,
        bandRange: 60,
        labelY: 58,
        labelFont: 16,
        ionRadius: 9,
        ionFont: 11,
        carrierRadius: 9,
        carrierFont: 11,
        fieldFont: 13,
        holeStart: 40,
        holeSpacing: 40,
        electronStart: 320,
        electronSpacing: 36,
        columns: 3,
      }
    : {
        width: 720,
        bodyLeft: 40,
        bodyRight: 680,
        centre: 360,
        bandBase: 30,
        bandRange: 150,
        labelY: 58,
        labelFont: 14,
        ionRadius: 8,
        ionFont: 11,
        carrierRadius: 8,
        carrierFont: 11,
        fieldFont: 12,
        holeStart: 70,
        holeSpacing: 44,
        electronStart: 650,
        electronSpacing: 44,
        columns: 5,
      };

  const bandWidth = state.widthMicrometres > 0 ? layout.bandBase + layout.bandRange * Math.min(1, state.widthFraction) : 0;
  const pRight = layout.centre - bandWidth / 2;
  const nLeft = layout.centre + bandWidth / 2;
  const showField = bandWidth > (compact ? 40 : 46);
  const showIons = bandWidth > (compact ? 38 : 40);
  const forward = bias > 0.05;
  const reverse = bias < -0.05;
  const note = explanation(bias);

  const carriers = Array.from({ length: layout.columns * 2 }, (_, i) => i);

  return (
    <div className="space-y-3" data-motion={motionOn ? "running" : "paused"}>
      <style>{STYLE}</style>

      <svg
        viewBox={`0 0 ${layout.width} 290`}
        className="h-auto w-full"
        role="img"
        aria-label={`p-type silicon on the left and n-type silicon on the right, separated by a ${state.widthMicrometres.toFixed(
          2
        )} micrometre depletion region. ${note}`}
      >
        <text
          x={compact ? 70 : 120}
          y={layout.labelY}
          textAnchor="middle"
          fill="var(--heading)"
          fontSize={layout.labelFont}
          fontWeight="600"
        >
          p-type
        </text>
        <text
          x={compact ? 290 : 600}
          y={layout.labelY}
          textAnchor="middle"
          fill="var(--heading)"
          fontSize={layout.labelFont}
          fontWeight="600"
        >
          n-type
        </text>

        <rect
          x={layout.bodyLeft}
          y={76}
          width={pRight - layout.bodyLeft}
          height={136}
          rx={10}
          fill="var(--accent-warm-bg)"
          stroke="var(--accent-warm)"
          strokeWidth="1.5"
        />
        <rect
          x={nLeft}
          y={76}
          width={layout.bodyRight - nLeft}
          height={136}
          rx={10}
          fill="var(--accent-bg)"
          stroke="var(--accent)"
          strokeWidth="1.5"
        />

        {/* Depletion region: no free carriers, only fixed ions. */}
        <rect x={pRight} y={76} width={bandWidth} height={136} fill="var(--card)" stroke="var(--secondary)" strokeDasharray="4 3" />

        {showField ? (
          <g aria-hidden="true">
            <line x1={nLeft + 14} y1={92} x2={pRight - 14} y2={92} stroke="var(--secondary)" strokeWidth="1.5" />
            <polygon points={`${pRight - 14},92 ${pRight - 4},87 ${pRight - 4},97`} fill="var(--secondary)" />
            <text x={layout.centre} y={84} textAnchor="middle" fill="var(--secondary)" fontSize={layout.fieldFont}>
              E
            </text>
          </g>
        ) : null}

        {/* Fixed acceptor ions (negative, p side) and donor ions (positive, n side). */}
        {showIons ? (
          <g aria-hidden="true">
            {[108, 152, 196].map((y) => (
              <g key={`a-${y}`}>
                <circle cx={pRight + layout.ionRadius + 3} cy={y} r={layout.ionRadius} fill="var(--card)" stroke="var(--accent-warm)" strokeWidth="1.5" />
                <text x={pRight + layout.ionRadius + 3} y={y + 4} textAnchor="middle" fill="var(--accent-warm)" fontSize={layout.ionFont}>
                  −
                </text>
              </g>
            ))}
            {[108, 152, 196].map((y) => (
              <g key={`d-${y}`}>
                <circle cx={nLeft - layout.ionRadius - 3} cy={y} r={layout.ionRadius} fill="var(--card)" stroke="var(--accent)" strokeWidth="1.5" />
                <text x={nLeft - layout.ionRadius - 3} y={y + 4} textAnchor="middle" fill="var(--accent)" fontSize={layout.ionFont}>
                  +
                </text>
              </g>
            ))}
          </g>
        ) : null}

        {/* Mobile carriers, exaggerated in number for the drawing. */}
        <g aria-hidden="true">
          {carriers.map((i) => {
            const x = layout.holeStart + (i % layout.columns) * layout.holeSpacing;
            const y = i < layout.columns ? 108 : 172;
            return (
              <g key={`h-${i}`} className="pn-carrier pn-hole" style={{ animationDelay: `${(i % 5) * 0.32}s`, animationDuration: `${2.1 + (i % 3) * 0.45}s` }}>
                <circle cx={x} cy={y} r={layout.carrierRadius} fill="var(--accent-warm-bg)" stroke="var(--accent-warm)" strokeWidth="1.5" />
                <text x={x} y={y + 4} textAnchor="middle" fill="var(--accent-warm)" fontSize={layout.carrierFont}>
                  +
                </text>
              </g>
            );
          })}
          {carriers.map((i) => {
            const x = layout.electronStart - (i % layout.columns) * layout.electronSpacing;
            const y = i < layout.columns ? 108 : 172;
            return (
              <g key={`e-${i}`} className="pn-carrier pn-electron" style={{ animationDelay: `${(i % 4) * 0.36}s`, animationDuration: `${2.3 + (i % 3) * 0.4}s` }}>
                <circle cx={x} cy={y} r={layout.carrierRadius} fill="var(--accent)" />
                <text x={x} y={y + 4} textAnchor="middle" fill="var(--accent-contrast)" fontSize={layout.carrierFont}>
                  −
                </text>
              </g>
            );
          })}
        </g>

        {/* Net current: forward is p → n, reverse leakage is n → p. */}
        {forward || reverse ? (
          <g aria-hidden="true">
            <line
              x1={reverse ? layout.centre + 70 : layout.centre - 70}
              y1={262}
              x2={reverse ? layout.centre - 70 : layout.centre + 70}
              y2={262}
              stroke="var(--accent)"
              strokeWidth="2"
              strokeDasharray={reverse ? "5 4" : undefined}
            />
            <polygon
              points={
                reverse
                  ? `${layout.centre - 70},262 ${layout.centre - 58},256 ${layout.centre - 58},268`
                  : `${layout.centre + 70},262 ${layout.centre + 58},256 ${layout.centre + 58},268`
              }
              fill="var(--accent)"
            />
          </g>
        ) : null}
      </svg>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-secondary">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border border-accent-warm" aria-hidden="true" /> hole (+)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" /> electron (−)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border border-secondary bg-card" aria-hidden="true" /> fixed ion
        </span>
        <span>
          {forward ? "arrow: forward current (p → n)" : reverse ? "arrow: reverse leakage (n → p)" : "no net current: diffusion = drift"}
        </span>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[220px] flex-1">
          <Slider
            label="Applied voltage (positive = forward)"
            value={bias}
            min={BIAS_MIN}
            max={BIAS_MAX}
            step={0.05}
            display={`${bias > 0 ? "+" : ""}${bias.toFixed(2)} V`}
            onChange={setBias}
          />
        </div>
        <button
          type="button"
          onClick={() => setMotionOn((on) => !on)}
          className="min-h-9 rounded-full border border-card-border bg-card px-3 py-1.5 text-sm font-medium text-body transition-colors hover:border-accent"
        >
          {motionOn ? "Pause motion" : "Play motion"}
        </button>
      </div>

      <ReadoutGrid>
        <Readout label="Built-in barrier V₀" value={`${state.builtInVoltage.toFixed(2)} V`} />
        <Readout label="Barrier left (V₀ − V)" value={`${state.barrierLeft.toFixed(2)} V`} />
        <Readout label="Depletion width" value={`${state.widthMicrometres.toFixed(2)} µm`} hint="0.1 – 1 µm at equilibrium" />
        <Readout label="Peak field" value={`${state.peakFieldKvPerCm.toFixed(0)} kV/cm`} />
      </ReadoutGrid>

      <p className="text-sm text-body">{note}</p>
    </div>
  );
}
