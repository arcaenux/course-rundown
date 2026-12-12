import {
  clone,
  fmtMat,
  identity,
  matMul,
  matNumbers,
  solutionText,
  splitAugmented,
  vecNumbers,
  zeros,
} from "./matrix";
import type { RatMatrix } from "./matrix";
import { backSub, cholesky, forwardSub, leastSquaresLine, qr, qrSolve, svd, transpose, type NumMatrix } from "./numeric";
import { add, div, fmt, fmtNum, mul, sub, isZero as isZeroRat, ZERO, type Rat } from "./rational";
import type { MethodResult, Step } from "./types";

function numCells(A: NumMatrix): string[][] {
  return A.map((row) => row.map((x) => fmtNum(x)));
}

function vecCells(v: number[]): string[] {
  return v.map((x) => fmtNum(x));
}

function ratForward(L: RatMatrix, b: Rat[]): Rat[] {
  const n = L.length;
  const y: Rat[] = [];
  for (let i = 0; i < n; i++) {
    let s = b[i];
    for (let j = 0; j < i; j++) s = sub(s, mul(L[i][j], y[j]));
    if (isZeroRat(L[i][i])) throw new Error("Zero pivot in forward substitution");
    y.push(div(s, L[i][i]));
  }
  return y;
}

function ratBack(U: RatMatrix, y: Rat[]): Rat[] {
  const n = U.length;
  const x: Rat[] = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = y[i];
    for (let j = i + 1; j < n; j++) s = sub(s, mul(U[i][j], x[j]));
    if (isZeroRat(U[i][i])) throw new Error("Zero pivot in back substitution");
    x[i] = div(s, U[i][i]);
  }
  return x;
}

function luSolveSteps(L: RatMatrix, U: RatMatrix, b: Rat[], label: string): Step[] {
  const steps: Step[] = [];
  const y = ratForward(L, b);
  steps.push({
    title: "Forward substitution: solve Ly = b",
    detail: "The first unknown is immediate; each later row uses the values already found.",
    matrices: [
      { label: "L", rows: fmtMat(L) },
      { label: "y", rows: y.map((v) => [fmt(v)]) },
    ],
    equation: y.map((v, i) => `y${i + 1} = ${fmt(v)}`).join(", "),
  });
  const x = ratBack(U, y);
  steps.push({
    title: "Back substitution: solve Ux = y",
    detail: "Start from the last row and work upwards.",
    matrices: [
      { label: "U", rows: fmtMat(U) },
      { label: "x", rows: x.map((v) => [fmt(v)]) },
    ],
    equation: solutionText(x),
    note: `${label} solution: ${solutionText(x)}`,
  });
  return steps;
}

export type LUResult = { L: RatMatrix; U: RatMatrix; steps: Step[]; answer: string };

/** Doolittle LU: unit lower-triangular L and upper-triangular U, no pivoting. */
export function luDoolittle(A: RatMatrix, b?: Rat[]): LUResult {
  const n = A.length;
  if (n === 0 || A.some((row) => row.length !== n)) throw new Error("LU needs a square matrix.");
  const L = zeros(n, n);
  const U = zeros(n, n);
  for (let i = 0; i < n; i++) L[i][i] = { n: 1, d: 1 };
  const steps: Step[] = [
    {
      title: "Set up the Doolittle form",
      detail: "L has ones on its diagonal; U is upper triangular. Equate the entries of LU with A.",
      matrices: [
        { label: "L (start)", rows: fmtMat(L) },
        { label: "U (start)", rows: fmtMat(U) },
      ],
    },
  ];
  for (let k = 0; k < n; k++) {
    for (let j = k; j < n; j++) {
      let s = A[k][j];
      for (let t = 0; t < k; t++) s = sub(s, mul(L[k][t], U[t][j]));
      U[k][j] = s;
    }
    if (isZeroRat(U[k][k])) {
      throw new Error(
        `The pivot u${k + 1}${k + 1} is zero. Plain Doolittle fails here; use partial pivoting (PA = LU).`
      );
    }
    for (let i = k + 1; i < n; i++) {
      let s = A[i][k];
      for (let t = 0; t < k; t++) s = sub(s, mul(L[i][t], U[t][k]));
      L[i][k] = div(s, U[k][k]);
    }
    steps.push({
      title: `Find row ${k + 1} of U and column ${k + 1} of L`,
      detail: `Use u${k + 1}${k + 1} = ${fmt(U[k][k])} as the pivot. Each multiplier is a remaining entry of A divided by that pivot.`,
      matrices: [
        { label: "L", rows: fmtMat(L) },
        { label: "U", rows: fmtMat(U) },
      ],
      highlightRows: [k],
    });
  }
  const product = matMul(L, U);
  const ok = product.every((row, i) => row.every((x, j) => x.n === A[i][j].n && x.d === A[i][j].d));
  const stepsOut = [...steps];
  if (b) stepsOut.push(...luSolveSteps(L, U, b, "Doolittle"));
  stepsOut.push({
    title: ok ? "Check: LU = A" : "Check the factorisation",
    detail: ok ? "Multiplying L by U reproduces A." : "The factors do not reproduce A; check the arithmetic.",
    matrices: [
      { label: "L", rows: fmtMat(L) },
      { label: "U", rows: fmtMat(U) },
    ],
  });
  return { L, U, steps: stepsOut, answer: b ? solutionText(ratBack(U, ratForward(L, b))) : "A = LU" };
}

