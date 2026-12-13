// Scripted fx-991EX ClassWiz walkthroughs for the CSM 273 question bank.
//
// Each step is a real key sequence followed by the screen the calculator shows.
// The arithmetic is deliberately exact (fractions are kept where the ClassWiz
// would show them) and the narration says what an exam answer still has to show.

import type {
  CalcKeyId,
  CalcScreen,
  CalcTrick,
  CalcTrickTopic,
  ScreenBlock,
} from "./calculatorModel";

export type { CalcTrick, CalcTrickTopic } from "./calculatorModel";

const scr = (
  modeLabel: CalcScreen["modeLabel"],
  blocks: ScreenBlock[],
  status: string[] = []
): CalcScreen => ({ modeLabel, blocks, status });

const text = (value: string, tone?: "normal" | "muted" | "result" | "accent"): ScreenBlock => ({
  kind: "text",
  text: value,
  tone,
});

const menu = (
  items: string[],
  selected = 0,
  extra: { title?: string; columns?: number; footer?: string } = {}
): ScreenBlock => ({ kind: "menu", items, selected, ...extra });

const mat = (
  rows: string[][],
  cursor?: [number, number],
  extra: { label?: string; divider?: number } = {}
): ScreenBlock => ({ kind: "matrix", rows, cursor, ...extra });

const table = (
  columns: string[],
  rows: string[][],
  cursor?: [number, number],
  title?: string
): ScreenBlock => ({ kind: "table", columns, rows, cursor, title });

const prompt = (label: string, hint?: string, value?: string): ScreenBlock => ({
  kind: "prompt",
  label,
  hint,
  value,
});

const result = (items: { label: string; value: string }[]): ScreenBlock => ({
  kind: "result",
  items,
});

const matrixResult = (rows: string[][], label = "MatAns="): ScreenBlock => ({
  kind: "matrixResult",
  label,
  rows,
});

const blank = (): ScreenBlock[] => [text(" ", "muted")];

/* The Main Menu is two pages of six icons. Equation/Func sits on page two. */
const mainMenu = (selected = 0, page: 1 | 2 = 1): ScreenBlock =>
  page === 1
    ? menu(
        ["1:Calculate", "2:Complex", "3:Base-N", "4:Matrix", "5:Vector", "6:Statistics"],
        selected,
        { title: "Main Menu", columns: 2, footer: "▼  more" }
      )
    : menu(
        [
          "7:Distribution",
          "8:Spreadsheet",
          "9:Table",
          "10:Equation/Func",
          "11:Inequality",
          "12:Ratio",
        ],
        selected,
        { title: "Main Menu", columns: 2, footer: "▲  back" }
      );

const matrixMenu = (selected = 0): ScreenBlock =>
  menu(
    [
      "1:Define Matrix",
      "2:Edit Matrix",
      "3:MatA",
      "4:MatB",
      "5:MatC",
      "6:MatD",
    ],
    selected,
    { title: "Matrix Calc" }
  );

const matrixMenuPage2 = (selected = 1): ScreenBlock =>
  menu(
    ["1:MatAns", "2:Determinant", "3:Transposition", "4:Identity"],
    selected,
    { title: "Matrix Calc", footer: "▲  back" }
  );

const equationMenu = (): ScreenBlock =>
  menu(["1:Simultaneous", "2:Polynomial", "3:Solver"], 0, { title: "Equation/Func" });

const simultaneousMenu = (): ScreenBlock =>
  menu(["1:2 Unknowns", "2:3 Unknowns", "3:4 Unknowns"], 0, { title: "Simultaneous" });

const polynomialMenu = (): ScreenBlock =>
  menu(["1:2°", "2:3°", "3:4°"], 0, { title: "Polynomial" });

const zeros = (rows: number, columns: number): string[][] =>
  Array.from({ length: rows }, () => Array.from({ length: columns }, () => "0"));

const empty = (rows: number, columns: number): string[][] =>
  Array.from({ length: rows }, () => Array.from({ length: columns }, () => ""));

/* A row of keypresses ending in =. */
const rowKeys = (...cells: string[]): CalcKeyId[] => {
  const keys: CalcKeyId[] = [];
  for (const cell of cells) {
    let negative = false;
    let value = cell;
    if (value.startsWith("−")) {
      negative = true;
      value = value.slice(1);
    }
    if (negative) keys.push("neg");
    for (const ch of value) {
      if (ch === ".") keys.push("dot");
      else if (ch === "/") keys.push("div");
      else if (ch === "−") keys.push("sub");
      else if (ch >= "0" && ch <= "9") keys.push(ch as CalcKeyId);
    }
    keys.push("equals");
  }
  return keys;
};

const equationMenuPath: CalcKeyId[] = [
  "menu",
  "down",
  "right",
  "right",
  "right",
  "equals",
];

