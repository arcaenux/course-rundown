// CSM 251 midsem, test and assignment questions, from the photos in "Electronics Past Papers.pdf".
// Only questions that are not already in the end-of-semester set (pastPaper.ts) are here; the rest
// of those photos repeat that paper. Figures are described in words.
//
// Every answer was worked out independently. Several photos have answers circled by a student; where
// a circled answer is wrong, the question says so in `sourceIssue`.
import type { ElectronicsPastQuestion, ElectronicsPastTopic } from "./pastPaper";
import { ELECTRONICS_TOPIC_LABELS } from "./pastPaper";

const SRC = "CSM 251 midsem & tests";

function q(
  id: string,
  page: number,
  originalNumber: string,
  topic: ElectronicsPastTopic,
  question: string,
  options: string[],
  correctIndex: number,
  explanation: string,
  sourceIssue?: string
): ElectronicsPastQuestion {
  return { id: `elec-ms-${id}`, topic, question, options, correctIndex, explanation, source: { pdf: SRC, page, originalNumber }, sourceIssue };
}

const BIAS = ["Forward biased", "Reverse biased"];
const biasIntro = "A silicon diode has its anode (the triangle side) at one voltage and its cathode (the bar side) at another.";

function bias(part: string, anode: string, cathode: string, forward: boolean, why: string) {
  return q(
    `bias-${part}`,
    1,
    `13(${part})`,
    "diodes",
    `${biasIntro}\n\nDiode (${part}): anode at ${anode}, cathode at ${cathode}. Is it forward or reverse biased?`,
    BIAS,
    forward ? 0 : 1,
    why
  );
}

export const electronicsMidsemQuestions: ElectronicsPastQuestion[] = [
  // ── Diode bias (test, Q13): written in the paper, one question per diode here ──
  bias("a", "0 V", "+1.3 V", false, "The cathode is 1.3 V above the anode, so the junction is reverse biased."),
  bias("b", "+3 V", "+5 V", false, "Both terminals are positive, but what matters is the difference: the cathode is 2 V above the anode, so it is reverse biased."),
  bias("c", "+0.2 V", "+0.7 V", false, "The cathode is 0.5 V above the anode: reverse biased. (A 0.7 V label doesn't make a diode conduct; only the anode-minus-cathode voltage counts.)"),
  bias("d", "+5 V", "0 V", true, "The anode is 5 V above the cathode, far more than the 0.7 V a silicon diode needs: forward biased."),
  bias("e", "−12 V", "−15 V", true, "Both are negative, but the anode (−12 V) is 3 V above the cathode (−15 V), so the diode is forward biased."),
  bias("f", "+6 V", "+8.3 V", false, "The cathode is 2.3 V above the anode: reverse biased."),

  // ── Diode models (test, Q5–6) ──
  q("iterative", 3, "5", "diodes", "Figure 1: a DC source V_DD in series with a resistor R and a diode; the diode current is I_D and its voltage V_D.\n\nFind V_D for V_DD = 5 V and R = 10 kΩ. Assume the diode has a voltage of 0.7 V at 1 mA, and that the voltage changes by 0.1 V per decade of current change. Use iterative analysis.", [
    "0.666 V",
    "0.665 V",
    "0.674 V",
    "0.663 V",
  ], 3, "Start with V_D = 0.7 V: I_D = (5 − 0.7) / 10 kΩ = 0.430 mA. Correct the voltage: V_D = 0.7 + 0.1 log₁₀(0.430 / 1) = 0.7 − 0.037 = 0.663 V. Again: I_D = (5 − 0.663) / 10 kΩ = 0.434 mA, so V_D = 0.7 + 0.1 log₁₀(0.434) = 0.664 V. It has settled at about 0.663–0.664 V, and (d) is the nearest option.", "The circled answer on the photo is (c), 0.674 V. That would need a current of about 0.55 mA, more than this circuit can give (at most 0.43 mA)."),
  q("pwl", 3, "6", "diodes", "Figure 1 again (V_DD = 5 V, R = 10 kΩ). Estimate I_D using the piecewise-linear model with V_D0 = 0.65 V and r_D = 20 Ω.", [
    "0.434 mA",
    "0.344 mA",
    "0.334 mA",
    "0.333 mA",
  ], 0, "I_D = (V_DD − V_D0) / (R + r_D) = (5 − 0.65) / (10 000 + 20) = 4.35 / 10 020 = 0.434 mA. (V_D = 0.65 + 0.434 mA × 20 Ω = 0.659 V.)", "The circled answer on the photo is (c), 0.334 mA, which looks like a slip in the first digit. The handwritten solution sheet in the same file gets 0.434 mA."),

  // ── The p–n junction and doping (assignment 1) ──
  q("depletion-name", 12, "5", "pn-junction", "An alternative name for the depletion region is:", [
    "Bound charge region",
    "Space-charge region",
    "Barrier potential region",
    "Diffusion region",
  ], 1, "The depletion region holds the uncovered (ionised) donor and acceptor charges, so it is also called the space-charge region."),
  q("donor-element", 12, "7", "semiconductors", "Figure 1: the band diagram of a silicon semiconductor. An extra energy level F, filled with electrons, sits just below the conduction band, a small gap E_F under it.\n\nWhich of the following elements is responsible for creating the energy level marked F?", [
    "Indium",
    "Boron",
    "Germanium",
    "Arsenic",
  ], 3, "A filled level just below the conduction band is a donor level, so the impurity is pentavalent (group V): arsenic. Indium and boron are trivalent acceptors (their level sits just above the valence band), and germanium is group IV, like silicon, so it adds no level."),
  q("donor-gap", 12, "8", "semiconductors", "The energy gap represented by E_F in Figure 1 (between the donor level F and the conduction band) has a value of about:", [
    "0.01 eV",
    "0.001 eV",
    "0.025 eV",
    "0.0025 eV",
  ], 0, "The course notes put the donor level about 0.01 eV below the conduction band. Room-temperature thermal energy (kT ≈ 0.025 eV) is larger than that, which is why nearly every donor is ionised at room temperature.", "The circled answer on the photo is (c), 0.025 eV. That is kT, the thermal energy at room temperature, not the donor gap. The same mistake appears in the end-of-semester paper's key."),

  // ── Logic gates (test) ──
  q("truth-table", 25, "4", "digital-logic", "A gate has three inputs A, B, C and output X. Its truth table gives X = 1 for every input combination except A = B = C = 1, where X = 0.\n\nWhat type of logic gate is this?", [
    "3-input OR",
    "3-input AND",
    "3-input NOR",
    "3-input NAND",
    "None of the above",
  ], 3, "The output is 0 only when all inputs are 1: that is AND followed by NOT, a 3-input NAND. (An OR would be 0 only for 000; a NOR would be 1 only for 000.)", "The answer circled on the photo is (e), \"none of the above\". The table matches a 3-input NAND exactly."),
  q("nand-and", 25, "5", "digital-logic", "Circuit: x and y feed a NAND gate. Its output and z feed an AND gate, which gives the output.\n\nWhat function does the circuit implement?", [
    "x̄·ȳ + z",
    "(x̄ + ȳ)·z",
    "x̄·ȳ·z",
    "x̄ + ȳ + z",
  ], 1, "The NAND gives (x·y)‾ = x̄ + ȳ (De Morgan). ANDing that with z gives (x̄ + ȳ)·z.", "The answer circled on the photo is (a). That would need the second gate to be an OR and the first to give x̄·ȳ (a NOR), which the drawing doesn't show."),
];