/** Crout LU: lower-triangular L and unit upper-triangular U. */
export function luCrout(A: RatMatrix, b?: Rat[]): LUResult {
  const n = A.length;
  if (n === 0 || A.some((row) => row.length !== n)) throw new Error("LU needs a square matrix.");
  const L = zeros(n, n);
  const U = zeros(n, n);
  for (let i = 0; i < n; i++) U[i][i] = { n: 1, d: 1 };
  const steps: Step[] = [
    {
      title: "Set up the Crout form",
      detail: "Crout is the mirror image of Doolittle: U has ones on its diagonal, and L carries the pivots.",
      matrices: [
        { label: "L (start)", rows: fmtMat(L) },
        { label: "U (start)", rows: fmtMat(U) },
      ],
    },
  ];
  for (let k = 0; k < n; k++) {
    for (let i = k; i < n; i++) {
      let s = A[i][k];
      for (let t = 0; t < k; t++) s = sub(s, mul(L[i][t], U[t][k]));
      L[i][k] = s;
    }
    if (isZeroRat(L[k][k])) {
      throw new Error(`The Crout pivot l${k + 1}${k + 1} is zero. Use partial pivoting or another method.`);
    }
    for (let j = k + 1; j < n; j++) {
      let s = A[k][j];
      for (let t = 0; t < k; t++) s = sub(s, mul(L[k][t], U[t][j]));
      U[k][j] = div(s, L[k][k]);
    }
    steps.push({
      title: `Find column ${k + 1} of L and row ${k + 1} of U`,
      detail: `The Crout pivot is l${k + 1}${k + 1} = ${fmt(L[k][k])}.`,
      matrices: [
        { label: "L", rows: fmtMat(L) },
        { label: "U", rows: fmtMat(U) },
      ],
      highlightRows: [k],
    });
  }
  const stepsOut = [...steps];
  if (b) stepsOut.push(...luSolveSteps(L, U, b, "Crout"));
  stepsOut.push({
    title: "Crout factors",
    detail: "A = LU, with U unit upper triangular.",
    matrices: [
      { label: "L", rows: fmtMat(L) },
      { label: "U", rows: fmtMat(U) },
    ],
  });
  return { L, U, steps: stepsOut, answer: b ? solutionText(ratBack(U, ratForward(L, b))) : "A = LU" };
}

export type PLUResult = { P: RatMatrix; L: RatMatrix; U: RatMatrix; steps: Step[]; answer: string; b?: Rat[] };

