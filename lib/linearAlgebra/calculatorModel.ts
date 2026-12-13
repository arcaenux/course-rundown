// A small, pure model of the Casio fx-991EX ClassWiz keypad and display.
//
// The calculator lab is a *scripted* walkthrough: every state below is data, so
// the UI only has to render whatever the current step says. Keeping the keypad
// and screen shapes here means the trick scripts can be unit-tested without a
// browser.

export type CalcKeyId =
  | "shift"
  | "alpha"
  | "up"
  | "down"
  | "left"
  | "right"
  | "menu"
  | "on"
  | "optn"
  | "calc"
  | "xinv"
  | "log"
  | "sqrt"
  | "square"
  | "power"
  | "neg"
  | "sd"
  | "sin"
  | "cos"
  | "tan"
  | "rcl"
  | "eng"
  | "lparen"
  | "rparen"
  | "frac"
  | "7"
  | "8"
  | "9"
  | "del"
  | "ac"
  | "4"
  | "5"
  | "6"
  | "mul"
  | "div"
  | "1"
  | "2"
  | "3"
  | "add"
  | "sub"
  | "0"
  | "dot"
  | "e10"
  | "ans"
  | "equals";

export type KeyKind =
  | "number"
  | "operator"
  | "function"
  | "action"
  | "shift"
  | "alpha"
  | "equals"
  | "arrow";

export type KeyDef = {
  id: CalcKeyId;
  primary: string;
  shift?: string;
  alpha?: string;
  kind: KeyKind;
  /** Printed above the key in the same order as the real ClassWiz. */
  aria?: string;
};

/** Five columns, top to bottom, matching the fx-991EX's key rows. */
export const KEY_ROWS: CalcKeyId[][] = [
  ["shift", "alpha", "up", "menu", "on"],
  ["left", "right", "down", "optn", "calc"],
  ["xinv", "log", "sqrt", "square", "power"],
  ["neg", "sd", "sin", "cos", "tan"],
  ["rcl", "eng", "lparen", "rparen", "frac"],
  ["7", "8", "9", "del", "ac"],
  ["4", "5", "6", "mul", "div"],
  ["1", "2", "3", "add", "sub"],
  ["0", "dot", "e10", "ans", "equals"],
];

export const KEYS: Record<CalcKeyId, KeyDef> = {
  shift: { id: "shift", primary: "SHIFT", kind: "shift", aria: "Shift" },
  alpha: { id: "alpha", primary: "ALPHA", kind: "alpha", aria: "Alpha" },
  up: { id: "up", primary: "▲", kind: "arrow", aria: "Up" },
  down: { id: "down", primary: "▼", kind: "arrow", aria: "Down" },
  left: { id: "left", primary: "◀", kind: "arrow", aria: "Left" },
  right: { id: "right", primary: "▶", kind: "arrow", aria: "Right" },
  menu: { id: "menu", primary: "MENU", shift: "SETUP", kind: "action", aria: "Menu" },
  on: { id: "on", primary: "ON", kind: "action", aria: "On" },
  optn: { id: "optn", primary: "OPTN", shift: "SETUP", kind: "action", aria: "Options" },
  calc: { id: "calc", primary: "CALC", shift: "SOLVE", kind: "action", aria: "Calculate or solve" },
  xinv: { id: "xinv", primary: "x⁻¹", shift: "x!", kind: "function", aria: "Inverse or reciprocal" },
  log: { id: "log", primary: "log", shift: "10ˣ", kind: "function", aria: "Logarithm" },
  sqrt: { id: "sqrt", primary: "√", shift: "∛", kind: "function", aria: "Square root" },
  square: { id: "square", primary: "x²", shift: "x³", kind: "function", aria: "Square" },
  power: { id: "power", primary: "x□", shift: "□√", kind: "function", aria: "Power" },
  neg: { id: "neg", primary: "(−)", shift: "∠", kind: "function", aria: "Negative sign" },
  sd: { id: "sd", primary: "S⇔D", shift: "a b/c", kind: "function", aria: "Toggle standard and decimal" },
  sin: { id: "sin", primary: "sin", shift: "sin⁻¹", kind: "function", aria: "Sine" },
  cos: { id: "cos", primary: "cos", shift: "cos⁻¹", kind: "function", aria: "Cosine" },
  tan: { id: "tan", primary: "tan", shift: "tan⁻¹", kind: "function", aria: "Tangent" },
  rcl: { id: "rcl", primary: "RCL", shift: "STO", kind: "action", aria: "Recall or store" },
  eng: { id: "eng", primary: "ENG", shift: "←", kind: "function", aria: "Engineering notation" },
  lparen: { id: "lparen", primary: "(", shift: "%", kind: "function", aria: "Open bracket" },
  rparen: { id: "rparen", primary: ")", shift: ",", kind: "function", aria: "Close bracket" },
  frac: { id: "frac", primary: "▭/▭", shift: "▭▭/▭", kind: "function", aria: "Fraction" },
  "7": { id: "7", primary: "7", kind: "number" },
  "8": { id: "8", primary: "8", kind: "number" },
  "9": { id: "9", primary: "9", shift: "RESET", kind: "number" },
  del: { id: "del", primary: "DEL", shift: "INS", kind: "action", aria: "Delete" },
  ac: { id: "ac", primary: "AC", shift: "OFF", kind: "action", aria: "All clear" },
  "4": { id: "4", primary: "4", kind: "number" },
  "5": { id: "5", primary: "5", kind: "number" },
  "6": { id: "6", primary: "6", kind: "number" },
  mul: { id: "mul", primary: "×", shift: "nPr", kind: "operator", aria: "Multiply" },
  div: { id: "div", primary: "÷", shift: "nCr", kind: "operator", aria: "Divide" },
  "1": { id: "1", primary: "1", kind: "number" },
  "2": { id: "2", primary: "2", kind: "number" },
  "3": { id: "3", primary: "3", kind: "number" },
  add: { id: "add", primary: "+", shift: "Pol(", kind: "operator", aria: "Add" },
  sub: { id: "sub", primary: "−", shift: "Rec(", kind: "operator", aria: "Subtract" },
  "0": { id: "0", primary: "0", kind: "number" },
  dot: { id: "dot", primary: ".", shift: "Ran#", kind: "number", aria: "Decimal point" },
  e10: { id: "e10", primary: "×10ˣ", shift: "π", kind: "function", aria: "Times ten to a power" },
  ans: { id: "ans", primary: "Ans", kind: "function", aria: "Previous answer" },
  equals: { id: "equals", primary: "=", shift: "≈", kind: "equals", aria: "Equals" },
};

