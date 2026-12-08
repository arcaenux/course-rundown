// CSM 251 Introductory Electronics: one past end-of-first-semester paper (80 MCQs, F. K. Ampong),
// transcribed from the scanned copy "CSM 251 BY DANIEL ADJEI.pdf". Figures are described in words.
//
// Every answer was worked out independently. The scan carries a handwritten key for Q1–24 only;
// where it disagrees with the worked answer, the question says so in `sourceIssue`.
// Two questions are left out (see ELECTRONICS_PAST_PAPER_OMITTED).

export type ElectronicsPastTopic =
  | "semiconductors"
  | "pn-junction"
  | "diodes"
  | "diode-circuits"
  | "bjt"
  | "power-supply"
  | "digital-logic";

export const ELECTRONICS_PAST_TOPICS: { id: ElectronicsPastTopic; label: string }[] = [
  { id: "semiconductors", label: "Semiconductors & doping" },
  { id: "pn-junction", label: "The p–n junction" },
  { id: "diodes", label: "Diodes & diode models" },
  { id: "diode-circuits", label: "Diode circuit analysis" },
  { id: "bjt", label: "Bipolar junction transistors" },
  { id: "power-supply", label: "Rectifiers, filters & regulators" },
];

/** Labels for every topic, including ones only the midsem set uses. */
export const ELECTRONICS_TOPIC_LABELS: Record<ElectronicsPastTopic, string> = {
  semiconductors: "Semiconductors & doping",
  "pn-junction": "The p–n junction",
  diodes: "Diodes & diode models",
  "diode-circuits": "Diode circuit analysis",
  bjt: "Bipolar junction transistors",
  "power-supply": "Rectifiers, filters & regulators",
  "digital-logic": "Logic gates & Boolean algebra",
};

export interface ElectronicsPastQuestion {
  id: string;
  topic: ElectronicsPastTopic;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  source: { pdf: string; page: number; originalNumber: string };
  sourceIssue?: string;
}

const PDF = "CSM 251 past paper";

function q(
  n: number,
  page: number,
  topic: ElectronicsPastTopic,
  question: string,
  options: string[],
  correctIndex: number,
  explanation: string,
  sourceIssue?: string
): ElectronicsPastQuestion {
  return { id: `elec-pq-${n}`, topic, question, options, correctIndex, explanation, source: { pdf: PDF, page, originalNumber: String(n) }, sourceIssue };
}

// Shared figure descriptions.
const FIG1 =
  "Figure 1: an energy-band diagram of a p-type semiconductor. An acceptor level E_A (with acceptor atoms N_A) sits just above the valence-band edge E_V; electrons jump from the valence band up to the acceptors, leaving holes behind in the valence band. The conduction-band edge E_C is far above.";
const FIG3 =
  "Figure 3: +20 V → 20 kΩ → node B → 20 kΩ → ground. From node B, a diode (anode at B) feeds a 20 kΩ resistor to −10 V; the current in that branch is I.";
const FIG4 =
  "Figure 4: +15 V → 5 kΩ (current I1) → a node. From the node, diode D2 (anode at the node) goes to ground (current I2), and diode D1 (anode at the node) goes through 10 kΩ to −10 V (current I3).";
const FIG5 =
  "Figure 5: +5 V → 5 kΩ (current I1) → diode D1 (pointing down) → node B. Node B connects to ground through 10 kΩ (current I2), and to −10 V through diode D2 (anode at B, current I3).";
const FIG6 = "Figure 6: a 20 V source in series with a 470 Ω resistor and a forward-biased silicon diode D1.";
const FIG_PNP_56 =
  "Circuit: a PNP transistor. Emitter → 5 kΩ → +10 V; base → 100 kΩ → ground; collector → 5 kΩ → −10 V. Measurements: V_B = +1.0 V, V_E = +1.7 V.";
const FIG_PNP_60 = "Circuit (β = 100): a PNP transistor with its base grounded, emitter → R_E = 2 kΩ → +10 V, collector → R_C = 1 kΩ → −10 V.";
const FIG_NPN_64 = "Circuit (β = 100): an NPN transistor, +5 V → R_B = 100 kΩ → base; collector → R_C = 2 kΩ → +10 V; emitter grounded.";
const FIG_NPN_71 = "Circuit: an NPN transistor with its base grounded, collector → R_C → +15 V, emitter → R_E → −15 V.";
const FIG_BRIDGE =
  "Figure: a power supply. A transformer's secondary (+ at the top terminal, − at the bottom) feeds the top and bottom corners of a diode bridge: D1 top-left, D2 top-right, D3 bottom-left, D4 bottom-right. The right corner is the + output; the left corner is the − output (ground). The output has a filter capacitor C1, then a series resistor R1 and a 12 V Zener diode D5 across the load R_L.";
const WAVES =
  "A: rises to the peak, then sags only slightly between peaks (a nearly flat line with small ripple).\nB: separate positive humps with gaps between them.\nC: back-to-back positive humps with no gaps.\nD: a perfectly flat line.";