/** Gaussian elimination with partial pivoting: PA = LU. */
export function plu(A: RatMatrix, b?: Rat[]): PLUResult {
  const n = A.length;
  if (n === 0 || A.some((row) => row.length !== n)) throw new Error("LU needs a square matrix.");
  const M = clone(A);
  const P = identity(n);
  const L = identity(n);
  const steps: Step[] = [
    {
      title: "Start with P = I and L = I",
      detail: "Partial pivoting chooses the largest available entry in the column (in absolute value) as the pivot.",
      matrices: [
        { label: "A", rows: fmtMat(M) },
        { label: "P", rows: fmtMat(P) },
      ],
    },
  ];
  for (let k = 0; k < n; k++) {
    let pivot = k;
    for (let i = k + 1; i < n; i++) {
      if (Math.abs(M[i][k].n / M[i][k].d) > Math.abs(M[pivot][k].n / M[pivot][k].d)) pivot = i;
    }
    if (isZeroRat(M[pivot][k])) {
      throw new Error(`Column ${k + 1} is entirely zero below the diagonal, so A is singular.`);
    }
    if (pivot !== k) {
      [M[k], M[pivot]] = [M[pivot], M[k]];
      [P[k], P[pivot]] = [P[pivot], P[k]];
      for (let j = 0; j < k; j++) [L[k][j], L[pivot][j]] = [L[pivot][j], L[k][j]];
      steps.push({
        title: `Pivot: swap rows ${k + 1} and ${pivot + 1}`,
        detail: "The largest-magnitude entry moves into the pivot position. Swap the same rows of P, and the already-computed multipliers in L.",
        equation: `R${k + 1} ↔ R${pivot + 1}`,
        matrices: [
          { label: "Pivoted A", rows: fmtMat(M) },
          { label: "P", rows: fmtMat(P) },
        ],
        highlightRows: [k, pivot],
      });
    }
    for (let i = k + 1; i < n; i++) {
      if (isZeroRat(M[i][k])) continue;
      const factor = div(M[i][k], M[k][k]);
      L[i][k] = factor;
      for (let j = k; j < n; j++) M[i][j] = sub(M[i][j], mul(factor, M[k][j]));
      steps.push({
        title: `Eliminate row ${i + 1}`,
        detail: `The multiplier ${fmt(factor)} is stored in L.`,
        equation: `R${i + 1} ← R${i + 1} − (${fmt(factor)})R${k + 1}`,
        matrices: [
          { label: "Working matrix", rows: fmtMat(M) },
          { label: "L", rows: fmtMat(L) },
        ],
        highlightRows: [k, i],
      });
    }
  }
  const U = M.map((row, i) => row.map((x, j) => (j >= i ? x : { n: 0, d: 1 })));
  const stepsOut = [...steps];
  const pb = b ? P.map((row) => row.reduce((s, x, j) => add(s, mul(x, b[j])), ZERO)) : undefined;
  if (b && pb) {
    stepsOut.push({
      title: "Permute b",
      detail: "PA = LU, so solve LUx = Pb.",
      matrices: [{ label: "Pb", rows: pb.map((v) => [fmt(v)]) }],
      equation: pb.map((v, i) => `(Pb)${i + 1} = ${fmt(v)}`).join(", "),
    });
    stepsOut.push(...luSolveSteps(L, U, pb, "PLU"));
  }
  stepsOut.push({
    title: "PA = LU",
    detail: "Check by multiplying P, L and U.",
    matrices: [
      { label: "P", rows: fmtMat(P) },
      { label: "L", rows: fmtMat(L) },
      { label: "U", rows: fmtMat(U) },
    ],
  });
  return {
    P,
    L,
    U,
    steps: stepsOut,
    answer: b && pb ? solutionText(ratBack(U, ratForward(L, pb))) : "PA = LU",
    b,
  };
}

/** Cholesky with a frame for every entry of R. */
export function choleskySteps(A: RatMatrix, b?: Rat[]): MethodResult {
  let result;
  try {
    result = cholesky(matNumbers(A));
  } catch (error) {
    return { steps: [], answer: error instanceof Error ? error.message : "Cholesky failed." };
  }
  const { R, partials, pivots } = result;
  const n = A.length;
  const steps: Step[] = [
    {
      title: "Check symmetry and set up R",
      detail: "Cholesky needs A = Aᵀ and all pivots positive. We find an upper-triangular R with A = RᵀR.",
      main: fmtMat(A),
    },
  ];
  let idx = 0;
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      const partial = transpose(partials[idx]);
      idx++;
      let detail: string;
      if (i === j) {
        const sum = pivots[i];
        detail = `r${i + 1}${i + 1} = √(a${i + 1}${i + 1} − Σ rₖ${i + 1}²) = √${fmtNum(sum)} = ${fmtNum(R[i][i])}. The pivot must be positive.`;
      } else {
        detail = `r${i + 1}${j + 1} = (a${i + 1}${j + 1} − Σ rₖ${i + 1}rₖ${j + 1}) / r${i + 1}${i + 1} = ${fmtNum(R[i][j])}.`;
      }
      steps.push({
        title: i === j ? `Diagonal entry r${i + 1}${i + 1}` : `Off-diagonal entry r${i + 1}${j + 1}`,
        detail,
        main: numCells(partial),
        highlightRows: [i],
      });
    }
  }
  const stepsOut = [...steps, {
    title: "The Cholesky factor",
    detail: "R is upper triangular, so Rᵀ is lower triangular. Multiplying RᵀR returns A.",
    matrices: [
      { label: "R", rows: numCells(R) },
      { label: "Rᵀ", rows: numCells(transpose(R)) },
    ],
  }];
  let answer = "A = RᵀR";
  if (b) {
    const bn = vecNumbers(b);
    const y = forwardSub(transpose(R), bn);
    const x = backSub(R, y);
    stepsOut.push({
      title: "Solve Rᵀy = b, then Rx = y",
      detail: "Two triangular solves, just like LU. The first is forward substitution on Rᵀ.",
      matrices: [
        { label: "y", rows: vecCells(y).map((v) => [v]) },
        { label: "x", rows: vecCells(x).map((v) => [v]) },
      ],
      equation: x.map((v, i) => `x${i + 1} = ${fmtNum(v)}`).join(", "),
    });
    answer = x.map((v, i) => `x${i + 1} = ${fmtNum(v)}`).join(", ");
  }
  return { steps: stepsOut, answer };
}