export type ModeLabel = "COMP" | "MATRIX" | "EQN" | "STAT" | "MENU";

export type Tone = "normal" | "muted" | "result" | "accent" | "error";

export type ScreenBlock =
  | { kind: "text"; text: string; tone?: Tone; small?: boolean }
  | {
      kind: "menu";
      title?: string;
      items: string[];
      selected?: number;
      /** Render as extra columns when a menu has many entries. */
      columns?: number;
      footer?: string;
    }
  | {
      kind: "matrix";
      label?: string;
      rows: string[][];
      /** Cell to outline, [row, column]. */
      cursor?: [number, number];
      /** Draw a vertical rule after this many columns (augmented matrices). */
      divider?: number;
    }
  | { kind: "prompt"; label: string; value?: string; hint?: string }
  | {
      kind: "table";
      columns: string[];
      rows: string[][];
      cursor?: [number, number];
      title?: string;
    }
  | { kind: "result"; items: { label: string; value: string }[] }
  | { kind: "matrixResult"; label?: string; rows: string[][] };

export type CalcScreen = {
  modeLabel: ModeLabel;
  /** Small indicators at the top of the LCD. */
  status?: string[];
  blocks: ScreenBlock[];
};

export type CalcStep = {
  keys: CalcKeyId[];
  screen: CalcScreen;
  narration: string;
  /** The exam trick or warning that makes this keypress worth knowing. */
  tip?: string;
};

export type CalcTrickTopic =
  | "systems"
  | "determinants"
  | "inverse"
  | "lu"
  | "cholesky"
  | "qr"
  | "svd"
  | "least-squares"
  | "vectors";

export type CalcTrick = {
  id: string;
  title: string;
  shortTitle: string;
  topic: CalcTrickTopic;
  method: string;
  prompt: string;
  answer: string;
  source: string;
  /** Ids from lib/linearAlgebra/practiceBank.ts that this walkthrough answers. */
  questionIds: string[];
  intro: string;
  steps: CalcStep[];
};

export const INITIAL_SCREEN: CalcScreen = {
  modeLabel: "COMP",
  blocks: [{ kind: "text", text: "0.", tone: "normal" }],
};

export const TOPIC_LABELS: Record<CalcTrickTopic, string> = {
  systems: "Elimination & systems",
  determinants: "Determinants",
  inverse: "Matrix inverse",
  lu: "LU / Doolittle & Crout",
  cholesky: "Cholesky",
  qr: "QR & Gram–Schmidt",
  svd: "SVD",
  "least-squares": "Least squares",
  vectors: "Vectors",
};

/** Flatten a screen into plain text (used by tests and the screen reader label). */
export function screenText(screen: CalcScreen): string {
  const blockText = (block: ScreenBlock): string => {
    switch (block.kind) {
      case "text":
        return block.text;
      case "menu":
        return [block.title ?? "", ...block.items].filter(Boolean).join(" ");
      case "matrix":
        return [block.label ?? "", ...block.rows.map((row) => row.join(" "))].filter(Boolean).join(" ");
      case "prompt":
        return `${block.label} ${block.value ?? ""}`.trim();
      case "table":
        return [block.title ?? "", block.columns.join(" "), ...block.rows.map((row) => row.join(" "))].join(" ");
      case "result":
        return block.items.map((item) => `${item.label}=${item.value}`).join(" ");
      case "matrixResult":
        return [block.label ?? "", ...block.rows.map((row) => row.join(" "))].filter(Boolean).join(" ");
      default:
        return "";
    }
  };
  return screen.blocks.map(blockText).join(" · ");
}