/** Which topics this set uses, in the usual order (for the room's topic filter). */
export const ELECTRONICS_MIDSEM_TOPICS = (Object.keys(ELECTRONICS_TOPIC_LABELS) as ElectronicsPastTopic[])
  .filter((id) => electronicsMidsemQuestions.some((q) => q.topic === id))
  .map((id) => ({ id, label: ELECTRONICS_TOPIC_LABELS[id] }));

/** Written (theory) questions from the same papers, with worked model answers. */
export const electronicsWrittenQuestions: { id: string; title: string; question: string; answer: string[] }[] = [
  {
    id: "bands",
    title: "Conductors, semiconductors and insulators",
    question: "Use the energy band concept to distinguish between conductors, semiconductors and insulators.",
    answer: [
      "In a solid, the allowed energy levels form bands: the valence band (bonding electrons) and, above it, the conduction band (free electrons). Between them is the forbidden gap E_g.",
      "Conductors: the valence and conduction bands overlap (or the conduction band is partly full), so there is no gap. Many electrons are free to move even at 0 K, and conductivity is very high.",
      "Insulators: the gap is large (more than about 5 eV; diamond is about 6 eV). At ordinary temperatures almost no electron can cross it, so the conduction band stays empty and there is essentially no conduction.",
      "Semiconductors: the gap is small (silicon about 1.1 eV, germanium about 0.7 eV). At 0 K they insulate, but at room temperature thermal energy lifts some electrons into the conduction band, each leaving a hole in the valence band. Conductivity rises with temperature (a negative temperature coefficient of resistance) and can be raised enormously by doping.",
    ],
  },
  {
    id: "pn",
    title: "The p–n junction: open and closed circuit",
    question: "With the aid of well-labelled diagrams, describe the behaviour of a p–n junction under (i) open-circuit and (ii) closed-circuit (biased) conditions.",
    answer: [
      "Diagram to draw: a p region (holes) joined to an n region (electrons), with the depletion region at the junction showing − ions on the p side and + ions on the n side, the built-in field E pointing from n to p, and the barrier voltage V₀.",
      "(i) Open circuit: holes diffuse from p to n and electrons from n to p, and they recombine near the junction. This uncovers fixed acceptor (−) and donor (+) ions, forming the depletion (space-charge) region. The field of those ions drives a drift current the opposite way. Equilibrium comes when the diffusion current equals the drift current, so no net current flows. The barrier V₀ is about 0.6–0.8 V for silicon.",
      "(ii) Forward bias (p to +, n to −): the external voltage opposes V₀, so the barrier and the depletion region shrink. Diffusion increases enormously, and a large forward current flows once about 0.7 V (silicon) is applied; current grows exponentially with voltage.",
      "(ii) Reverse bias (p to −, n to +): the external voltage adds to V₀, so the barrier rises and the depletion region widens. Diffusion stops, and only the tiny drift current of thermally generated minority carriers (the saturation current I_S) flows, until breakdown (Zener or avalanche) at a large reverse voltage.",
    ],
  },
  {
    id: "two-diode",
    title: "Midsem: two ideal diodes",
    question:
      "Circuit: +15 V → 5 kΩ → a node. Diode D1 runs from the node to ground (its current I flows down through it). Diode D2 runs from the node to an output point V, which connects through 10 kΩ to −10 V. Assuming the diodes are ideal, find I and V, stating any assumptions made.",
    answer: [
      "Assume both diodes conduct. D1 then holds the node at 0 V, and D2 (ideal) makes V = 0 V too.",
      "Current into the node: (15 − 0) / 5 kΩ = 3 mA. Current through D2 and the 10 kΩ: (0 − (−10)) / 10 kΩ = 1 mA.",
      "So I = 3 − 1 = 2 mA through D1. Both diode currents are positive (forward), which confirms the assumption.",
      "Answer: I = 2 mA, V = 0 V.",
    ],
  },
  {
    id: "pwl-written",
    title: "Piecewise-linear model, worked",
    question: "For the circuit of a source V_DD in series with R and a diode, with V_DD = 5 V and R = 10 kΩ, calculate I_D and V_D using the piecewise-linear model with V_D0 = 0.65 V and r_D = 20 Ω.",
    answer: [
      "Replace the diode with a 0.65 V battery in series with 20 Ω.",
      "I_D = (V_DD − V_D0) / (R + r_D) = (5 − 0.65) / (10 000 + 20) = 4.35 / 10 020 = 0.434 mA.",
      "V_D = V_D0 + I_D·r_D = 0.65 + (0.434 × 10⁻³)(20) = 0.65 + 0.0087 = 0.659 V.",
    ],
  },
  {
    id: "base-bias",
    title: "Base-bias transistor",
    question: "An NPN transistor has R_B = 200 kΩ from V_CC to the base, R_C = 1 kΩ from V_CC to the collector, the emitter grounded, V_CC = 15 V and β = 100. Solve for I_C and V_CE.",
    answer: [
      "I_B = (V_CC − V_BE) / R_B = (15 − 0.7) / 200 kΩ = 71.5 µA.",
      "I_C = βI_B = 100 × 71.5 µA = 7.15 mA.",
      "V_CE = V_CC − I_C·R_C = 15 − 7.15 mA × 1 kΩ = 7.85 V. That is well above 0.2 V, so the transistor really is in the active region.",
    ],
  },
  {
    id: "boolean",
    title: "Boolean simplification",
    question: "Use Boolean algebra to simplify the logic function A + (Ā·B).",
    answer: [
      "Distribute OR over AND: A + Ā·B = (A + Ā)·(A + B).",
      "A + Ā = 1, so this is 1·(A + B) = A + B.",
      "Check: if A = 1 both sides are 1; if A = 0 both sides equal B.",
    ],
  },
];

/** Questions from those photos that are not used, and why. */
export const ELECTRONICS_MIDSEM_OMITTED: { what: string; reason: string }[] = [
  {
    what: "Logic test Q6 and Q7 (what function does the circuit implement)",
    reason: "The gate symbols in the photo are too blurred to tell NAND from NOR, so the answers can't be checked.",
  },
  {
    what: "The other multiple-choice questions in the photos",
    reason: "They repeat questions already in the end-of-semester past paper set, so they are there instead.",
  },
  {
    what: "Four pages of Linux and networking questions (DNS, squid, chmod, fdisk)",
    reason: "They are from a different course, not CSM 251.",
  },
];