/** QR by modified Gram–Schmidt, with the r_ij values shown at each column. */
export function qrSteps(A: RatMatrix, b?: Rat[]): MethodResult {
  let result;
  try {
    result = qr(matNumbers(A));
  } catch (error) {
    return { steps: [], answer: error instanceof Error ? error.message : "QR failed." };
  }
  const { Q, R, frames } = result;
  const n = A[0].length;
  const steps: Step[] = [
    {
      title: "Set up Gram–Schmidt",
      detail: "The columns of A are v₁, …, vₙ. We build orthonormal vectors e₁, …, eₙ; their coefficients become the upper-triangular R.",
      main: fmtMat(A),
    },
  ];
  for (const frame of frames) {
    const j = frame.j;
    const partialQ = Q.map((row) => row.map((x, col) => (col <= j ? fmtNum(x) : "")));
    const partialR = R.map((row, i) => row.map((x, col) => (col <= j && i <= col ? fmtNum(x) : "")));
    const coeffs = frame.r
      .slice(0, j)
      .map((v, i) => `r${i + 1}${j + 1} = e${i + 1}ᵀv${j + 1} = ${fmtNum(v)}`)
      .join("; ");
    steps.push({
      title: `Orthonormalise column ${j + 1}`,
      detail: `${coeffs ? coeffs + ". " : ""}Subtract the projections, then divide by the remaining length r${j + 1}${j + 1} = ${fmtNum(frame.norm)}.`,
      matrices: [
        { label: "Q (columns found)", rows: partialQ },
        { label: "R (entries found)", rows: partialR },
        { label: "u" + (j + 1), rows: frame.u.map((v) => [fmtNum(v)]) },
      ],
      equation: `e${j + 1} = u${j + 1} / ${fmtNum(frame.norm)}`,
    });
  }
  const stepsOut = [...steps, {
    title: "A = QR",
    detail: "Q has orthonormal columns and R is upper triangular.",
    matrices: [
      { label: "Q", rows: numCells(Q) },
      { label: "R", rows: numCells(R) },
    ],
  }];
  let answer = "A = QR";
  if (b) {
    try {
      const solved = qrSolve(matNumbers(A), vecNumbers(b));
      stepsOut.push({
        title: "Solve Rx = Qᵀb",
        detail: "Because QᵀQ = I, multiplying Ax = b by Qᵀ leaves an upper-triangular system.",
        matrices: [
          { label: "Qᵀb", rows: vecCells(solved.qtb).map((v) => [v]) },
          { label: "x", rows: vecCells(solved.x).map((v) => [v]) },
        ],
        equation: solved.x.map((v, i) => `x${i + 1} = ${fmtNum(v)}`).join(", "),
      });
      answer = solved.x.map((v, i) => `x${i + 1} = ${fmtNum(v)}`).join(", ");
    } catch {
      answer = "A is rank deficient; this square QR solve fails.";
    }
  }
  if (n === A.length) {
    const detAbs = R.reduce((p, row, i) => p * Math.abs(row[i]), 1);
    stepsOut.push({
      title: "Determinant from R",
      detail: "|det A| = |det Q| |det R| = |r₁₁r₂₂…rₙₙ| because |det Q| = 1.",
      equation: `|det A| = ${fmtNum(detAbs)}`,
    });
  }
  return { steps: stepsOut, answer };
}

