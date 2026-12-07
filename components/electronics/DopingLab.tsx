"use client";

import { useState } from "react";
import { dopingState, intrinsicState, type DopantType } from "@/lib/sim/doping";
import { formatDensity } from "@/lib/sim/semiconductor";
import Slider from "@/components/electronics/Slider";
import { Readout, ReadoutGrid } from "@/components/sim/SimReadout";
import { useMediaQuery } from "@/components/sim/useMediaQuery";

type Mode = "intrinsic" | DopantType;

const STYLE = `
@keyframes dope-wander {
  0% { transform: translate(0, 0); }
  25% { transform: translate(10px, -8px); }
  50% { transform: translate(-7px, 7px); }
  75% { transform: translate(8px, 9px); }
  100% { transform: translate(0, 0); }
}
.dope-carrier { animation-name: dope-wander; animation-timing-function: ease-in-out; animation-iteration-count: infinite; }
[data-motion="paused"] .dope-carrier { animation-play-state: paused; }
@media (prefers-reduced-motion: reduce) { .dope-carrier { animation: none; } }
`;

const MODES: { id: Mode; label: string }[] = [
  { id: "intrinsic", label: "Intrinsic" },
  { id: "n", label: "n-type (donors)" },
  { id: "p", label: "p-type (acceptors)" },
];

