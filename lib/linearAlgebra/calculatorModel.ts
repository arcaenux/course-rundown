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
  | "integral"
  | "xvar"
  | "frac"
  | "sqrt"
  | "square"
  | "power"
  | "log"
  | "ln"
  | "neg"
  | "degmin"
  | "xinv"
  | "sin"
  | "cos"
  | "tan"
  | "sto"
  | "eng"
  | "lparen"
  | "rparen"
  | "sd"
  | "mplus"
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

export type KeySurface = "round" | "white" | "blue" | "dark";

export type KeyDef = {
  id: CalcKeyId;
  primary: string;
  shift?: string;
  alpha?: string;
  /** Blue Base-N mode label printed above the key. */
  mode?: string;
  kind: KeyKind;
  surface?: KeySurface;
  /** Printed above the key in the same order as the real ClassWiz. */
  aria?: string;
};

export type KeypadRow = {
  /** The fx-991EX uses a six-column function block and a five-column number pad. */
  columns: 5 | 6;
  keys: { id: CalcKeyId; col: number; span?: number }[];
};

/**
 * The physical fx-991EX layout: SHIFT/ALPHA and the D-pad sit above a
 * six-column function block; the number pad is five wider columns below it.
 */
export const KEYPAD_ROWS: KeypadRow[] = [
  {
    columns: 6,
    keys: [
      { id: "shift", col: 1 },
      { id: "alpha", col: 2 },
      { id: "up", col: 3, span: 2 },
      { id: "menu", col: 5 },
      { id: "on", col: 6 },
    ],
  },
  {
    columns: 6,
    keys: [
      { id: "optn", col: 1 },
      { id: "calc", col: 2 },
      { id: "left", col: 3 },
      { id: "right", col: 4 },
      { id: "integral", col: 5 },
      { id: "xvar", col: 6 },
    ],
  },
  { columns: 6, keys: [{ id: "down", col: 3, span: 2 }] },
  {
    columns: 6,
    keys: [
      { id: "frac", col: 1 },
      { id: "sqrt", col: 2 },
      { id: "square", col: 3 },
      { id: "power", col: 4 },
      { id: "log", col: 5 },
      { id: "ln", col: 6 },
    ],
  },
  {
    columns: 6,
    keys: [
      { id: "neg", col: 1 },
      { id: "degmin", col: 2 },
      { id: "xinv", col: 3 },
      { id: "sin", col: 4 },
      { id: "cos", col: 5 },
      { id: "tan", col: 6 },
    ],
  },
  {
    columns: 6,
    keys: [
      { id: "sto", col: 1 },
      { id: "eng", col: 2 },
      { id: "lparen", col: 3 },
      { id: "rparen", col: 4 },
      { id: "sd", col: 5 },
      { id: "mplus", col: 6 },
    ],
  },
  {
    columns: 5,
    keys: [
      { id: "7", col: 1 },
      { id: "8", col: 2 },
      { id: "9", col: 3 },
      { id: "del", col: 4 },
      { id: "ac", col: 5 },
    ],
  },
  {
    columns: 5,
    keys: [
      { id: "4", col: 1 },
      { id: "5", col: 2 },
      { id: "6", col: 3 },
      { id: "mul", col: 4 },
      { id: "div", col: 5 },
    ],
  },
  {
    columns: 5,
    keys: [
      { id: "1", col: 1 },
      { id: "2", col: 2 },
      { id: "3", col: 3 },
      { id: "add", col: 4 },
      { id: "sub", col: 5 },
    ],
  },
  {
    columns: 5,
    keys: [
      { id: "0", col: 1 },
      { id: "dot", col: 2 },
      { id: "e10", col: 3 },
      { id: "ans", col: 4 },
      { id: "equals", col: 5 },
    ],
  },
];

/** Flattened row view used by tests and the key transcript. */
export const KEY_ROWS: CalcKeyId[][] = KEYPAD_ROWS.map((row) => row.keys.map((key) => key.id));