export function leastSquaresSteps(points: [number, number][]): MethodResult & { fit: ReturnType<typeof leastSquaresLine> } {
  if (points.length < 2) {
    return {
      steps: [],
      answer: "Add at least two points.",
      fit: leastSquaresLine([[...points[0]], [points[0][0] + 1, points[0][1]]]),
    };
  }
  const fit = leastSquaresLine(points);
  const { Q, R } = qr(fit.M);
  const qtb = Q[0].map((_, j) => Q.reduce((s, row, i) => s + row[j] * fit.y[i], 0));
  const steps: Step[] = [
    {
      title: "Build the overdetermined system",
      detail: "For y = ax + b, each point gives one row [xᵢ 1]·[a b]ᵀ = yᵢ. With more than two points the system usually has no exact solution.",
      matrices: [
        { label: "M", rows: numCells(fit.M) },
        { label: "y", rows: fit.y.map((v) => [fmtNum(v)]) },
      ],
    },
    {
      title: "Factor M = QR",
      detail: "Gram–Schmidt gives an orthonormal basis for the columns of M.",
      matrices: [
        { label: "Q", rows: numCells(Q) },
        { label: "R", rows: numCells(R) },
      ],
    },
    {
      title: "Solve Rp = Qᵀy",
      detail: "This is the normal-equation solution written in a numerically stable way.",
      equation: `Qᵀy = (${qtb.map((v) => fmtNum(v)).join(", ")})ᵀ`,
      matrices: [{ label: "p = (a, b)", rows: fit.p.map((v) => [fmtNum(v)]) }],
    },
    {
      title: "Read the line and the fit",
      detail: `SSE = ${fmtNum(fit.sse)}, SST = ${fmtNum(fit.sst)}, so R² = 1 − SSE/SST = ${fmtNum(fit.r2)}.`,
      equation: `y = ${fmtNum(fit.slope)}x + ${fmtNum(fit.intercept)}`,
      note: `Residuals: ${fit.residuals.map((r) => fmtNum(r)).join(", ")}`,
    },
  ];
  return { steps, answer: `y = ${fmtNum(fit.slope)}x + ${fmtNum(fit.intercept)}`, fit };
}

export function svdSteps(A: RatMatrix): MethodResult {
  const { U, S, Vt, rank } = svd(matNumbers(A));
  const steps: Step[] = [
    {
      title: "Compute AᵀA",
      detail: "The right singular vectors are the eigenvectors of AᵀA; the singular values are the square roots of its eigenvalues.",
      matrices: [{ label: "A", rows: fmtMat(A) }],
    },
    {
      title: "Singular values",
      detail: `There are ${S.length} singular values. Their squares are the eigenvalues of AᵀA. The rank is the number of nonzero singular values.`,
      equation: `σ = (${S.map((s) => fmtNum(s)).join(", ")})`,
      matrices: [
        { label: "Σ", rows: S.map((s, i) => S.map((_, j) => (i === j ? fmtNum(s) : "0"))) },
      ],
    },
    {
      title: "A = UΣVᵀ",
      detail: `The matrix has rank ${rank}. Dropping small singular values gives a low-rank approximation.`,
      matrices: [
        { label: "U", rows: numCells(U) },
        { label: "Vᵀ", rows: numCells(Vt) },
      ],
    },
  ];
  const cond = S[S.length - 1] > 1e-12 ? S[0] / S[S.length - 1] : Infinity;
  return {
    steps,
    answer: `σ = (${S.map((s) => fmtNum(s)).join(", ")}), rank ${rank}, condition number ${Number.isFinite(cond) ? fmtNum(cond) : "∞"}`,
    data: { U, S, Vt, rank },
  };
}

/** Convenience for labs: solve by LU only when the factorisation exists. */
export function luMethod(A: RatMatrix, b: Rat[] | undefined, kind: "doolittle" | "crout" | "plu"): MethodResult {
  if (kind === "doolittle") {
    const r = luDoolittle(A, b);
    return { steps: r.steps, answer: r.answer };
  }
  if (kind === "crout") {
    const r = luCrout(A, b);
    return { steps: r.steps, answer: r.answer };
  }
  const r = plu(A, b);
  return { steps: r.steps, answer: r.answer };
}

/** Exposed so the lessons can display the permutation vector P b. */
export function permute(P: RatMatrix, b: Rat[]): Rat[] {
  return P.map((row) => row.reduce((s, x, j) => add(s, mul(x, b[j])), ZERO));
}

/** Access to the coefficient matrix and RHS of an augmented display. */
export function split(A: RatMatrix) {
  return splitAugmented(A);
}

/** Quick check used in tests. */
export function luProduct(L: RatMatrix, U: RatMatrix): RatMatrix {
  return matMul(L, U);
}

export function upperOf(M: RatMatrix): RatMatrix {
  return M.map((row, i) => row.map((x, j) => (j >= i ? x : { ...ZERO })));
}

export function lowerOf(M: RatMatrix): RatMatrix {
  return M.map((row, i) => row.map((x, j) => (j <= i ? x : { ...ZERO })));
}
