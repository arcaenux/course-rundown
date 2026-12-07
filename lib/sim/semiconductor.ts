/**
 * Shared silicon constants and carrier maths used by the Electronics
 * simulations. Everything is in the units the course uses: concentrations in
 * cm^-3, energies in eV, temperatures in kelvin.
 */

export const ELEMENTARY_CHARGE = 1.602176634e-19; // C
export const BOLTZMANN = 1.380649e-23; // J/K
export const BOLTZMANN_EV = 8.617333262e-5; // eV/K
export const VACUUM_PERMITTIVITY = 8.8541878128e-12; // F/m
export const SILICON_PERMITTIVITY = 11.7; // relative
export const SILICON_BAND_GAP = 1.12; // eV, the value the slides use
export const INTRINSIC_AT_300K = 1.5e10; // cm^-3
export const ROOM_TEMPERATURE = 300; // K

/** kT/q in volts. About 25.9 mV at room temperature. */
export function thermalVoltage(temperature = ROOM_TEMPERATURE): number {
  return (BOLTZMANN * temperature) / ELEMENTARY_CHARGE;
}

// Electron and hole mobilities in silicon, cm^2/(V s). Order-of-magnitude
// values from the course tables; good enough for a relative comparison.
export const ELECTRON_MOBILITY = 1350;
export const HOLE_MOBILITY = 480;

/**
 * Intrinsic carrier concentration at a temperature, from
 * ni(T) = ni(300 K) (T/300)^1.5 exp(Eg/2k (1/300 - 1/T)).
 * At 360 K this gives about 7e11 cm^-3, so ni^2 grows by ~2300, which matches
 * the worked example in the doping lesson.
 */
export function intrinsicConcentration(temperature = ROOM_TEMPERATURE): number {
  const ratio = temperature / ROOM_TEMPERATURE;
  const exponent = (SILICON_BAND_GAP / (2 * BOLTZMANN_EV)) * (1 / ROOM_TEMPERATURE - 1 / temperature);
  return INTRINSIC_AT_300K * Math.pow(ratio, 1.5) * Math.exp(exponent);
}

export function conductivity(electrons: number, holes: number): number {
  return ELEMENTARY_CHARGE * (ELECTRON_MOBILITY * electrons + HOLE_MOBILITY * holes); // S/cm
}

/** Formats a density for display, e.g. 1.5e15 -> "1.5 × 10¹⁵". */
export function formatDensity(value: number, digits = 1): string {
  if (!Number.isFinite(value) || value <= 0) return "0";
  const exponent = Math.floor(Math.log10(value));
  const mantissa = value / 10 ** exponent;
  const rounded = mantissa.toFixed(digits);
  const superscript = String(exponent)
    .split("")
    .map((ch) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(ch)] ?? ch)
    .join("")
    .replace("-", "⁻");
  return `${rounded} × 10${superscript}`;
}