export const KEYS: Record<CalcKeyId, KeyDef> = {
  shift: { id: "shift", primary: "SHIFT", kind: "shift", surface: "round", aria: "Shift" },
  alpha: { id: "alpha", primary: "ALPHA", kind: "alpha", surface: "round", aria: "Alpha" },
  up: { id: "up", primary: "▲", kind: "arrow", surface: "round", aria: "Up" },
  down: { id: "down", primary: "▼", kind: "arrow", surface: "round", aria: "Down" },
  left: { id: "left", primary: "◀", kind: "arrow", surface: "round", aria: "Left" },
  right: { id: "right", primary: "▶", kind: "arrow", surface: "round", aria: "Right" },
  menu: { id: "menu", primary: "MENU", shift: "SETUP", kind: "action", surface: "round", aria: "Menu" },
  on: { id: "on", primary: "ON", kind: "action", surface: "round", aria: "On" },
  optn: { id: "optn", primary: "OPTN", shift: "QR", kind: "action", aria: "Options" },
  calc: { id: "calc", primary: "CALC", shift: "SOLVE", alpha: "=", kind: "action", aria: "Calculate or solve" },
  integral: { id: "integral", primary: "∫□", shift: "d/dx", kind: "function", aria: "Integral" },
  xvar: { id: "xvar", primary: "x", shift: "TABLE", kind: "function", aria: "Variable x" },
  frac: { id: "frac", primary: "▭/▭", shift: "▭▭/▭", kind: "function", aria: "Fraction" },
  sqrt: { id: "sqrt", primary: "√□", shift: "∛□", kind: "function", aria: "Square root" },
  square: { id: "square", primary: "x²", shift: "x³", mode: "DEC", kind: "function", aria: "Square" },
  power: { id: "power", primary: "x^□", shift: "√□", mode: "HEX", kind: "function", aria: "Power" },
  log: { id: "log", primary: "log□", shift: "10^□", mode: "BIN", kind: "function", aria: "Logarithm" },
  ln: { id: "ln", primary: "ln", shift: "e^□", mode: "OCT", kind: "function", aria: "Natural logarithm" },
  neg: { id: "neg", primary: "(−)", shift: "log", alpha: "A", kind: "function", aria: "Negative sign" },
  degmin: { id: "degmin", primary: "°′″", shift: "FACT", alpha: "B", kind: "function", aria: "Degrees, minutes and seconds" },
  xinv: { id: "xinv", primary: "x⁻¹", shift: "x!", alpha: "C", kind: "function", aria: "Inverse or reciprocal" },
  sin: { id: "sin", primary: "sin", shift: "sin⁻¹", alpha: "D", kind: "function", aria: "Sine" },
  cos: { id: "cos", primary: "cos", shift: "cos⁻¹", alpha: "E", kind: "function", aria: "Cosine" },
  tan: { id: "tan", primary: "tan", shift: "tan⁻¹", alpha: "F", kind: "function", aria: "Tangent" },
  sto: { id: "sto", primary: "STO", shift: "RECALL", kind: "action", aria: "Store or recall" },
  eng: { id: "eng", primary: "ENG", shift: "←", alpha: "i", kind: "function", aria: "Engineering notation" },
  lparen: { id: "lparen", primary: "(", shift: "Abs", kind: "function", aria: "Open bracket" },
  rparen: { id: "rparen", primary: ")", shift: ",", alpha: "x", kind: "function", aria: "Close bracket" },
  sd: { id: "sd", primary: "S⇔D", shift: "a b/c⇔d/c", alpha: "y", kind: "function", aria: "Toggle standard and decimal" },
  mplus: { id: "mplus", primary: "M+", shift: "M−", alpha: "M", kind: "action", aria: "Memory add" },
  "7": { id: "7", primary: "7", shift: "CONST", kind: "number", surface: "white" },
  "8": { id: "8", primary: "8", shift: "CONV", kind: "number", surface: "white" },
  "9": { id: "9", primary: "9", shift: "RESET", kind: "number", surface: "white" },
  del: { id: "del", primary: "DEL", shift: "INS", alpha: "UNDO", kind: "action", surface: "blue", aria: "Delete" },
  ac: { id: "ac", primary: "AC", shift: "OFF", kind: "action", surface: "blue", aria: "All clear" },
  "4": { id: "4", primary: "4", kind: "number", surface: "white" },
  "5": { id: "5", primary: "5", kind: "number", surface: "white" },
  "6": { id: "6", primary: "6", kind: "number", surface: "white" },
  mul: { id: "mul", primary: "×", shift: "nPr", kind: "operator", surface: "white", aria: "Multiply" },
  div: { id: "div", primary: "÷", shift: "nCr", kind: "operator", surface: "white", aria: "Divide" },
  "1": { id: "1", primary: "1", kind: "number", surface: "white" },
  "2": { id: "2", primary: "2", kind: "number", surface: "white" },
  "3": { id: "3", primary: "3", kind: "number", surface: "white" },
  add: { id: "add", primary: "+", shift: "Pol", kind: "operator", surface: "white", aria: "Add" },
  sub: { id: "sub", primary: "−", shift: "Rec", kind: "operator", surface: "white", aria: "Subtract" },
  "0": { id: "0", primary: "0", shift: "Rnd", kind: "number", surface: "white" },
  dot: { id: "dot", primary: ".", shift: "Ran#", alpha: "RanInt", kind: "number", surface: "white", aria: "Decimal point" },
  e10: { id: "e10", primary: "×10ˣ", shift: "π", alpha: "e", kind: "function", surface: "white", aria: "Times ten to a power" },
  ans: { id: "ans", primary: "Ans", shift: "%", kind: "function", surface: "white", aria: "Previous answer" },
  equals: { id: "equals", primary: "=", shift: "≈", kind: "equals", surface: "white", aria: "Equals" },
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