export default function DopingLab() {
  const compact = useMediaQuery("(max-width: 640px)");
  const [mode, setMode] = useState<Mode>("n");
  const [dopingExp, setDopingExp] = useState(16);
  const [tempC, setTempC] = useState(27);
  const [motionOn, setMotionOn] = useState(true);

  const temperature = tempC + 273.15;
  const doping = 10 ** dopingExp;
  const state = mode === "intrinsic" ? intrinsicState(temperature) : dopingState({ type: mode, doping, temperature });

  // A 5-column lattice on phones keeps the atoms and the dopant labels large
  // enough to read; the desktop drawing has room for eight.
  const layout = compact
    ? {
        width: 360,
        cols: 5,
        rows: 4,
        startX: 48,
        gapX: 64,
        startY: 96,
        gapY: 48,
        atomRadius: 14,
        dopantFont: 16,
        carrierRadius: 7,
        carrierFont: 11,
        rectX: 10,
        rectWidth: 340,
        freePositions: 8,
        dopantSites: [
          { col: 1, row: 1 },
          { col: 3, row: 2 },
        ],
      }
    : {
        width: 720,
        cols: 8,
        rows: 4,
        startX: 75,
        gapX: 78,
        startY: 100,
        gapY: 48,
        atomRadius: 13,
        dopantFont: 11,
        carrierRadius: 7,
        carrierFont: 10,
        rectX: 30,
        rectWidth: 660,
        freePositions: 12,
        dopantSites: [
          { col: 2, row: 1 },
          { col: 5, row: 2 },
        ],
      };

  const atomX = (col: number) => layout.startX + col * layout.gapX;
  const atomY = (row: number) => layout.startY + row * layout.gapY;
  const freePositions = Array.from({ length: layout.freePositions }, (_, i) =>
    compact
      ? { x: 78 + (i % 4) * 68, y: 124 + Math.floor(i / 4) * 48 }
      : { x: 114 + (i % 6) * 78, y: 124 + Math.floor(i / 6) * 48 }
  );

  const majorityCount =
    mode === "intrinsic" ? 4 : Math.min(layout.freePositions - 2, 5 + Math.round((dopingExp - 14) / 2));
  const minorityCount = Math.max(1, Math.min(compact ? 2 : 4, Math.round(Math.log10(state.ni) - 9)));
  const electronCount = mode === "p" ? minorityCount : mode === "intrinsic" ? 4 : majorityCount;
  const holeCount = mode === "n" ? minorityCount : mode === "intrinsic" ? 4 : majorityCount;

  const carrierDuration = Math.max(1.4, 4.2 - (tempC + 20) / 90);
  const material = mode === "intrinsic" ? "Intrinsic" : `${mode}-type`;
  const note =
    mode === "intrinsic"
      ? "No dopants: every carrier here is thermal, so electrons and holes come in equal numbers."
      : state.intrinsicShare > 0.2
        ? "The material is so hot that thermal carriers now rival the dopants; it is behaving almost like intrinsic silicon."
        : mode === "n"
          ? "Donors give free electrons; holes are the rare minority carriers, and rise quickly with temperature."
          : "Acceptors leave holes behind; electrons are the rare minority carriers, and rise quickly with temperature.";

  return (
    <div className="space-y-3" data-motion={motionOn ? "running" : "paused"}>
      <style>{STYLE}</style>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Material type">
        {MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={mode === item.id}
            onClick={() => setMode(item.id)}
            className={`min-h-9 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
              mode === item.id
                ? "border-accent bg-accent-bg text-heading"
                : "border-card-border bg-card text-body hover:border-accent"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <svg
        viewBox={`0 0 ${layout.width} 300`}
        className="h-auto w-full"
        role="img"
        aria-label={`${material} silicon at ${Math.round(temperature)} kelvin. Majority carrier density ${formatDensity(
          state.majority
        )} per cubic centimetre. ${note}`}
      >
        <rect x={layout.rectX} y={60} width={layout.rectWidth} height={200} rx={12} fill="var(--card)" stroke="var(--card-border)" />

        {/* Bonds first, so the atoms sit on top of them. */}
        <g stroke="var(--card-border)" strokeWidth="2" aria-hidden="true">
          {Array.from({ length: layout.rows }, (_, row) =>
            Array.from({ length: layout.cols - 1 }, (_, col) => (
              <line key={`h-${row}-${col}`} x1={atomX(col)} y1={atomY(row)} x2={atomX(col + 1)} y2={atomY(row)} />
            ))
          )}
          {Array.from({ length: layout.rows - 1 }, (_, row) =>
            Array.from({ length: layout.cols }, (_, col) => (
              <line key={`v-${row}-${col}`} x1={atomX(col)} y1={atomY(row)} x2={atomX(col)} y2={atomY(row + 1)} />
            ))
          )}
        </g>

        <g aria-hidden="true">
          {Array.from({ length: layout.rows }, (_, row) =>
            Array.from({ length: layout.cols }, (_, col) => {
              const isDopant = mode !== "intrinsic" && layout.dopantSites.some((site) => site.col === col && site.row === row);
              return (
                <g key={`atom-${row}-${col}`}>
                  <circle
                    cx={atomX(col)}
                    cy={atomY(row)}
                    r={layout.atomRadius}
                    fill={isDopant ? "var(--accent-warm-bg)" : "var(--card)"}
                    stroke={isDopant ? "var(--accent-warm)" : "var(--card-border)"}
                    strokeWidth="1.5"
                  />
                  {isDopant ? (
                    <text
                      x={atomX(col)}
                      y={atomY(row) + 5}
                      textAnchor="middle"
                      fontSize={layout.dopantFont}
                      fontWeight="600"
                      fill="var(--accent-warm)"
                    >
                      {mode === "n" ? "P" : "B"}
                    </text>
                  ) : null}
                </g>
              );
            })
          )}
        </g>

        {/* The extra carrier a dopant contributes. */}
        {mode !== "intrinsic" ? (
          <g aria-hidden="true">
            {layout.dopantSites.map((site, i) => {
              const x = atomX(site.col) + layout.atomRadius + 7;
              const y = atomY(site.row) - layout.atomRadius - 4;
              return mode === "n" ? (
                <g key={`donor-${i}`} className="dope-carrier" style={{ animationDuration: `${carrierDuration}s`, animationDelay: `${i * 0.6}s` }}>
                  <circle cx={x} cy={y} r={layout.carrierRadius} fill="var(--accent)" />
                  <text x={x} y={y + 3} textAnchor="middle" fontSize={layout.carrierFont} fill="var(--accent-contrast)">
                    −
                  </text>
                </g>
              ) : (
                <g key={`acceptor-${i}`} className="dope-carrier" style={{ animationDuration: `${carrierDuration}s`, animationDelay: `${i * 0.6}s` }}>
                  <circle cx={x} cy={y} r={layout.carrierRadius} fill="var(--accent-warm-bg)" stroke="var(--accent-warm)" strokeWidth="1.5" />
                  <text x={x} y={y + 3} textAnchor="middle" fontSize={layout.carrierFont} fill="var(--accent-warm)">
                    +
                  </text>
                </g>
              );
            })}
          </g>
        ) : null}

        {/* Free electrons and holes, wandering through the gaps. */}
        <g aria-hidden="true">
          {freePositions.slice(0, electronCount).map((spot, i) => (
            <g
              key={`free-e-${i}`}
              className="dope-carrier"
              style={{ animationDuration: `${carrierDuration + (i % 3) * 0.5}s`, animationDelay: `${i * 0.27}s` }}
            >
              <circle cx={spot.x} cy={spot.y} r={layout.carrierRadius} fill="var(--accent)" />
              <text x={spot.x} y={spot.y + 3} textAnchor="middle" fontSize={layout.carrierFont} fill="var(--accent-contrast)">
                −
              </text>
            </g>
          ))}
          {freePositions.slice(0, holeCount).map((spot, i) => (
            <g
              key={`free-h-${i}`}
              className="dope-carrier"
              style={{ animationDuration: `${carrierDuration + (i % 4) * 0.4}s`, animationDelay: `${i * 0.31}s` }}
            >
              <circle cx={spot.x} cy={spot.y} r={layout.carrierRadius} fill="var(--accent-warm-bg)" stroke="var(--accent-warm)" strokeWidth="1.5" />
              <text x={spot.x} y={spot.y + 3} textAnchor="middle" fontSize={layout.carrierFont} fill="var(--accent-warm)">
                +
              </text>
            </g>
          ))}
        </g>
      </svg>

      <p className="text-xs text-secondary">
        {mode === "intrinsic"
          ? "Pure silicon: an electron–hole pair for every thermal generation event."
          : `${mode}-type silicon with ${formatDensity(doping)} dopant atoms per cm³.`}
      </p>

      <div className="flex flex-wrap items-end gap-4">
        {mode !== "intrinsic" ? (
          <div className="min-w-[220px] flex-1">
            <Slider
              label="Doping concentration"
              value={dopingExp}
              min={14}
              max={18}
              step={0.5}
              display={`${formatDensity(doping)} cm⁻³`}
              onChange={setDopingExp}
            />
          </div>
        ) : (
          <p className="flex-1 text-sm text-secondary">No dopant atoms: switch to n-type or p-type to add them.</p>
        )}
        <div className="min-w-[200px] flex-1">
          <Slider label="Temperature" value={tempC} min={-20} max={350} step={10} display={`${tempC} °C`} onChange={setTempC} />
        </div>
        <button
          type="button"
          onClick={() => setMotionOn((on) => !on)}
          className="min-h-9 rounded-full border border-card-border bg-card px-3 py-1.5 text-sm font-medium text-body transition-colors hover:border-accent"
        >
          {motionOn ? "Pause motion" : "Play motion"}
        </button>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-secondary">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border border-card-border bg-card" aria-hidden="true" /> silicon atom
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" /> electron (−)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full border border-accent-warm" aria-hidden="true" /> hole (+)
        </span>
        {mode !== "intrinsic" ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="font-mono font-semibold text-accent-warm" aria-hidden="true">
              {mode === "n" ? "P" : "B"}
            </span>
            {mode === "n" ? "donor" : "acceptor"}
          </span>
        ) : null}
      </div>

      <ReadoutGrid>
        <Readout
          label="Electrons"
          value={`${formatDensity(state.electrons)} cm⁻³`}
          hint={mode === "intrinsic" ? "= ni" : state.majorityCarrier === "electron" ? "majority carrier" : "minority carrier"}
        />
        <Readout
          label="Holes"
          value={`${formatDensity(state.holes)} cm⁻³`}
          hint={mode === "intrinsic" ? "= ni" : state.majorityCarrier === "hole" ? "majority carrier" : "minority carrier"}
        />
        <Readout label="Intrinsic ni" value={`${formatDensity(state.ni)} cm⁻³`} hint="at this temperature" />
        <Readout
          label="Conductivity"
          value={state.conductivity >= 0.01 ? `${state.conductivity.toFixed(2)} S/cm` : `${formatDensity(state.conductivity, 2)} S/cm`}
          hint="relative comparison"
        />
      </ReadoutGrid>

      <p className="font-mono text-xs text-secondary">n · p = ni² = {formatDensity(state.electrons * state.holes)} cm⁻⁶</p>
      <p className="text-sm text-body">{note}</p>
    </div>
  );
}