export const electronicsPastPaper: ElectronicsPastQuestion[] = [
  // ── Page 2 ────────────────────────────────────────────────────────────────
  q(1, 2, "semiconductors", "Which of the following statements is false?", [
    "When atoms are packed closely together to form a crystal, the allowable energy levels broaden into bands of energy.",
    "Between adjacent energy bands are gaps or forbidden regions where there are no allowable energy levels.",
    "The presence of electrons in the conduction band is crucial to the conduction process.",
    "At 0 K, the electrons in the valence band are free to move under an applied electric field.",
  ], 3, "At 0 K the valence band is completely full and the conduction band empty, so no electron can gain energy from the field and move: the material is an insulator. The other three statements are true."),
  q(2, 2, "semiconductors", "Suppose that we add some arsenic atoms to germanium. Which of the following statements is false?", [
    "The crystal structure will remain unchanged",
    "The electronic structure will change",
    "One electron that can affect conductivity has been added per replacement atom",
    "The crystal structure will change",
  ], 3, "Arsenic (group V) takes a germanium site in the same lattice, so the crystal structure doesn't change. It does change the electronic structure: each arsenic atom adds one loosely bound electron that can be freed to conduct."),
  q(3, 2, "semiconductors", "\"Electrons from the valence band are easily promoted to the acceptor level, leaving behind holes that are very effective in carrying charge.\" Which type of semiconductor is this statement referring to?", [
    "P-type semiconductor",
    "N-type semiconductor",
    "P-N junction",
    "None of the above",
  ], 0, "Acceptor levels come from trivalent (group III) impurities, which make holes the majority carriers: a p-type semiconductor."),
  q(4, 2, "pn-junction", "During the formation of a P-N junction, the n side of the junction contains a net positive charge. Similarly, there is a region in the p material close to the junction that is depleted of holes and contains a net negative charge. These charges are due to:", [
    "The diffusion current",
    "The drift current",
    "Bound charges associated with donor and acceptor atoms",
    "Doping in the semiconductor",
  ], 2, "Once the mobile carriers diffuse away and recombine, the ionised donor (+) and acceptor (−) atoms are left behind. They are fixed in the lattice (bound charges) and form the depletion region."),
  q(5, 2, "semiconductors", "Which of the following statements about an intrinsic semiconductor is false?", [
    "In a pure or intrinsic semiconductor, there are equal numbers of electrons and holes, and these are thermally generated.",
    "When an electric field is applied they move in opposite directions, with the holes drifting opposite to the direction of the field.",
    "The mobility of an electron, its average velocity per unit electric field intensity, is usually much greater than that of a hole.",
    "At sufficiently low temperatures (0 K) all covalent bonds are intact and no free electrons are available to conduct electric current.",
  ], 1, "Holes behave as positive charges, so they drift in the direction of the field; electrons drift against it. Electrons and holes do move in opposite directions, but the hole direction is stated the wrong way round."),
  q(6, 2, "semiconductors", "Which of the following statements is false for a P-type semiconductor?", [
    "It is positively charged",
    "It is electrically neutral",
    "Majority charge carriers are holes and minority carriers are electrons",
    "It is formed by a trivalent impurity",
  ], 0, "Every acceptor atom that creates a hole is itself neutral before ionisation and becomes a fixed negative ion afterwards, so the material as a whole stays electrically neutral. \"Positively charged\" is the false statement."),

  // ── Page 3 ────────────────────────────────────────────────────────────────
  q(7, 3, "semiconductors", `${FIG1}\n\nWhich of the following statements is false?`, [
    "At 0 K an electron participating in a covalent bond is in a lower energy state in the valence band.",
    "The acceptor atoms have unfilled covalent bonds with energy state E_A.",
    "Movement of electrons to acceptor sites completes covalent bond pairs and creates holes.",
    "Movement of electrons to acceptor sites breaks covalent bond pairs and creates holes.",
  ], 3, "An acceptor atom has one unfilled bond. When a valence electron moves into it, that bond is completed (not broken), and the place the electron left becomes a hole. So (c) is true and (d) is false."),
  q(8, 3, "semiconductors", `${FIG1}\n\nThe energy gap represented by E_A − E_V in Figure 1 has a value of about:`, [
    "0.01 eV",
    "0.001 eV",
    "0.025 eV",
    "0.0025 eV",
  ], 0, "The course notes place impurity levels about 0.01 eV from the band edge. That is well below the room-temperature thermal energy kT ≈ 0.025 eV, which is why almost every acceptor is ionised at room temperature. (Measured values for boron in silicon are closer to 0.045 eV; of these options, 0.01 eV matches the notes.)", "The handwritten key marks (c) 0.025 eV. That value is kT, the thermal energy at room temperature, not the acceptor gap. The notes compare the two: kT ≈ 0.025 eV is \"substantially greater than 0.01 eV\"."),
  q(9, 3, "semiconductors", "A semiconductor material has a ______ temperature coefficient of resistance, which means that as temperature increases its resistance ______.", [
    "Positive, increase",
    "Positive, decrease",
    "Negative, increase",
    "Negative, decrease",
  ], 3, "Heating breaks more covalent bonds, creating more electron–hole pairs. More carriers means lower resistance, so the coefficient is negative."),
  q(10, 3, "semiconductors", "Intrinsic semiconductors are doped to increase their ______.", [
    "Resistance",
    "Conductance",
    "Inductance",
    "Reactance",
  ], 1, "Doping adds many majority carriers, raising the conductivity (conductance) by orders of magnitude."),
  q(11, 3, "semiconductors", "The basic function of a semiconductor device in an electrical or electronic circuit is to:", [
    "Control current",
    "Control voltage",
    "Increase the price of the equipment",
    "Both (a) and (b) are true",
  ], 3, "Semiconductor devices control the flow of current, and by doing so the voltages in a circuit (a diode blocks or passes current; a transistor sets a collector current and so the collector voltage). The paper's key takes (d), both.", "Some textbooks give \"control current\" alone as the answer to this wording. The answer here follows the handwritten key, (d)."),

  // ── Page 4 ────────────────────────────────────────────────────────────────
  q(12, 4, "pn-junction", "Under open-circuit conditions, the movement of charge carriers in a semiconductor as a result of differences in concentration gives rise to a current called:", [
    "Diffusion current",
    "Drift current",
    "Drift velocity",
    "Saturation current",
  ], 0, "Carriers spreading from high to low concentration make a diffusion current. Drift current is caused by an electric field."),
  q(13, 4, "pn-junction", "Which of the following statements is false for a P-N junction under open-circuit conditions?", [
    "The direction of the drift current is from the N to the P side.",
    "The drift current is a strong function of temperature.",
    "The drift current is independent of the value of the depletion-layer voltage.",
    "None of the above",
  ], 3, "All three statements are true. The built-in field points from n to p, so the drift current flows from n to p. It is carried by thermally generated minority carriers, so it rises strongly with temperature. And every minority carrier that reaches the edge of the depletion region is swept across whatever the barrier voltage is, so its size doesn't depend on that voltage. As no statement is false, the answer is (d).", "The handwritten key marks (c). But \"the drift current is independent of the depletion-layer voltage\" is the standard result (Sedra & Smith state it in exactly these terms), so (c) is true, not false."),
  q(14, 4, "pn-junction", "Which of the following is false for a reverse-biased P-N junction?", [
    "The electric field within the junction increases",
    "The barrier potential increases",
    "The only contribution to current flow is from thermally generated minority carriers",
    "The width of the space-charge region decreases",
  ], 3, "Reverse bias adds to the barrier, so the depletion (space-charge) region widens; it does not shrink."),
  q(15, 4, "pn-junction", "Zener breakdown occurs when:", [
    "The electric field in the depletion layer increases to the point where it can break covalent bonds and generate electron–hole pairs",
    "The minority carriers that cross the depletion region under the influence of the electric field gain enough kinetic energy to break bonds and generate electron–hole pairs",
    "The voltage drop across a fully conducting diode exceeds 0.7 V",
    "None of the above",
  ], 0, "Zener breakdown is field emission: in a heavily doped, narrow junction the field alone is strong enough to pull electrons out of their bonds. It dominates below about 5 V."),
  q(16, 4, "pn-junction", "Avalanche breakdown occurs when:", [
    "The electric field in the depletion layer increases to the point where it can break covalent bonds and generate electron–hole pairs",
    "The minority carriers that cross the depletion region under the influence of the electric field gain enough kinetic energy to break bonds and generate electron–hole pairs",
    "The voltage drop across a fully conducting diode exceeds 0.7 V",
    "None of the above",
  ], 1, "Avalanche breakdown is impact ionisation: accelerated carriers knock new electron–hole pairs loose, and those do the same, multiplying the current. It dominates above about 7 V."),
  q(17, 4, "diodes", "The unidirectional-current-flow property makes the diode useful in the design of:", [
    "P-n junction diodes",
    "Diode valves",
    "Rectifier circuits",
    "Semiconductor diodes",
  ], 2, "Passing current one way only is exactly what converts AC to DC: rectification."),

  // ── Page 5 ────────────────────────────────────────────────────────────────
  q(18, 5, "diodes", "Which of the following statements is not a characteristic of an ideal diode?", [
    "If a positive current is applied to the diode, a zero voltage drop appears across the diode.",
    "If a negative voltage is applied to the diode, no current flows and the diode behaves as an open circuit.",
    "The breakdown region is entered when the magnitude of the reverse current exceeds a threshold value specific to the particular diode, called the breakdown voltage.",
    "None of the above",
  ], 2, "The ideal diode is a perfect switch: a short circuit forward, an open circuit reverse. It has no breakdown region; breakdown belongs to real diodes."),
  q(19, 5, "diodes", "In the forward direction, the ideal diode conducts any current forced by the external circuit while displaying a:", [
    "Zero voltage drop",
    "Negative voltage drop",
    "Positive voltage drop",
    "0.7 V voltage drop",
  ], 0, "Forward-biased, the ideal diode is a short circuit: zero volts across it. The 0.7 V drop belongs to the constant-voltage-drop model of a real silicon diode."),
  q(20, 5, "diodes", "If the p-type end of a silicon diode is at 3 V and the n-type end is at 0 V:", [
    "The diode is not biased properly",
    "The diode is forward biased and current flows",
    "The diode is reverse biased and no current flows",
    "The diode is forward biased but current does not flow",
  ], 1, "The anode (p side) is 3 V above the cathode (n side), well past the 0.7 V needed, so the diode is forward biased and conducts."),
  q(22, 5, "diodes", "When the positive lead of an analog ohmmeter is connected to the cathode of a diode and the negative lead to the anode, the meter reads:", [
    "A very low resistance",
    "An extremely high resistance or open",
    "A high resistance initially, decreasing to about 100 Ω",
    "A gradually increasing resistance",
  ], 1, "Positive on the cathode and negative on the anode reverse-biases the diode, so almost no current flows and the meter shows a very high resistance (open)."),

  // ── Page 6 ────────────────────────────────────────────────────────────────
  q(23, 6, "diode-circuits", `${FIG3}\n\nUsing Thevenin's equivalent circuit model, determine the voltage at node B.`, [
    "0 V",
    "10 V",
    "20 V",
    "−20 V",
  ], 1, "With the diode branch removed, the two 20 kΩ resistors divide 20 V in half: V_TH = 10 V at B, with R_TH = 20 kΩ ∥ 20 kΩ = 10 kΩ. That Thevenin voltage is what the question asks for. (Once the diode conducts, current flows through R_TH and the actual voltage at B drops to about 3.3 V.)", "The question means the Thevenin (open-circuit) voltage at B. With the diode connected and conducting, the real node voltage is lower."),
  q(25, 6, "diode-circuits", `${FIG4}\n\nIf diodes D1 and D2 are ideal, find the current I3.`, [
    "1 mA",
    "1.5 mA",
    "2.5 mA",
    "2.5 A",
  ], 0, "Assume both diodes are on. D2 then holds the node at 0 V, so I3 = (0 − (−10)) / 10 kΩ = 1 mA. Check: I1 = 15 / 5 kΩ = 3 mA, so I2 = 3 − 1 = 2 mA > 0, which confirms D2 is on."),
  q(26, 7, "diode-circuits", `${FIG4}\n\nIf diode D2 is reverse biased, what would be the value of the current I3?`, [
    "0.5 mA",
    "1.0 mA",
    "1.5 mA",
    "1.67 mA",
  ], 3, "With D2 off, the only path is +15 V → 5 kΩ → D1 → 10 kΩ → −10 V: I3 = 25 V / 15 kΩ = 1.67 mA."),

  // ── Page 7 ────────────────────────────────────────────────────────────────
  q(27, 7, "diode-circuits", `${FIG5}\n\nAssume the diodes are ideal. What is the voltage at node B?`, [
    "0 V",
    "−10 V",
    "5 V",
    "0 kV",
  ], 1, "Both diodes conduct, and an ideal D2 ties B directly to −10 V. Check: I1 = (5 − (−10)) / 5 kΩ = 3 mA and I2 = 10 / 10 kΩ = 1 mA, so I3 = 4 mA flows forward through D2, which confirms it is on."),
  q(28, 7, "diode-circuits", `${FIG5}\n\nAssume the diodes are ideal. What is the value of the current I3?`, [
    "1 mA",
    "2 mA",
    "3 mA",
    "4 mA",
  ], 3, "With V_B = −10 V: I1 = 15 V / 5 kΩ = 3 mA through D1, and I2 = 10 V / 10 kΩ = 1 mA from ground into B. Both leave through D2: I3 = 3 + 1 = 4 mA."),
  q(29, 7, "diode-circuits", `${FIG5}\n\nIf diode D1 is now reverse biased, what will be the value of the current I3?`, [
    "1 mA",
    "2 mA",
    "3 mA",
    "0.33 mA",
  ], 0, "With D1 off, the only path is ground → 10 kΩ → B → D2 → −10 V: I3 = 10 V / 10 kΩ = 1 mA."),
  q(30, 8, "diode-circuits", `${FIG5}\n\nIf diode D2 is now reverse biased, what will be the value of the current I1?`, [
    "1 mA",
    "2 mA",
    "3 mA",
    "0.33 mA",
  ], 3, "With D2 off, current flows +5 V → 5 kΩ → D1 → B → 10 kΩ → ground: I1 = 5 V / 15 kΩ = 0.33 mA."),

  // ── Page 8 ────────────────────────────────────────────────────────────────
  q(31, 8, "diodes", `${FIG6}\n\nEstimate the current using the piecewise-linear model with V_D0 = 0.65 V and r_D = 20 Ω.`, [
    "39.4 mA",
    "0.394 mA",
    "0.041 mA",
    "0.41 mA",
  ], 0, "I = (20 − 0.65) / (470 + 20) = 19.35 / 490 = 39.5 mA ≈ 39.4 mA."),
  q(32, 8, "diodes", `${FIG6}\n\nEstimate the diode voltage using the piecewise-linear model with V_D0 = 0.65 V and r_D = 20 Ω.`, [
    "0.7 V",
    "0.65 V",
    "0.75 V",
    "1.44 V",
  ], 3, "V_D = V_D0 + I·r_D = 0.65 + 0.0394 × 20 = 0.65 + 0.79 = 1.44 V. (r_D is very large for a real diode, which is why the drop is so big here.)"),
  q(33, 8, "diodes", `${FIG6}\n\nEstimate the current using the constant-voltage-drop model.`, [
    "39.4 mA",
    "0.394 mA",
    "0.041 mA",
    "0.041 A",
  ], 3, "I = (20 − 0.7) / 470 = 41.1 mA = 0.041 A. Watch the units: (c) says 0.041 mA, which is a thousand times too small."),

  // ── Page 9 ────────────────────────────────────────────────────────────────
  q(34, 9, "diodes", "In the forward-bias region, the i–v characteristic of the real diode is i = I_S(e^(v/nV_T) − 1). The constant V_T is called the:", [
    "Terminal voltage",
    "Threshold voltage",
    "Thermal voltage",
    "Constant voltage",
  ], 2, "V_T = kT/q is the thermal voltage, about 25–26 mV at room temperature."),
  q(35, 9, "diodes", "The constant V_T is given by which expression? (k is Boltzmann's constant, T the absolute temperature of the p–n junction and q the magnitude of the electron charge.)", [
    "V_T = kT / q",
    "V_T = kq / T",
    "V_T = Tq / k",
    "V_T = kqT",
  ], 0, "V_T = kT/q. At 300 K: (1.38 × 10⁻²³ × 300) / (1.6 × 10⁻¹⁹) ≈ 25.9 mV."),
  q(36, 9, "diodes", "Consider two diode voltages V1 and V2 with currents I1 and I2 at room temperature. Find the voltage change corresponding to a decade (×10) change in current, for n = 1.", [
    "60 mV",
    "63 mV",
    "50 mV",
    "54.36 mV",
  ], 0, "V2 − V1 = nV_T ln(I2/I1) = 2.3 nV_T log₁₀(I2/I1). For a decade with n = 1: 2.3 × 25.9 mV ≈ 60 mV."),
  q(37, 9, "bjt", "A BJT is a:", [
    "Current-controlled device",
    "Voltage-controlled device",
    "Power-controlled device",
    "None of the above",
  ], 0, "In the usual circuit model, the base current controls the collector current (I_C = βI_B), so the BJT is called current-controlled, in contrast with the voltage-controlled FET."),
  q(38, 9, "bjt", "The arrowhead on the transistor symbol points in the direction of:", [
    "Electron flow in the emitter region",
    "Minority carrier flow in the emitter region",
    "Majority carrier flow in the emitter region",
    "Conventional current flow in the emitter region",
  ], 3, "The emitter arrow shows conventional current: out of the emitter for an NPN, into the emitter for a PNP."),
  q(39, 9, "bjt", "A BJT is in the saturation region if:", [
    "The base–emitter junction is reverse biased and the base–collector junction is forward biased",
    "Both junctions are reverse biased",
    "Both junctions are forward biased",
    "The base–emitter junction is forward biased and the base–collector junction is reverse biased",
  ], 2, "Saturation means both junctions are forward biased. BE forward with BC reverse (d) is the active region, and both reverse (b) is cutoff."),

  // ── Page 10 ───────────────────────────────────────────────────────────────
  q(40, 10, "bjt", "In a bipolar junction transistor, the base region is made very thin so that:", [
    "Recombination in the base region is minimal",
    "The electric field gradient in the base is high",
    "The base can be easily fabricated",
    "The base can be easily biased",
  ], 0, "A thin, lightly doped base means almost every carrier injected from the emitter crosses to the collector before it can recombine. That keeps α close to 1 and β large."),
  q(41, 10, "bjt", "β (or β_DC) is the symbol for the:", [
    "Common-emitter current gain",
    "Common-collector current gain",
    "Common-base current gain",
    "None of the above",
  ], 0, "β = I_C / I_B is the common-emitter current gain; α = I_C / I_E is the common-base gain."),
  q(42, 10, "bjt", "The value of α is always:", [
    "> 1",
    "< 1",
    "< 0",
    "= 1",
  ], 1, "α = I_C / I_E, and I_E = I_C + I_B, so I_C is always a little less than I_E: α is just under 1 (typically 0.98–0.995)."),
  q(43, 10, "bjt", "A transistor has I. Collector, II. Emitter and III. Base. In a PNP transistor, electrons flow into the transistor at:", [
    "I only",
    "II only",
    "II and III only",
    "I and III only",
  ], 3, "In a PNP transistor, conventional current enters at the emitter and leaves at the collector and base. Electron flow is the opposite way: electrons enter at the collector and the base (I and III) and leave at the emitter."),
  q(44, 10, "bjt", "A transistor has β = 250 and a base current I_B = 20 µA. The collector current I_C equals:", [
    "500 µA",
    "5 mA",
    "50 mA",
    "5 A",
  ], 1, "I_C = βI_B = 250 × 20 µA = 5000 µA = 5 mA."),
  q(45, 10, "bjt", "With the positive probe on an NPN base, an ohmmeter reading between the base and each of the other terminals should be:", [
    "Open",
    "Infinite",
    "Low resistance",
    "High resistance",
  ], 2, "Positive on the p-type base forward-biases both the base–emitter and base–collector junctions, so each reads a low resistance."),
  q(46, 10, "bjt", "A transistor may be used as a switching device or as a:", [
    "Fixed resistor",
    "Tuning device",
    "Rectifier",
    "Variable resistor",
  ], 3, "Between cutoff and saturation, the base current sets how much collector current flows, so the collector–emitter path acts like a resistance the base controls: a variable resistor (the idea behind amplification)."),

  // ── Page 11 ───────────────────────────────────────────────────────────────
  q(47, 11, "bjt", "Transistors of a certain type are specified to have β in the range 50 to 150. Find the range of their α values.", [
    "0.97 to 0.993",
    "0.98 to 0.993",
    "0.0196 to 6.6 × 10⁻³",
    "None of the above",
  ], 1, "α = β / (β + 1): 50/51 = 0.980 and 150/151 = 0.993."),
  q(48, 11, "bjt", "Calculate β for two transistors for which α = 0.99 and 0.98.", [
    "99; 49",
    "0.99; 0.98",
    "−99; −49",
    "None of the above",
  ], 0, "β = α / (1 − α): 0.99/0.01 = 99 and 0.98/0.02 = 49."),
  q(49, 11, "bjt", "For a collector current of 10 mA, find the base current of the two transistors in question 48 (β = 99 and β = 49).", [
    "99 mA; 49 mA",
    "0.1 mA; 0.2 mA",
    "0.1 mA; 0.02 mA",
    "10 mA; 2 mA",
  ], 1, "I_B = I_C / β: 10/99 = 0.10 mA and 10/49 = 0.20 mA."),
  q(50, 11, "bjt", "In a transistor, the collector current is controlled by:", [
    "Collector voltage",
    "Base current",
    "Collector resistance",
    "All of the above",
  ], 1, "In the active region, I_C = βI_B: the base current sets the collector current, almost regardless of the collector voltage."),
  q(51, 11, "bjt", "When checking a transistor with an ohmmeter, what does a reading of a large resistance (or a small resistance) in both the forward- and reverse-biased directions indicate?", [
    "A faulty device",
    "A good device",
    "A bad ohmmeter",
    "None of the above",
  ], 0, "A healthy junction reads low one way and high the other. The same reading in both directions means the junction is open (both large) or shorted (both small): the device is faulty.", "The printed wording (\"a large or small resistance in forward- and reverse-biased conditions\") is ambiguous. Here it is read as the same reading in both directions, which is how Boylestad, where the question comes from, asks it."),
  q(52, 11, "bjt", "For normal (active) operation of a PNP BJT, the base must be ______ with respect to the emitter and ______ with respect to the collector.", [
    "Positive, negative",
    "Positive, positive",
    "Negative, positive",
    "Negative, negative",
  ], 2, "Active region: the BE junction is forward biased (for a PNP, the p emitter is above the n base, so the base is negative relative to the emitter) and the BC junction is reverse biased (the n base is above the p collector, so the base is positive relative to the collector)."),
  q(53, 11, "bjt", "For a silicon transistor, when the base–emitter junction is forward biased, it has a nominal voltage drop of:", [
    "0.7 V",
    "0.3 V",
    "0.2 V",
    "0 V",
  ], 0, "A forward-biased silicon junction drops about 0.7 V (0.3 V is the figure for germanium)."),

  // ── Page 12 ───────────────────────────────────────────────────────────────
  q(54, 12, "bjt", "When a transistor is used as a switch, it is stable in which two distinct regions?", [
    "Saturation and active",
    "Saturation and cutoff",
    "Active and cutoff",
    "None of the above",
  ], 1, "A switch is either fully on (saturation, V_CE ≈ 0.2 V) or fully off (cutoff, I_C ≈ 0)."),
  q(55, 12, "bjt", "A certain transistor has I_C = 15 mA and I_B = 167 µA. β is:", [
    "15",
    "167",
    "0.011",
    "90",
  ], 3, "β = I_C / I_B = 15 mA / 0.167 mA ≈ 90."),
  q(56, 12, "bjt", `${FIG_PNP_56}\n\nWhat is β for this transistor?`, [
    "100",
    "101",
    "99",
    "165",
  ], 3, "I_B = 1.0 V / 100 kΩ = 10 µA (flowing out of the base to ground). I_E = (10 − 1.7) / 5 kΩ = 1.66 mA. So I_C = I_E − I_B = 1.65 mA, and β = 1.65 / 0.010 = 165."),
  q(57, 12, "bjt", `${FIG_PNP_56}\n\nWhat collector voltage V_C do you expect?`, [
    "−1.72 V",
    "−1.73 V",
    "−1.74 V",
    "−1.75 V",
  ], 3, "I_C = 1.65 mA flows through the 5 kΩ to −10 V: V_C = −10 + 1.65 mA × 5 kΩ = −10 + 8.25 = −1.75 V."),

  // ── Page 13 ───────────────────────────────────────────────────────────────
  q(58, 13, "bjt", "Circuit: a PNP transistor with its emitter at +5 V. The base is at +4.3 V and connects to ground through 430 kΩ; the collector is at +1.2 V and connects to ground through 2 kΩ. Find β.", [
    "98",
    "60",
    "100",
    "101",
  ], 1, "I_B = 4.3 V / 430 kΩ = 10 µA. I_C = 1.2 V / 2 kΩ = 0.6 mA. β = 0.6 / 0.010 = 60."),
  q(59, 13, "bjt", "Circuit: a PNP transistor with its emitter at +5 V. The base is at +4.3 V and connects through 200 kΩ to the collector; the collector is at +2.3 V and connects to ground through 20 kΩ. Find β.", [
    "98",
    "99",
    "50",
    "11.5",
  ], 3, "The 20 kΩ carries 2.3 V / 20 kΩ = 0.115 mA. The base current I_B = (4.3 − 2.3) / 200 kΩ = 10 µA flows through the 200 kΩ into the collector node, so strictly I_C = 0.115 − 0.010 = 0.105 mA and β ≈ 10.5. Of the options, (d) is the only one close.", "The exact working gives β ≈ 10.5. Option (d), 11.5, comes from treating the whole 0.115 mA in the 20 kΩ as collector current; it is the intended answer, but it ignores the base current added at that node."),

  // ── Page 14 ───────────────────────────────────────────────────────────────
  q(60, 14, "bjt", `${FIG_PNP_60}\n\nWhat is the current flowing through the emitter?`, [
    "4.65 mA",
    "4.67 mA",
    "4.66 mA",
    "4.66 MA",
  ], 0, "With the base at 0 V, V_E = +0.7 V. I_E = (10 − 0.7) / 2 kΩ = 4.65 mA."),
  q(61, 14, "bjt", `${FIG_PNP_60}\n\nWhat is the value of the base current?`, [
    "0.05 mA",
    "0.0 mA",
    "0.03 mA",
    "0.02 mA",
  ], 0, "I_B = I_E / (β + 1) = 4.65 / 101 = 0.046 mA ≈ 0.05 mA."),
  q(62, 14, "bjt", `${FIG_PNP_60}\n\nWhat is the value of the collector current?`, [
    "4.6 mA",
    "4.71 mA",
    "4.70 mA",
    "4.4 mA",
  ], 0, "I_C = αI_E = (100/101) × 4.65 = 4.60 mA."),
  q(63, 14, "bjt", `${FIG_PNP_60}\n\nWhat voltage would you expect at the emitter?`, [
    "0.4 V",
    "1.7 V",
    "−0.7 V",
    "0.7 V",
  ], 3, "The emitter of a conducting PNP sits 0.7 V above its base. The base is grounded, so V_E = +0.7 V."),

  // ── Page 15 ───────────────────────────────────────────────────────────────
  q(64, 15, "bjt", `${FIG_NPN_64}\n\nWhat is the value of the base current?`, [
    "0.043 mA",
    "0.034 mA",
    "0.044 mA",
    "0.033 mA",
  ], 0, "I_B = (5 − 0.7) / 100 kΩ = 0.043 mA."),
  q(65, 15, "bjt", `${FIG_NPN_64}\n\nWhat is the current flowing through the collector?`, [
    "4.3 mA",
    "4.2 mA",
    "4.32 mA",
    "4.23 mA",
  ], 0, "I_C = βI_B = 100 × 0.043 = 4.3 mA. Check: V_C = 10 − 4.3 × 2 = 1.4 V, still above V_CE(sat), so the transistor is active."),
  q(66, 15, "bjt", `${FIG_NPN_64}\n\nWhat is the value of the emitter current?`, [
    "4.443 mA",
    "4.343 mA",
    "4.434 mA",
    "4.344 mA",
  ], 1, "I_E = I_C + I_B = 4.3 + 0.043 = 4.343 mA."),
  q(67, 15, "bjt", `${FIG_NPN_64}\n\nWhat voltage would you expect at the emitter?`, [
    "0.7 V",
    "1.7 V",
    "0.17 V",
    "0.0 V",
  ], 3, "The emitter is connected straight to ground, so V_E = 0 V."),

  // ── Page 16 ───────────────────────────────────────────────────────────────
  q(68, 16, "bjt", "Circuit: an NPN transistor with its base grounded, collector → R_C = 4.7 kΩ → +10 V, emitter → R_E = 3.3 kΩ → ground. What is the transistor's mode of operation?", [
    "Active",
    "Saturation",
    "Cut off",
    "Would need more information",
  ], 2, "With the base at 0 V and the emitter returned to 0 V, V_BE = 0, well below 0.7 V. No base current flows, so the transistor is cut off."),
  q(69, 16, "bjt", "Circuit: V_BB = 5 V → R_B = 5 kΩ → base of an NPN (β_DC = 25); collector → R_C = 470 Ω → V_CC = 20 V; emitter grounded. The value of V_BE is:", [
    "0.6 V",
    "0.7 V",
    "1.2 V",
    "0.079 V",
  ], 1, "A forward-biased silicon base–emitter junction is taken as 0.7 V."),
  q(70, 17, "bjt", "Circuit: V_IN → R_B = 1.2 MΩ → base of an NPN (β_DC = 200); collector → 4.7 kΩ → 10 V; emitter grounded. If V_CE = 0.2 V, I_C is:", [
    "0.05 mA",
    "2.085 mA",
    "1.065 mA",
    "7.4 mA",
  ], 1, "V_CE = 0.2 V means the transistor is saturated, so I_C is set by the collector resistor: I_C = (10 − 0.2) / 4.7 kΩ = 2.085 mA."),
  q(71, 17, "bjt", `${FIG_NPN_71}\n\nThe transistor has β = 100. What resistance R_E is required for a current of 4.3 mA to flow through the emitter?`, [
    "3.33 Ω",
    "3.33 kΩ",
    "3.65 Ω",
    "3.65 kΩ",
  ], 1, "With the base grounded, V_E = −0.7 V. R_E = (−0.7 − (−15)) / 4.3 mA = 14.3 / 4.3 = 3.33 kΩ."),
  q(72, 18, "bjt", `${FIG_NPN_71}\n\nFor an emitter current of 4.3 mA (β = 100), what is the value of the base current?`, [
    "0.043 mA",
    "0.044 mA",
    "0.434 mA",
    "0.44 mA",
  ], 0, "I_B = I_E / (β + 1) = 4.3 / 101 = 0.0426 mA ≈ 0.043 mA."),
  q(73, 18, "bjt", `${FIG_NPN_71}\n\nThe transistor has I_C = 1 mA at V_BE = 0.7 V. Design the circuit so that a current of 5 mA flows through the collector and +5 V appears at the collector. R_C = ?`, [
    "1 kΩ",
    "5 kΩ",
    "2 kΩ",
    "3 kΩ",
  ], 2, "R_C = (15 − 5) V / 5 mA = 2 kΩ."),
  q(74, 18, "bjt", "Circuit: V_CC = 15 V → R_B → base of an NPN (β = 100); V_CC → R_C → collector; emitter grounded. Design the circuit for a base current of 0.0715 mA.", [
    "R_B = 200 kΩ",
    "R_B = 100 kΩ",
    "R_B = 100 Ω",
    "R_B = 20 kΩ",
  ], 0, "R_B = (V_CC − V_BE) / I_B = (15 − 0.7) / 0.0715 mA = 14.3 / 0.0715 = 200 kΩ."),

  // ── Pages 19–20 ───────────────────────────────────────────────────────────
  q(75, 19, "power-supply", `${FIG_BRIDGE}\n\nIf the bridge rectifier is biased with the polarity shown, which diodes are turned on?`, [
    "D1 and D2",
    "D3 and D2",
    "D1 and D3",
    "D4 and D1",
  ], 1, "Current leaves the + (top) corner through D2 to the + output, flows through the load, returns to the − output (left corner) and goes back to the − (bottom) corner through D3. Two diodes conduct on each half-cycle: here D2 and D3."),
  q(76, 19, "power-supply", "The rectifier in the figure is called a full-wave rectifier because:", [
    "It uses a quarter of each half of the input sinusoid",
    "It uses half of the input sinusoid",
    "It uses both halves of the input sinusoid",
    "It uses alternate halves of the input sinusoid",
  ], 2, "The bridge steers both the positive and negative half-cycles to the load in the same direction, so the output has twice the input frequency."),
  q(77, 19, "power-supply", "The function of the capacitor in the power-supply circuit is:", [
    "To store charges",
    "To act as a filter",
    "To replace the EMF",
    "To regulate the voltage",
  ], 1, "C1 charges to the peak and discharges slowly between peaks, smoothing the pulsating DC: it filters out most of the ripple. (It does store charge, but that's how it works, not what it's for.)"),
  q(78, 19, "power-supply", "The function of the Zener diode in the power-supply circuit is to ensure that:", [
    "A constant current is delivered at the output whatever the fluctuations in the mains supply",
    "A constant voltage is delivered at the output whatever the current fluctuations in the circuit",
    "The ripples in the input sinusoid are reduced",
    "The fuse does not blow",
  ], 1, "Working in breakdown, the 12 V Zener holds the load voltage at 12 V while the input and load current vary: it is a voltage regulator."),
  q(79, 20, "power-supply", `Which waveform is produced at the output of the bridge rectifier (before the capacitor)?\n\n${WAVES}`, [
    "A",
    "B",
    "C",
    "D",
  ], 2, "A full-wave bridge flips every negative half-cycle, so the output is back-to-back positive humps with no gaps (C). Separate humps with gaps (B) would be a half-wave rectifier."),
  q(80, 20, "power-supply", `Which waveform is produced at the output of the capacitor (filter)?\n\n${WAVES}`, [
    "A",
    "B",
    "C",
    "D",
  ], 0, "The capacitor charges to each peak and sags only slightly before the next one, leaving a nearly flat DC with a small ripple (A). A perfectly flat line (D) would need infinite capacitance or a regulator."),
];

/** Questions from the paper that are not in the set, and why. */
export const ELECTRONICS_PAST_PAPER_OMITTED: { number: number; reason: string }[] = [
  {
    number: 21,
    reason: "It asks which diodes in Figure 2 are forward biased, but the battery polarity in the scanned figure can't be read reliably, so the answer can't be checked.",
  },
  {
    number: 24,
    reason:
      "None of its options is correct. With an ideal diode in Figure 3, I = (10 − (−10)) V / (10 kΩ + 20 kΩ) ≈ 0.67 mA. The marked answer, 1.0 mA, ignores the 10 kΩ Thevenin resistance.",
  },
];