export const CALC_TRICKS: CalcTrick[] = [
  /* ------------------------------------------------------------------ */
  {
    id: "gauss-3x3",
    title: "Solve the lecture 3×3 system by elimination",
    shortTitle: "3×3 system",
    topic: "systems",
    method: "Equation mode · simultaneous solver",
    prompt:
      "x₁ + x₂ + x₃ = 1, 4x₁ + 3x₂ − x₃ = 6, 3x₁ + 5x₂ + 3x₃ = 4. Enter x₃.",
    answer: "x = (1, ½, −½), so x₃ = −½.",
    source: "Systems, slide 12 · practice: sys-solve-x3",
    questionIds: ["sys-solve-x3", "sys-first-operation"],
    intro:
      "The fx-991EX does Gaussian elimination for you here. The visible trick is Equation mode: choose three unknowns, type the augmented rows, then press = once. The calculator pivots internally, exactly like the lesson — use your written row operations for the marks, and this screen to check them.",
    steps: [
      {
        keys: ["menu"],
        screen: scr("MENU", [mainMenu()]),
        narration: "Open the Main Menu. The calculator is in Calculate mode to begin with.",
        tip: "If the screen is off, press ON first. MENU is the only key that changes the whole app.",
      },
      {
        keys: ["down"],
        screen: scr("MENU", [mainMenu(0, 2)]),
        narration: "Page two holds Equation/Func — the app that solves simultaneous equations.",
      },
      {
        keys: ["right"],
        screen: scr("MENU", [mainMenu(1, 2)]),
        narration: "Arrow across to the Equation/Func icon.",
      },
      {
        keys: ["right", "right"],
        screen: scr("MENU", [mainMenu(3, 2)]),
        narration: "Equation/Func is item 10. Stop when it is highlighted.",
        tip: "You can also use the arrow keys on any ClassWiz menu. The number printed by an item is only a shortcut on the first page.",
      },
      {
        keys: ["equals"],
        screen: scr("EQN", [equationMenu()]),
        narration: "Press = to enter the app. The choices are simultaneous equations, polynomials, and the numerical solver.",
      },
      {
        keys: ["1"],
        screen: scr("EQN", [simultaneousMenu()]),
        narration: "Choose 1: Simultaneous — a linear system.",
      },
      {
        keys: ["2"],
        screen: scr("EQN", [
          table(
            ["a", "b", "c", "d"],
            zeros(3, 4),
            [0, 0],
            "Simultaneous · 3 unknowns"
          ),
        ]),
        narration:
          "Three unknowns gives a 3×4 coefficient editor: a, b, c are the coefficients of x, y, z and d is the right-hand side.",
        tip: "The editor starts every coefficient at 0. A missing term is a genuine 0 — type it, do not skip it.",
      },
      {
        keys: rowKeys("1", "1", "1", "1"),
        screen: scr("EQN", [
          table(
            ["a", "b", "c", "d"],
            [["1", "1", "1", "1"], ...zeros(2, 4)],
            [1, 0],
            "Simultaneous · 3 unknowns"
          ),
        ]),
        narration: "Row 1: 1, 1, 1, 1 — the equation x₁ + x₂ + x₃ = 1.",
      },
      {
        keys: rowKeys("4", "3", "−1", "6"),
        screen: scr("EQN", [
          table(
            ["a", "b", "c", "d"],
            [["1", "1", "1", "1"], ["4", "3", "−1", "6"], ...zeros(1, 4)],
            [2, 0],
            "Simultaneous · 3 unknowns"
          ),
        ]),
        narration: "Row 2: 4, 3, −1, 6. Use the (−) key for the negative coefficient, not the subtraction key.",
        tip: "(−)1 is a negative number; 4 − 1 is an operation. Mixing them up is the most common calculator-mark disaster.",
      },
      {
        keys: rowKeys("3", "5", "3", "4"),
        screen: scr("EQN", [
          table(
            ["a", "b", "c", "d"],
            [
              ["1", "1", "1", "1"],
              ["4", "3", "−1", "6"],
              ["3", "5", "3", "4"],
            ],
            undefined,
            "Simultaneous · 3 unknowns"
          ),
        ]),
        narration: "Row 3: 3, 5, 3, 4. Every equation is now stored.",
      },
      {
        keys: ["equals"],
        screen: scr("EQN", [
          text("Simultaneous · 3 unknowns", "muted"),
          result([
            { label: "x", value: "1" },
            { label: "y", value: "1/2" },
            { label: "z", value: "−1/2" },
          ]),
          text("Press = to cycle through x, y, z", "muted"),
        ]),
        narration:
          "Press = once more to solve. Internally the calculator eliminates below each pivot and back-substitutes — the same route as the lecture, ending at x₃ = −½.",
        tip: "This gives the numbers, not the method. In an elimination question, copy the row operations from your working and use this as the check.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: "gauss-4x4",
    title: "The lecture 4×4 system in one pass",
    shortTitle: "4×4 system",
    topic: "systems",
    method: "Equation mode · four unknowns",
    prompt:
      "2x₁ + x₂ + x₄ = 8, 4x₁ + 5x₂ + x₃ + x₄ = 21, 2x₁ + 10x₂ + 7x₃ = 43, 8x₁ + 7x₂ + 9x₃ + 12x₄ = 97. Enter x₄.",
    answer: "x = (1, 2, 3, 4), so x₄ = 4 and det A = 120.",
    source: "Systems, slide 18 · Gaussian elimination lesson",
    questionIds: [],
    intro:
      "A 4×4 system is where hand elimination gets long. Equation mode accepts four unknowns, so the calculator carries the arithmetic while you keep the pivot narrative. The determinant is 2·3·4·5 = 120, so the solution is unique.",
    steps: [
      {
        keys: ["menu"],
        screen: scr("MENU", [mainMenu()]),
        narration: "Start from the Main Menu.",
      },
      {
        keys: ["down", "right", "right", "right"],
        screen: scr("MENU", [mainMenu(3, 2)]),
        narration: "Move to Equation/Func on the second page.",
      },
      {
        keys: ["equals", "1"],
        screen: scr("EQN", [simultaneousMenu()]),
        narration: "Enter the app, then choose Simultaneous.",
      },
      {
        keys: ["3"],
        screen: scr("EQN", [
          table(
            ["a", "b", "c", "d", "e"],
            zeros(4, 5),
            [0, 0],
            "Simultaneous · 4 unknowns"
          ),
        ]),
        narration: "Four unknowns gives a 4×5 editor. The last column e is the augmented right-hand side.",
        tip: "The four coefficient rows are exactly the four rows of [A | b].",
      },
      {
        keys: rowKeys("2", "1", "0", "1", "8"),
        screen: scr("EQN", [
          table(
            ["a", "b", "c", "d", "e"],
            [["2", "1", "0", "1", "8"], ...zeros(3, 5)],
            [1, 0],
            "Simultaneous · 4 unknowns"
          ),
        ]),
        narration: "Row 1: 2, 1, 0, 1, 8. The zero for x₃ must be typed.",
      },
      {
        keys: rowKeys("4", "5", "1", "1", "21"),
        screen: scr("EQN", [
          table(
            ["a", "b", "c", "d", "e"],
            [["2", "1", "0", "1", "8"], ["4", "5", "1", "1", "21"], ...zeros(2, 5)],
            [2, 0],
            "Simultaneous · 4 unknowns"
          ),
        ]),
        narration: "Row 2: 4, 5, 1, 1, 21.",
      },
      {
        keys: rowKeys("2", "10", "7", "0", "43"),
        screen: scr("EQN", [
          table(
            ["a", "b", "c", "d", "e"],
            [
              ["2", "1", "0", "1", "8"],
              ["4", "5", "1", "1", "21"],
              ["2", "10", "7", "0", "43"],
              ...zeros(1, 5),
            ],
            [3, 0],
            "Simultaneous · 4 unknowns"
          ),
        ]),
        narration: "Row 3: 2, 10, 7, 0, 43.",
      },
      {
        keys: rowKeys("8", "7", "9", "12", "97"),
        screen: scr("EQN", [
          table(
            ["a", "b", "c", "d", "e"],
            [
              ["2", "1", "0", "1", "8"],
              ["4", "5", "1", "1", "21"],
              ["2", "10", "7", "0", "43"],
              ["8", "7", "9", "12", "97"],
            ],
            undefined,
            "Simultaneous · 4 unknowns"
          ),
        ]),
        narration: "Row 4: 8, 7, 9, 12, 97. All four equations are in.",
      },
      {
        keys: ["equals"],
        screen: scr("EQN", [
          text("Simultaneous · 4 unknowns", "muted"),
          result([
            { label: "x₁", value: "1" },
            { label: "x₂", value: "2" },
            { label: "x₃", value: "3" },
            { label: "x₄", value: "4" },
          ]),
          text("Pivots 2, 3, 4, 5 · det = 120", "muted"),
        ]),
        narration:
          "The calculator returns (1, 2, 3, 4). If you are asked for the elimination, the pivot column is 2 → 3 → 4 → 5; back-substitution gives exactly these values.",
        tip: "The determinant product 2·3·4·5 = 120 is a quick uniqueness check, and it is the same det you get from det(MatA) in Matrix mode.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: "det-3x3",
    title: "Check a 3×3 determinant",
    shortTitle: "3×3 determinant",
    topic: "determinants",
    method: "Matrix mode · Determinant",
    prompt: "Find det([[1, 1, 1], [4, 3, −1], [3, 5, 3]]).",
    answer: "det(A) = 10.",
    source: "Systems, slide 10 · practice: sys-det",
    questionIds: ["sys-det"],
    intro:
      "Define the matrix once, then ask for Det(MatA). This is the fastest check on a cofactor expansion, and the same matrix is reused for an inverse or a system in the next part of an exam question.",
    steps: [
      {
        keys: ["menu"],
        screen: scr("MENU", [mainMenu()]),
        narration: "Open the Main Menu and choose Matrix.",
      },
      {
        keys: ["4"],
        screen: scr("MATRIX", [
          menu(["1:MatA", "2:MatB", "3:MatC", "4:MatD"], 0, {
            title: "Define Matrix",
          }),
        ]),
        narration: "Item 4 is Matrix mode. The calculator asks which of its four matrix memories to fill.",
      },
      {
        keys: ["1"],
        screen: scr("MATRIX", [prompt("MatA  Number of Rows?", "Select 1~4")]),
        narration: "Start with MatA. Choose the number of rows.",
      },
      {
        keys: ["3"],
        screen: scr("MATRIX", [prompt("MatA  Number of Columns?", "Select 1~4")]),
        narration: "A 3×3 matrix has three columns.",
      },
      {
        keys: ["3"],
        screen: scr("MATRIX", [mat(empty(3, 3), [0, 0], { label: "MatA" })]),
        narration: "The Matrix Editor opens with the cursor on a₁₁.",
      },
      {
        keys: rowKeys("1", "1", "1"),
        screen: scr("MATRIX", [
          mat([["1", "1", "1"], ...empty(2, 3)], [1, 0], { label: "MatA" }),
        ]),
        narration: "Row 1: 1, 1, 1. Press = after each entry to move across.",
      },
      {
        keys: rowKeys("4", "3", "−1"),
        screen: scr("MATRIX", [
          mat([["1", "1", "1"], ["4", "3", "−1"], ...empty(1, 3)], [2, 0], {
            label: "MatA",
          }),
        ]),
        narration: "Row 2: 4, 3, −1. The negative entry uses the (−) key.",
      },
      {
        keys: rowKeys("3", "5", "3"),
        screen: scr("MATRIX", [
          mat(
            [
              ["1", "1", "1"],
              ["4", "3", "−1"],
              ["3", "5", "3"],
            ],
            undefined,
            { label: "MatA" }
          ),
        ]),
        narration: "Row 3: 3, 5, 3. The matrix is stored in MatA.",
      },
      {
        keys: ["ac"],
        screen: scr("MATRIX", blank()),
        narration: "AC returns to the matrix calculation screen without deleting the stored matrix.",
      },
      {
        keys: ["optn"],
        screen: scr("MATRIX", [matrixMenu(0)]),
        narration: "OPTN opens the matrix commands.",
      },
      {
        keys: ["down"],
        screen: scr("MATRIX", [matrixMenuPage2(1)]),
        narration: "The second page holds Determinant, Transposition and Identity.",
        tip: "The determinant command is on the second page — do not stop at the matrix names.",
      },
      {
        keys: ["2"],
        screen: scr("MATRIX", [text("Det(")]),
        narration: "Choose 2: Determinant. The calculator is waiting for a matrix argument.",
      },
      {
        keys: ["optn"],
        screen: scr("MATRIX", [matrixMenu(2)]),
        narration: "OPTN again recalls a matrix name.",
      },
      {
        keys: ["3"],
        screen: scr("MATRIX", [text("Det(MatA")]),
        narration: "Choose 3: MatA.",
      },
      {
        keys: ["rparen"],
        screen: scr("MATRIX", [text("Det(MatA)")]),
        narration: "Close the bracket.",
      },
      {
        keys: ["equals"],
        screen: scr("MATRIX", [result([{ label: "Det(MatA)", value: "10" }])]),
        narration:
          "The determinant is 10. Expanding row 1 by hand gives 14 − 15 + 11 = 10, so the calculator confirms the arithmetic.",
        tip: "det ≠ 0 means the matrix is invertible and a square system has a unique solution.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: "inverse-2x2",
    title: "Invert a 2×2 matrix exactly",
    shortTitle: "2×2 inverse",
    topic: "inverse",
    method: "Matrix mode · x⁻¹",
    prompt: "What is the inverse of [[1, 2], [3, 4]]?",
    answer: "A⁻¹ = [[−2, 1], [3/2, −1/2]].",
    source: "Systems · practice: sys-inverse-2x2",
    questionIds: ["sys-inverse-2x2"],
    intro:
      "The fx-991EX stores a matrix and inverts it with the same x⁻¹ key you use for numbers. The decimal answer is not the exam answer — press S⇔D to cycle back to the exact fractions.",
    steps: [
      {
        keys: ["menu", "4"],
        screen: scr("MATRIX", [
          menu(["1:MatA", "2:MatB", "3:MatC", "4:MatD"], 0, {
            title: "Define Matrix",
          }),
        ]),
        narration: "Enter Matrix mode and choose MatA.",
      },
      {
        keys: ["1"],
        screen: scr("MATRIX", [prompt("MatA  Number of Rows?", "Select 1~4")]),
        narration: "Choose the row count.",
      },
      {
        keys: ["2"],
        screen: scr("MATRIX", [prompt("MatA  Number of Columns?", "Select 1~4")]),
        narration: "Two rows means two columns for a square matrix.",
      },
      {
        keys: ["2"],
        screen: scr("MATRIX", [mat(empty(2, 2), [0, 0], { label: "MatA" })]),
        narration: "The 2×2 editor is ready.",
      },
      {
        keys: rowKeys("1", "2"),
        screen: scr("MATRIX", [mat([["1", "2"], ...empty(1, 2)], [1, 0], { label: "MatA" })]),
        narration: "First row: 1, 2.",
      },
      {
        keys: rowKeys("3", "4"),
        screen: scr("MATRIX", [
          mat(
            [
              ["1", "2"],
              ["3", "4"],
            ],
            undefined,
            { label: "MatA" }
          ),
        ]),
        narration: "Second row: 3, 4. Now leave the editor with AC.",
      },
      {
        keys: ["ac"],
        screen: scr("MATRIX", blank()),
        narration: "AC returns to the calculation screen; MatA stays in memory.",
      },
      {
        keys: ["optn"],
        screen: scr("MATRIX", [matrixMenu(0)]),
        narration: "Recall the matrix name from the matrix menu.",
      },
      {
        keys: ["3"],
        screen: scr("MATRIX", [text("MatA")]),
        narration: "Choose 3: MatA.",
      },
      {
        keys: ["xinv"],
        screen: scr("MATRIX", [text("MatA⁻¹")]),
        narration: "The x⁻¹ key turns the name into its inverse — no separate inverse command is needed.",
      },
      {
        keys: ["equals"],
        screen: scr("MATRIX", [
          matrixResult([
            ["−2", "1"],
            ["1.5", "−0.5"],
          ]),
          text("S⇔D for exact fractions", "muted"),
        ]),
        narration: "The default output is decimal: [[−2, 1], [1.5, −0.5]].",
      },
      {
        keys: ["sd"],
        screen: scr("MATRIX", [
          matrixResult([
            ["−2", "1"],
            ["3/2", "−1/2"],
          ]),
          text("a b/c form", "muted"),
        ]),
        narration:
          "S⇔D switches the display to exact fractions: [[−2, 1], [3/2, −1/2]]. That matches (1/det)[[4, −2], [−3, 1]] with det = −2.",
        tip: "Exam answers are usually expected as fractions. Always press S⇔D before copying a matrix off the screen.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: "inverse-solve",
    title: "Solve a 3×3 system with A⁻¹B",
    shortTitle: "A⁻¹B solve",
    topic: "inverse",
    method: "Matrix mode · MatA⁻¹ × MatB",
    prompt:
      "Solve x₁ + x₂ + x₃ = 1, 4x₁ + 3x₂ − x₃ = 6, 3x₁ + 5x₂ + 3x₃ = 4 using the inverse method.",
    answer: "x = A⁻¹b = (1, ½, −½).",
    source: "Systems, slide 21 · practice: sys-solve-x3",
    questionIds: ["sys-solve-x3"],
    intro:
      "This is the matrix version of the same problem: A X = b, so X = A⁻¹b. Enter A and b as MatA and MatB, then multiply in that order — B A⁻¹ is wrong because matrix multiplication is not commutative.",
    steps: [
      {
        keys: ["menu", "4", "1"],
        screen: scr("MATRIX", [prompt("MatA  Number of Rows?", "Select 1~4")]),
        narration: "Matrix mode → MatA → number of rows.",
      },
      {
        keys: ["3"],
        screen: scr("MATRIX", [prompt("MatA  Number of Columns?", "Select 1~4")]),
        narration: "Three columns for the coefficient matrix.",
      },
      {
        keys: ["3"],
        screen: scr("MATRIX", [mat(empty(3, 3), [0, 0], { label: "MatA" })]),
        narration: "The coefficient editor opens.",
      },
      {
        keys: rowKeys("1", "1", "1"),
        screen: scr("MATRIX", [
          mat([["1", "1", "1"], ...empty(2, 3)], [1, 0], { label: "MatA" }),
        ]),
        narration: "Row 1: 1, 1, 1.",
      },
      {
        keys: rowKeys("4", "3", "−1"),
        screen: scr("MATRIX", [
          mat([["1", "1", "1"], ["4", "3", "−1"], ...empty(1, 3)], [2, 0], {
            label: "MatA",
          }),
        ]),
        narration: "Row 2: 4, 3, −1.",
      },
      {
        keys: rowKeys("3", "5", "3"),
        screen: scr("MATRIX", [
          mat(
            [
              ["1", "1", "1"],
              ["4", "3", "−1"],
              ["3", "5", "3"],
            ],
            undefined,
            { label: "MatA" }
          ),
        ]),
        narration: "Row 3: 3, 5, 3. MatA is complete.",
      },
      {
        keys: ["ac", "optn", "1"],
        screen: scr("MATRIX", [
          menu(["1:MatA", "2:MatB", "3:MatC", "4:MatD"], 0, {
            title: "Define Matrix",
          }),
        ]),
        narration: "AC, then OPTN → 1: Define Matrix, to start MatB.",
      },
      {
        keys: ["2"],
        screen: scr("MATRIX", [prompt("MatB  Number of Rows?", "Select 1~4")]),
        narration: "MatB holds the right-hand side b.",
      },
      {
        keys: ["3"],
        screen: scr("MATRIX", [prompt("MatB  Number of Columns?", "Select 1~4")]),
        narration: "Three rows, one column.",
      },
      {
        keys: ["1"],
        screen: scr("MATRIX", [mat(empty(3, 1), [0, 0], { label: "MatB" })]),
        narration: "The 3×1 editor opens. Enter b top to bottom.",
      },
      {
        keys: rowKeys("1", "6", "4"),
        screen: scr("MATRIX", [
          mat([["1"], ["6"], ["4"]], undefined, { label: "MatB" }),
        ]),
        narration: "b = (1, 6, 4)ᵀ.",
      },
      {
        keys: ["ac"],
        screen: scr("MATRIX", blank()),
        narration: "Return to the calculation screen.",
      },
      {
        keys: ["optn", "3", "xinv"],
        screen: scr("MATRIX", [text("MatA⁻¹")]),
        narration: "Recall MatA, then press x⁻¹.",
      },
      {
        keys: ["mul"],
        screen: scr("MATRIX", [text("MatA⁻¹×")]),
        narration: "Multiply by MatB on the right.",
      },
      {
        keys: ["optn", "4"],
        screen: scr("MATRIX", [text("MatA⁻¹×MatB")]),
        narration: "Recall 4: MatB.",
      },
      {
        keys: ["equals"],
        screen: scr("MATRIX", [
          matrixResult([["1"], ["0.5"], ["−0.5"]]),
          text("S⇔D for exact fractions", "muted"),
        ]),
        narration: "The decimal solution is (1, 0.5, −0.5).",
      },
      {
        keys: ["sd"],
        screen: scr("MATRIX", [
          matrixResult([["1"], ["1/2"], ["−1/2"]]),
          text("a b/c form", "muted"),
        ]),
        narration:
          "S⇔D gives (1, ½, −½)ᵀ. Pre-multiplying by A⁻¹ is the whole inverse method: A⁻¹AX = A⁻¹b, so X = A⁻¹b.",
        tip: "Check det A = 10 ≠ 0 first. Without that, A⁻¹ does not exist and the calculator returns a Math ERROR.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: "lu-doolittle",
    title: "Doolittle LU: read L and U out of elimination",
    shortTitle: "Doolittle LU",
    topic: "lu",
    method: "COMP arithmetic · verification",
    prompt: "Factor A = [[2, 1, 1], [4, 3, 3], [8, 7, 9]] as A = LU by Doolittle's method.",
    answer:
      "L = [[1, 0, 0], [2, 1, 0], [4, 3, 1]], U = [[2, 1, 1], [0, 1, 1], [0, 0, 2]], det A = 4.",
    source: "Decomposition I, slide 6 · LU from elimination",
    questionIds: ["lu-doolittle-diagonal"],
    intro:
      "The fx-991EX has no LU button. The exam trick is to let COMP mode do the multipliers and the updated entries, then use the determinant and a row check to prove A = LU. The calculator is an arithmetic assistant here, not a black box.",
    steps: [
      {
        keys: ["4", "div", "2", "equals"],
        screen: scr("COMP", [text("4÷2"), result([{ label: "", value: "2" }])]),
        narration: "l₂₁ = a₂₁ / a₁₁ = 4 / 2 = 2. That multiplier goes straight into L below the diagonal.",
        tip: "Doolittle fixes L's diagonal at 1; the pivots stay in U.",
      },
      {
        keys: ["8", "div", "2", "equals"],
        screen: scr("COMP", [text("8÷2"), result([{ label: "", value: "4" }])]),
        narration: "l₃₁ = 8 / 2 = 4.",
      },
      {
        keys: ["3", "sub", "2", "mul", "1", "equals"],
        screen: scr("COMP", [
          text("3−2×1"),
          result([{ label: "", value: "1" }]),
        ]),
        narration:
          "Update row 2: a₂₂ − l₂₁u₁₂ = 3 − 2·1 = 1. That is u₂₂, the next pivot.",
        tip: "Each updated entry is the original entry minus the multipliers already stored in L times the pivot row in U.",
      },
      {
        keys: ["3", "sub", "2", "mul", "1", "equals"],
        screen: scr("COMP", [
          text("3−2×1"),
          result([{ label: "", value: "1" }]),
        ]),
        narration: "a₂₃ − l₂₁u₁₃ = 3 − 2·1 = 1, so u₂₃ = 1.",
      },
      {
        keys: ["lparen", "7", "sub", "4", "mul", "1", "rparen", "div", "1", "equals"],
        screen: scr("COMP", [
          text("(7−4×1)÷1"),
          result([{ label: "", value: "3" }]),
        ]),
        narration:
          "l₃₂ = (a₃₂ − l₃₁u₁₂) / u₂₂ = (7 − 4·1) / 1 = 3.",
      },
      {
        keys: ["9", "sub", "4", "mul", "1", "sub", "3", "mul", "1", "equals"],
        screen: scr("COMP", [
          text("9−4×1−3×1"),
          result([{ label: "", value: "2" }]),
        ]),
        narration:
          "u₃₃ = a₃₃ − l₃₁u₁₃ − l₃₂u₂₃ = 9 − 4·1 − 3·1 = 2. U is now upper triangular.",
      },
      {
        keys: ["4", "mul", "2", "equals"],
        screen: scr("COMP", [text("4×2"), result([{ label: "", value: "8" }])]),
        narration: "Check row 3 of LU, column 1: 4·2 = 8, which is a₃₁.",
      },
      {
        keys: ["4", "mul", "1", "add", "3", "mul", "1", "equals"],
        screen: scr("COMP", [
          text("4×1+3×1"),
          result([{ label: "", value: "7" }]),
        ]),
        narration: "Column 2: 4·1 + 3·1 = 7, which is a₃₂.",
      },
      {
        keys: ["4", "mul", "1", "add", "3", "mul", "1", "add", "1", "mul", "2", "equals"],
        screen: scr("COMP", [
          text("4×1+3×1+1×2"),
          result([{ label: "", value: "9" }]),
        ]),
        narration: "Column 3: 4·1 + 3·1 + 1·2 = 9, which is a₃₃. The row check proves the factors.",
      },
      {
        keys: ["2", "mul", "1", "mul", "2", "equals"],
        screen: scr("COMP", [
          text("2×1×2"),
          result([{ label: "", value: "4" }]),
        ]),
        narration:
          "det A = det L · det U = 1 · (2·1·2) = 4. The factorisation is complete: L = [[1,0,0],[2,1,0],[4,3,1]] and U = [[2,1,1],[0,1,1],[0,0,2]].",
        tip: "The determinant product is a free check: if det A does not equal the product of U's diagonal, a multiplier is wrong.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: "lu-solve",
    title: "Forward and back substitution after LU",
    shortTitle: "LU solve",
    topic: "lu",
    method: "COMP arithmetic · Ly = b then Ux = y",
    prompt:
      "For A = [[1, −1, 3], [2, −3, 1], [3, 2, 1]] and b = (1, 3, 1)ᵀ, use LU to solve Ax = b. Enter x₁.",
    answer:
      "L = [[1,0,0],[2,1,0],[3,−5,1]], U = [[1,−1,3],[0,−1,−5],[0,0,−33]], y = (1,1,3), x = (8/11, −6/11, −1/11).",
    source: "Decomposition I, slide 9 · practice: lu-solve",
    questionIds: ["lu-multiplier", "lu-solve"],
    intro:
      "This is the full exam trick for a 3×3 LU question: compute the multipliers, forward-substitute Ly = b, then back-substitute Ux = y. Fractions are normal and exact — keep them in the calculator with S⇔D.",
    steps: [
      {
        keys: ["2", "div", "1", "equals"],
        screen: scr("COMP", [text("2÷1"), result([{ label: "", value: "2" }])]),
        narration: "l₂₁ = a₂₁/a₁₁ = 2/1 = 2.",
      },
      {
        keys: ["3", "div", "1", "equals"],
        screen: scr("COMP", [text("3÷1"), result([{ label: "", value: "3" }])]),
        narration: "l₃₁ = 3/1 = 3.",
      },
      {
        keys: ["neg", "3", "sub", "2", "mul", "neg", "1", "equals"],
        screen: scr("COMP", [
          text("(−3)−2×(−1)"),
          result([{ label: "", value: "−1" }]),
        ]),
        narration: "u₂₂ = a₂₂ − l₂₁u₁₂ = −3 − 2(−1) = −1.",
        tip: "Put every negative in brackets when you type it: (−3) − 2×(−1). The (−) key is not the subtraction key.",
      },
      {
        keys: [
          "lparen",
          "2",
          "sub",
          "3",
          "mul",
          "neg",
          "1",
          "rparen",
          "div",
          "neg",
          "1",
          "equals",
        ],
        screen: scr("COMP", [
          text("(2−3×(−1))÷(−1)"),
          result([{ label: "", value: "−5" }]),
        ]),
        narration: "l₃₂ = (a₃₂ − l₃₁u₁₂)/u₂₂ = (2 − 3(−1))/(−1) = −5.",
      },
      {
        keys: ["1", "sub", "3", "mul", "3", "sub", "neg", "5", "mul", "neg", "5", "equals"],
        screen: scr("COMP", [
          text("1−3×3−(−5)×(−5)"),
          result([{ label: "", value: "−33" }]),
        ]),
        narration: "u₃₃ = 1 − 3·3 − (−5)(−5) = −33. So U has pivots 1, −1, −33.",
      },
      {
        keys: ["3", "sub", "2", "mul", "1", "equals"],
        screen: scr("COMP", [text("3−2×1"), result([{ label: "", value: "1" }])]),
        narration: "Forward substitution: y₂ = b₂ − l₂₁y₁ = 3 − 2·1 = 1.",
      },
      {
        keys: ["1", "sub", "3", "mul", "1", "sub", "neg", "5", "mul", "1", "equals"],
        screen: scr("COMP", [
          text("1−3×1−(−5)×1"),
          result([{ label: "", value: "3" }]),
        ]),
        narration: "y₃ = b₃ − l₃₁y₁ − l₃₂y₂ = 1 − 3·1 − (−5)·1 = 3. So y = (1, 1, 3).",
      },
      {
        keys: ["3", "div", "neg", "3", "3", "equals", "sd"],
        screen: scr("COMP", [
          text("3÷(−33)"),
          result([{ label: "x₃", value: "−1/11" }]),
        ]),
        narration: "Back substitution: x₃ = y₃/u₃₃ = 3/(−33) = −1/11.",
      },
      {
        keys: [
          "lparen",
          "1",
          "sub",
          "neg",
          "5",
          "mul",
          "neg",
          "1",
          "div",
          "1",
          "1",
          "rparen",
          "div",
          "neg",
          "1",
          "equals",
        ],
        screen: scr("COMP", [
          text("(1−(−5)×(−1/11))÷(−1)"),
          result([{ label: "x₂", value: "−6/11" }]),
        ]),
        narration: "x₂ = (y₂ − u₂₃x₃)/u₂₂ = (1 − (−5)(−1/11))/(−1) = −6/11.",
      },
      {
        keys: [
          "lparen",
          "1",
          "sub",
          "neg",
          "1",
          "mul",
          "neg",
          "6",
          "div",
          "1",
          "1",
          "sub",
          "3",
          "mul",
          "neg",
          "1",
          "div",
          "1",
          "1",
          "rparen",
          "div",
          "1",
          "equals",
        ],
        screen: scr("COMP", [
          text("(1−(−1)(−6/11)−3(−1/11))÷1"),
          result([{ label: "x₁", value: "8/11" }]),
        ]),
        narration:
          "x₁ = (y₁ − u₁₂x₂ − u₁₃x₃)/u₁₁ = (1 − 6/11 + 3/11)/1 = 8/11.",
        tip: "The question asks for x₁: 8/11. Notice how the calculator's exact fractions let you keep the whole substitution exact.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: "crout-lu",
    title: "Crout's mirror image of Doolittle",
    shortTitle: "Crout LU",
    topic: "lu",
    method: "COMP arithmetic · U has the unit diagonal",
    prompt: "Factor A = [[2, 1, 1], [4, 3, 3], [8, 7, 9]] by Crout's method.",
    answer:
      "L = [[2,0,0],[4,1,0],[8,3,2]], U = [[1,1/2,1/2],[0,1,1],[0,0,1]].",
    source: "Decomposition I, slide 36 · practice: lu-crout-diagonal",
    questionIds: ["lu-crout-diagonal"],
    intro:
      "Crout swaps the convention: L carries the pivots and U has ones on its diagonal. The formulas change, but the same elimination multipliers appear — this is the trick that catches students who memorise only Doolittle.",
    steps: [
      {
        keys: ["1", "div", "2", "equals"],
        screen: scr("COMP", [text("1÷2"), result([{ label: "u₁₂", value: "1/2" }])]),
        narration: "Crout starts with u₁₂ = a₁₂/l₁₁ = 1/2, with l₁₁ = a₁₁ = 2.",
      },
      {
        keys: ["1", "div", "2", "equals"],
        screen: scr("COMP", [text("1÷2"), result([{ label: "u₁₃", value: "1/2" }])]),
        narration: "u₁₃ = a₁₃/l₁₁ = 1/2. The whole first row of U is unit-diagonal normalised.",
      },
      {
        keys: ["3", "sub", "4", "mul", "0", "dot", "5", "equals"],
        screen: scr("COMP", [
          text("3−4×0.5"),
          result([{ label: "l₂₂", value: "1" }]),
        ]),
        narration: "l₂₂ = a₂₂ − l₂₁u₁₂ = 3 − 4(½) = 1.",
      },
      {
        keys: ["lparen", "3", "sub", "4", "mul", "0", "dot", "5", "rparen", "div", "1", "equals"],
        screen: scr("COMP", [
          text("(3−4×0.5)÷1"),
          result([{ label: "u₂₃", value: "1" }]),
        ]),
        narration: "u₂₃ = (a₂₃ − l₂₁u₁₃)/l₂₂ = (3 − 4(½))/1 = 1.",
      },
      {
        keys: ["7", "sub", "8", "mul", "0", "dot", "5", "equals"],
        screen: scr("COMP", [
          text("7−8×0.5"),
          result([{ label: "l₃₂", value: "3" }]),
        ]),
        narration: "l₃₂ = a₃₂ − l₃₁u₁₂ = 7 − 8(½) = 3.",
      },
      {
        keys: ["9", "sub", "8", "mul", "0", "dot", "5", "sub", "3", "mul", "1", "equals"],
        screen: scr("COMP", [
          text("9−8×0.5−3×1"),
          result([{ label: "l₃₃", value: "2" }]),
        ]),
        narration: "l₃₃ = a₃₃ − l₃₁u₁₃ − l₃₂u₂₃ = 9 − 4 − 3 = 2.",
      },
      {
        keys: ["8", "mul", "1", "equals"],
        screen: scr("COMP", [text("8×1"), result([{ label: "", value: "8" }])]),
        narration: "Check row 3, column 1: 8·1 = 8.",
      },
      {
        keys: ["8", "mul", "0", "dot", "5", "add", "3", "mul", "1", "equals"],
        screen: scr("COMP", [
          text("8×0.5+3×1"),
          result([{ label: "", value: "7" }]),
        ]),
        narration: "Column 2: 8(½) + 3(1) = 7.",
      },
      {
        keys: ["8", "mul", "0", "dot", "5", "add", "3", "mul", "1", "add", "2", "mul", "1", "equals"],
        screen: scr("COMP", [
          text("8×0.5+3×1+2×1"),
          result([{ label: "", value: "9" }]),
        ]),
        narration: "Column 3: 4 + 3 + 2 = 9. The row check confirms A = LU.",
        tip: "Crout and Doolittle give different factors for the same A. Both satisfy A = LU; the diagonal convention tells you which one the question wants.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: "cholesky-2x2",
    title: "Cholesky in four square roots",
    shortTitle: "Cholesky 2×2",
    topic: "cholesky",
    method: "COMP arithmetic · A = RᵀR",
    prompt: "Find R with A = RᵀR for A = [[4, 2], [2, 10]].",
    answer: "R = [[2, 1], [0, 3]], with A = RᵀR.",
    source: "Decomposition II, slide 8 · practice: chol-2x2",
    questionIds: ["chol-2x2", "chol-form"],
    intro:
      "Cholesky needs symmetry and positive pivots. The calculator trick is small: root the first diagonal, divide across, then root the next pivot. Finish by checking RᵀR entry by entry.",
    steps: [
      {
        keys: ["sqrt", "4", "rparen", "equals"],
        screen: scr("COMP", [text("√4"), result([{ label: "r₁₁", value: "2" }])]),
        narration: "r₁₁ = √a₁₁ = √4 = 2.",
        tip: "Take the positive root. Cholesky is unique only when the diagonal of R is positive.",
      },
      {
        keys: ["2", "div", "2", "equals"],
        screen: scr("COMP", [text("2÷2"), result([{ label: "r₁₂", value: "1" }])]),
        narration: "r₁₂ = a₁₂/r₁₁ = 2/2 = 1.",
      },
      {
        keys: ["sqrt", "lparen", "1", "0", "sub", "1", "square", "rparen", "equals"],
        screen: scr("COMP", [
          text("√(10−1²)"),
          result([{ label: "r₂₂", value: "3" }]),
        ]),
        narration: "r₂₂ = √(a₂₂ − r₁₂²) = √(10 − 1) = 3. So R = [[2, 1], [0, 3]].",
      },
      {
        keys: ["2", "square", "equals"],
        screen: scr("COMP", [text("2²"), result([{ label: "a₁₁", value: "4" }])]),
        narration: "Check a₁₁: r₁₁² = 4.",
      },
      {
        keys: ["2", "mul", "1", "equals"],
        screen: scr("COMP", [text("2×1"), result([{ label: "a₁₂", value: "2" }])]),
        narration: "Check a₁₂: r₁₁r₁₂ = 2·1 = 2.",
      },
      {
        keys: ["1", "square", "add", "3", "square", "equals"],
        screen: scr("COMP", [
          text("1²+3²"),
          result([{ label: "a₂₂", value: "10" }]),
        ]),
        narration:
          "Check a₂₂: r₁₂² + r₂₂² = 1 + 9 = 10. RᵀR reproduces A, so the factor is correct.",
        tip: "If a square root is imaginary, the matrix is not positive definite — stop and say so instead of forcing a real factor.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: "qr-det",
    title: "A determinant from the R diagonal",
    shortTitle: "det from R",
    topic: "qr",
    method: "COMP arithmetic · |det A| = ∏|rᵢᵢ|",
    prompt:
      "A QR factorisation gives R with diagonal entries √11, √(90/11), √(9/10). Find |det A|.",
    answer: "|det A| = √11 · √(90/11) · √(9/10) = 9.",
    source: "Decomposition II, slide 28 · practice: qr-det",
    questionIds: ["qr-det"],
    intro:
      "QR hides the determinant in plain sight: det A = det Q · det R and |det Q| = 1, so |det A| is just the product of the absolute diagonal entries of R. The calculator's √ key keeps the product exact.",
    steps: [
      {
        keys: ["sqrt", "1", "1", "rparen", "equals"],
        screen: scr("COMP", [text("√11"), result([{ label: "r₁₁", value: "3.3166" }])]),
        narration: "First factor: r₁₁ = √11 ≈ 3.3166.",
      },
      {
        keys: ["sqrt", "lparen", "9", "0", "div", "1", "1", "rparen", "equals"],
        screen: scr("COMP", [
          text("√(90÷11)"),
          result([{ label: "r₂₂", value: "2.8604" }]),
        ]),
        narration: "Second factor: r₂₂ = √(90/11) ≈ 2.8604.",
      },
      {
        keys: ["sqrt", "lparen", "9", "div", "1", "0", "rparen", "equals"],
        screen: scr("COMP", [
          text("√(9÷10)"),
          result([{ label: "r₃₃", value: "0.9487" }]),
        ]),
        narration: "Third factor: r₃₃ = √(9/10) ≈ 0.9487.",
      },
      {
        keys: [
          "sqrt",
          "1",
          "1",
          "rparen",
          "mul",
          "sqrt",
          "lparen",
          "9",
          "0",
          "div",
          "1",
          "1",
          "rparen",
          "mul",
          "sqrt",
          "lparen",
          "9",
          "div",
          "1",
          "0",
          "rparen",
          "equals",
        ],
        screen: scr("COMP", [
          text("√11×√(90/11)×√(9/10)"),
          result([{ label: "|det A|", value: "9" }]),
        ]),
        narration:
          "Multiply the three roots: √11 × √(90/11) × √(9/10) = √81 = 9.",
        tip: "Do the product in one expression. Multiplying rounded decimals can give 8.999999 and cost you a mark.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: "least-squares",
    title: "Fit the Group 9 line with regression",
    shortTitle: "Least-squares line",
    topic: "least-squares",
    method: "Statistics mode · y = a + bx",
    prompt:
      "Fit y = ax + b to (−2,1), (−1,1), (0,2), (1,3), (2,4), then find R².",
    answer: "a = 0.8, b = 2.2, so y = 0.8x + 2.2; SSE = 0.40, SST = 6.8, R² = 0.9412.",
    source: "Group 9, Question 4 · practice: ls-group9-slope",
    questionIds: ["ls-group9-slope", "ls-group9-r2"],
    intro:
      "This is a genuine exam shortcut: Statistics mode fits the least-squares line directly. Watch the naming — the ClassWiz reports the intercept as a and the slope as b, the opposite of y = mx + c. You still have to compute SSE, SST and R² from the residuals for full marks.",
    steps: [
      {
        keys: ["menu", "6"],
        screen: scr("STAT", [
          menu(
            [
              "1:1-Variable",
              "2:y=a+bx",
              "3:y=a+bx+cx²",
              "4:y=a+b·ln(x)",
            ],
            1,
            { title: "Statistics · Select Type" }
          ),
        ]),
        narration: "Menu 6 is Statistics. Choose the linear regression type y = a + bx.",
      },
      {
        keys: ["2"],
        screen: scr("STAT", [
          table(["x", "y"], empty(5, 2), [0, 0], "Statistics Editor"),
        ]),
        narration: "The paired-variable editor opens with x and y columns.",
      },
      {
        keys: ["neg", "2", "equals", "neg", "1", "equals", "0", "equals", "1", "equals", "2", "equals"],
        screen: scr("STAT", [
          table(
            ["x", "y"],
            [
              ["−2", ""],
              ["−1", ""],
              ["0", ""],
              ["1", ""],
              ["2", ""],
            ],
            [5, 0],
            "Statistics Editor"
          ),
        ]),
        narration: "Enter all five x values down the first column, pressing = after each.",
      },
      {
        keys: ["right", "up", "up", "up", "up", "up"],
        screen: scr("STAT", [
          table(
            ["x", "y"],
            [
              ["−2", ""],
              ["−1", ""],
              ["0", ""],
              ["1", ""],
              ["2", ""],
            ],
            [0, 1],
            "Statistics Editor"
          ),
        ]),
        narration: "Move to the top of the y column.",
      },
      {
        keys: ["1", "equals", "1", "equals", "2", "equals", "3", "equals", "4", "equals"],
        screen: scr("STAT", [
          table(
            ["x", "y"],
            [
              ["−2", "1"],
              ["−1", "1"],
              ["0", "2"],
              ["1", "3"],
              ["2", "4"],
            ],
            [5, 1],
            "Statistics Editor"
          ),
        ]),
        narration: "Enter the five y values. The paired data is now stored.",
      },
      {
        keys: ["optn"],
        screen: scr("STAT", [
          menu(
            [
              "1:Select Type",
              "2:Editor",
              "3:1-Variable Calc",
              "4:Regression Calc",
              "5:2-Variable Calc",
            ],
            3,
            { title: "Statistics" }
          ),
        ]),
        narration: "OPTN opens the statistics commands while the editor is on screen.",
      },
      {
        keys: ["4"],
        screen: scr("STAT", [
          text("y = a + bx", "muted"),
          result([
            { label: "a", value: "2.2" },
            { label: "b", value: "0.8" },
            { label: "r", value: "0.9701" },
          ]),
        ]),
        narration:
          "Regression Calc gives a = 2.2, b = 0.8, r = 0.9701. On this calculator a is the intercept and b is the slope.",
        tip: "The slope is b = 0.8, so the line is y = 0.8x + 2.2. Writing a = 0.8 is the classic mark-losing slip.",
      },
      {
        keys: ["menu", "1"],
        screen: scr("COMP", blank()),
        narration: "Leave Statistics with MENU → 1 Calculate. R² is arithmetic, not a regression output.",
      },
      {
        keys: ["1", "sub", "0", "dot", "4", "div", "6", "dot", "8", "equals"],
        screen: scr("COMP", [
          text("1−0.4÷6.8"),
          result([{ label: "R²", value: "0.9412" }]),
        ]),
        narration:
          "Compute R² from the residuals: SSE = 0.40 and SST = 6.8, so R² = 1 − 0.40/6.8 = 0.9412.",
        tip: "Regression gives the coefficients quickly; the residual table still earns the method marks.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: "svd-values",
    title: "Singular values from a quadratic",
    shortTitle: "Singular values",
    topic: "svd",
    method: "Equation mode · characteristic polynomial",
    prompt: "What is the largest singular value of A = [[3, 0], [0, 4]]?",
    answer: "AᵀA = diag(9, 16), λ = 16, 9, so σ₁ = √16 = 4 and σ₂ = √9 = 3. The largest is 4.",
    source: "Decomposition II, slide 31 · practice: svd-values",
    questionIds: ["svd-values"],
    intro:
      "The SVD is built from the eigenvalues of AᵀA. For a 2×2 matrix you can get those eigenvalues without any eigenvector work: use trace and determinant to form λ² − (trace)λ + det = 0, then let Equation mode solve the quadratic.",
    steps: [
      {
        keys: ["3", "square", "add", "4", "square", "equals"],
        screen: scr("COMP", [
          text("3²+4²"),
          result([{ label: "trace", value: "25" }]),
        ]),
        narration:
          "For a diagonal A, AᵀA = diag(3², 4²) = diag(9, 16). Its trace is 9 + 16 = 25.",
      },
      {
        keys: ["3", "square", "mul", "4", "square", "equals"],
        screen: scr("COMP", [
          text("3²×4²"),
          result([{ label: "det", value: "144" }]),
        ]),
        narration: "The determinant of AᵀA is 9 × 16 = 144.",
      },
      {
        keys: equationMenuPath,
        screen: scr("EQN", [equationMenu()]),
        narration: "Open Equation/Func to solve λ² − 25λ + 144 = 0.",
      },
      {
        keys: ["2"],
        screen: scr("EQN", [polynomialMenu()]),
        narration: "Choose 2: Polynomial.",
      },
      {
        keys: ["2"],
        screen: scr("EQN", [
          table(["a", "b", "c"], [["0", "0", "0"]], [0, 0], "Polynomial · degree 2"),
        ]),
        narration: "Degree 2 gives three coefficients: a, b, c for aλ² + bλ + c = 0.",
      },
      {
        keys: ["1", "equals", "neg", "2", "5", "equals", "1", "4", "4", "equals"],
        screen: scr("EQN", [
          table(["a", "b", "c"], [["1", "−25", "144"]], undefined, "Polynomial · degree 2"),
        ]),
        narration: "Enter 1, −25, 144: the characteristic polynomial of AᵀA.",
      },
      {
        keys: ["equals"],
        screen: scr("EQN", [
          text("λ² − 25λ + 144 = 0", "muted"),
          result([
            { label: "λ₁", value: "16" },
            { label: "λ₂", value: "9" },
          ]),
        ]),
        narration: "The eigenvalues are 16 and 9. Singular values are their positive square roots.",
      },
      {
        keys: ["ac", "menu", "1"],
        screen: scr("COMP", blank()),
        narration: "Leave Equation mode with AC, then MENU → 1 Calculate so you can take the roots.",
      },
      {
        keys: ["sqrt", "1", "6", "rparen", "equals"],
        screen: scr("COMP", [text("√16"), result([{ label: "σ₁", value: "4" }])]),
        narration: "σ₁ = √16 = 4.",
      },
      {
        keys: ["sqrt", "9", "rparen", "equals"],
        screen: scr("COMP", [text("√9"), result([{ label: "σ₂", value: "3" }])]),
        narration:
          "σ₂ = √9 = 3. For this diagonal matrix the singular values are simply |3| and |4|, sorted in decreasing order: 4, 3.",
        tip: "For a general 2×2, compute trace and det of AᵀA the same way: λ² − (trace)λ + det = 0.",
      },
    ],
  },

  /* ------------------------------------------------------------------ */
  {
    id: "vector-dot",
    title: "Test orthogonality with the dot product",
    shortTitle: "Dot product",
    topic: "vectors",
    method: "COMP arithmetic · dot product and norm",
    prompt:
      "With u = (1, −2, 3), v = (1, 0, −1) and w = (2, 7, 4), which pair is orthogonal?",
    answer: "u · w = 2 − 14 + 12 = 0, so u and w are orthogonal. u · v = −2.",
    source: "Vectors, slide 32 · practice: vec-orthogonal",
    questionIds: ["vec-orthogonal", "vec-norm"],
    intro:
      "A dot product is one calculator line. The trick is to keep the signs inside brackets and to test every pair until you find the zero — a zero dot product is the definition of orthogonality.",
    steps: [
      {
        keys: ["1", "mul", "1", "add", "neg", "2", "mul", "0", "add", "3", "mul", "neg", "1", "equals"],
        screen: scr("COMP", [
          text("1×1+(−2)×0+3×(−1)"),
          result([{ label: "u·v", value: "−2" }]),
        ]),
        narration: "u · v = 1 + 0 − 3 = −2. Not zero, so u and v are not orthogonal.",
      },
      {
        keys: ["1", "mul", "2", "add", "neg", "2", "mul", "7", "add", "3", "mul", "4", "equals"],
        screen: scr("COMP", [
          text("1×2+(−2)×7+3×4"),
          result([{ label: "u·w", value: "0" }]),
        ]),
        narration: "u · w = 2 − 14 + 12 = 0, so u and w are orthogonal.",
        tip: "The order of the terms does not matter, but the signs do. Enter (−2) with the (−) key.",
      },
      {
        keys: ["1", "mul", "2", "add", "0", "mul", "7", "add", "neg", "1", "mul", "4", "equals"],
        screen: scr("COMP", [
          text("1×2+0×7+(−1)×4"),
          result([{ label: "v·w", value: "−2" }]),
        ]),
        narration: "v · w = 2 + 0 − 4 = −2, confirming that the only orthogonal pair is u and w.",
      },
      {
        keys: ["sqrt", "3", "square", "add", "4", "square", "rparen", "equals"],
        screen: scr("COMP", [
          text("√(3²+4²)"),
          result([{ label: "‖(3,4)‖", value: "5" }]),
        ]),
        narration:
          "The same pattern gives a norm: √(3² + 4²) = 5. For a unit vector, divide each component by that norm.",
        tip: "Use brackets around the whole sum under the root. √3² + 4² would only root the 3.",
      },
    ],
  },
];

export const CALC_TRICK_TOPICS: CalcTrickTopic[] = [
  "systems",
  "determinants",
  "inverse",
  "lu",
  "cholesky",
  "qr",
  "svd",
  "least-squares",
  "vectors",
];

export function findTrick(id: string): CalcTrick | undefined {
  return CALC_TRICKS.find((trick) => trick.id === id);
}

export function tricksForTopic(topic: CalcTrickTopic): CalcTrick[] {
  return CALC_TRICKS.filter((trick) => trick.topic === topic);
}
