import { conductivity, intrinsicConcentration } from "./semiconductor";

/**
 * Carrier concentrations for doped silicon in thermal equilibrium, from charge
 * neutrality plus the mass-action law np = ni^2.
 *
 *   n-type: n = ND/2 + sqrt((ND/2)^2 + ni^2),  p = ni^2 / n
 *   p-type: p = NA/2 + sqrt((NA/2)^2 + ni^2),  n = ni^2 / p
 *
 * The full square root keeps the model honest at high temperature, where the
 * thermally generated carriers start to outnumber the dopants.
 */

export type DopantType = "n" | "p";

export type DopingState = {
  ni: number;
  electrons: number;
  holes: number;
  majority: number;
  minority: number;
  majorityCarrier: "electron" | "hole";
  /** Conductivity in S/cm, for a relative comparison only. */
  conductivity: number;
  /** ni / majority: how close the material is to intrinsic behaviour. */
  intrinsicShare: number;
};

/** Undoped silicon, where thermal generation is the only source of carriers. */
export function intrinsicState(temperature = 300): DopingState {
  const ni = intrinsicConcentration(temperature);
  return {
    ni,
    electrons: ni,
    holes: ni,
    majority: ni,
    minority: ni,
    majorityCarrier: "electron",
    conductivity: conductivity(ni, ni),
    intrinsicShare: 1,
  };
}

export function dopingState({
  type,
  doping,
  temperature = 300,
}: {
  type: DopantType;
  doping: number;
  temperature?: number;
}): DopingState {
  const ni = intrinsicConcentration(temperature);
  const majority = doping / 2 + Math.sqrt((doping / 2) ** 2 + ni ** 2);
  const minority = (ni * ni) / majority;
  const electrons = type === "n" ? majority : minority;
  const holes = type === "p" ? majority : minority;

  return {
    ni,
    electrons,
    holes,
    majority,
    minority,
    majorityCarrier: type === "n" ? "electron" : "hole",
    conductivity: conductivity(electrons, holes),
    intrinsicShare: Math.min(1, ni / majority),
  };
}
