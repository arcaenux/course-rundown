import {
  ELEMENTARY_CHARGE,
  SILICON_PERMITTIVITY,
  VACUUM_PERMITTIVITY,
  intrinsicConcentration,
  thermalVoltage,
} from "./semiconductor";

/**
 * Step-junction model for the p-n junction lessons.
 *
 *   V0 = VT ln(NA ND / ni^2)
 *   W  = sqrt( (2 ε (V0 - V) / q) (1/NA + 1/ND) )
 *
 * Both dopings are given in cm^-3, the bias in volts. A positive bias is
 * forward bias (it reduces the barrier).
 */

export type JunctionBias = "reverse" | "equilibrium" | "forward" | "conducting";

export type JunctionState = {
  /** Built-in potential V0 in volts. */
  builtInVoltage: number;
  /** Depletion width in micrometres. */
  widthMicrometres: number;
  /** Barrier that is left, V0 - V, in volts. */
  barrierLeft: number;
  /** Peak electric field in kV/cm. */
  peakFieldKvPerCm: number;
  regime: JunctionBias;
  /** 0..1 share of the equilibrium width, for drawing. */
  widthFraction: number;
};

const EQUILIBRIUM_WIDTH_AT = 0.5; // µm, only used to scale the drawing

export function builtInPotential(acceptorDensity: number, donorDensity: number, temperature = 300): number {
  const ni = intrinsicConcentration(temperature);
  return thermalVoltage(temperature) * Math.log((acceptorDensity * donorDensity) / (ni * ni));
}

export function depletionWidth(
  acceptorDensity: number,
  donorDensity: number,
  bias: number,
  temperature = 300
): number {
  const barrier = builtInPotential(acceptorDensity, donorDensity, temperature) - bias;
  if (barrier <= 0) return 0;
  const na = acceptorDensity * 1e6; // m^-3
  const nd = donorDensity * 1e6;
  const metres = Math.sqrt(
    ((2 * SILICON_PERMITTIVITY * VACUUM_PERMITTIVITY) / ELEMENTARY_CHARGE) * barrier * (1 / na + 1 / nd)
  );
  return metres * 1e6; // µm
}

function regimeFor(bias: number, builtInVoltage: number): JunctionBias {
  if (bias >= builtInVoltage - 0.05) return "conducting";
  if (bias > 0.02) return "forward";
  if (bias < -0.02) return "reverse";
  return "equilibrium";
}

export function junctionState({
  acceptorDensity = 1e16,
  donorDensity = 1e16,
  bias,
  temperature = 300,
}: {
  acceptorDensity?: number;
  donorDensity?: number;
  bias: number;
  temperature?: number;
}): JunctionState {
  const builtInVoltage = builtInPotential(acceptorDensity, donorDensity, temperature);
  const width = depletionWidth(acceptorDensity, donorDensity, bias, temperature);
  const barrierLeft = Math.max(0, builtInVoltage - bias);
  const peakField = width > 0 ? (2 * barrierLeft) / (width * 1e-6) : 0;

  return {
    builtInVoltage,
    widthMicrometres: width,
    barrierLeft,
    peakFieldKvPerCm: peakField / 1e5,
    regime: regimeFor(bias, builtInVoltage),
    widthFraction: Math.min(1, width / EQUILIBRIUM_WIDTH_AT),
  };
}
