import {
  augmented,
  clone,
  det,
  identity,
  inverse,
  matToCells,
  solutionText,
  solveUnique,
  splitAugmented,
} from "./matrix";
import { add, div, fmt, isZero, mul, sub, ZERO, type Rat } from "./rational";
import type { RatMatrix } from "./matrix";
import type { MethodResult, Step } from "./types";

function cellMatrix(A: RatMatrix) {
  return matToCells(A);
}

function pivotRow(M: RatMatrix, startRow: number, col: number): number {
  for (let i = startRow; i < M.length; i++) if (!isZero(M[i][col])) return i;
  return -1;
}

function zeroRow(M: RatMatrix, row: number): boolean {
  return M[row].slice(0, -1).every(isZero);
}

/** Gaussian elimination to row-echelon form, with a frame for every row operation. */
export function gaussianSteps(A: RatMatrix, b: Rat[]): MethodResult {
  const M = augmented(A, b);
  const rows = M.length;
  const cols = M[0].length;
  const steps: Step[] = [
    {
      title: "Write the augmented matrix",
      detail: "The coefficients of each equation become a row; the constants go in the last column.",
      main: cellMatrix(M),
    },
  ];
  let row = 0;
  const pivots: number[] = [];
  for (let col = 0; col < cols - 1 && row < rows; col++) {
    const p = pivotRow(M, row, col);
    if (p === -1) continue;
    if (p !== row) {
      [M[row], M[p]] = [M[p], M[row]];
      steps.push({
        title: `Swap row ${row + 1} and row ${p + 1}`,
        detail: "A row swap changes the order of the equations, not the solution set.",
        equation: `R${row + 1} ↔ R${p + 1}`,
        main: cellMatrix(M),
        highlightRows: [row, p],
      });
    }
    pivots.push(col);
    for (let i = row + 1; i < rows; i++) {
      if (isZero(M[i][col])) continue;
      const factor = div(M[i][col], M[row][col]);
      for (let j = col; j < cols; j++) M[i][j] = sub(M[i][j], mul(factor, M[row][j]));
      steps.push({
        title: `Clear column ${col + 1}, row ${i + 1}`,
        detail: `Subtract ${fmt(factor)} times the pivot row from row ${i + 1}. The entry below the pivot becomes zero.`,
        equation: `R${i + 1} ← R${i + 1} − (${fmt(factor)})R${row + 1}`,
        main: cellMatrix(M),
        highlightRows: [row, i],
      });
    }
    row++;
  }

  const inconsistent = M.some((r, i) => zeroRow(M, i) && !isZero(r[cols - 1]));
  let answer: string;
  if (inconsistent) {
    answer = "Inconsistent: a row says 0 = a nonzero number, so there is no solution.";
  } else {
    const { A: C, b: d } = splitAugmented(M);
    const x = solveUnique(C, d);
    if (x) {
      answer = solutionText(x);
      for (let i = rows - 1; i >= 0; i--) {
        const lead = M[i].findIndex((v, j) => j < cols - 1 && !isZero(v));
        if (lead === -1) continue;
        const rhs = M[i][cols - 1];
        const known = M[i].slice(lead + 1, cols - 1);
        const tail = known.length ? " (using values already found)" : "";
        steps.push({
          title: `Back-substitute row ${i + 1}`,
          detail: `Solve the row for x${lead + 1}${tail}.`,
          equation: `${fmt(M[i][lead])}x${lead + 1} = ${fmt(rhs)}${known.length ? " − known terms" : ""}  ⇒  x${lead + 1} = ${fmt(x[lead])}`,
          main: cellMatrix(M),
          highlightRows: [i],
        });
      }
    } else {
      answer = "Infinitely many solutions: the system has free variables.";
    }
  }
  steps.push({
    title: "Read the answer",
    detail: answer,
    main: cellMatrix(M),
  });
  return { steps, answer };
}

/** Gauss-Jordan elimination all the way to reduced row-echelon form. */
export function rrefSteps(A: RatMatrix, b: Rat[]): MethodResult {
  const M = augmented(A, b);
  const rows = M.length;
  const cols = M[0].length;
  const steps: Step[] = [
    {
      title: "Write the augmented matrix",
      detail: "Gauss-Jordan clears both below and above each pivot, so no back-substitution is needed.",
      main: cellMatrix(M),
    },
  ];
  let row = 0;
  const pivots: number[] = [];
  for (let col = 0; col < cols - 1 && row < rows; col++) {
    const p = pivotRow(M, row, col);
    if (p === -1) continue;
    if (p !== row) {
      [M[row], M[p]] = [M[p], M[row]];
      steps.push({
        title: `Swap row ${row + 1} and row ${p + 1}`,
        detail: "Bring a nonzero entry into the pivot position.",
        equation: `R${row + 1} ↔ R${p + 1}`,
        main: cellMatrix(M),
        highlightRows: [row, p],
      });
    }
    if (M[row][col].n !== 1 || M[row][col].d !== 1) {
      const pv = M[row][col];
      for (let j = col; j < cols; j++) M[row][j] = div(M[row][j], pv);
      steps.push({
        title: `Make the pivot 1`,
        detail: `Divide the whole of row ${row + 1} by ${fmt(pv)}.`,
        equation: `R${row + 1} ← R${row + 1} / (${fmt(pv)})`,
        main: cellMatrix(M),
        highlightRows: [row],
      });
    }
    for (let i = 0; i < rows; i++) {
      if (i === row || isZero(M[i][col])) continue;
      const factor = M[i][col];
      for (let j = col; j < cols; j++) M[i][j] = sub(M[i][j], mul(factor, M[row][j]));
      steps.push({
        title: `Clear column ${col + 1} in row ${i + 1}`,
        detail: `Use the pivot to make this entry zero.`,
        equation: `R${i + 1} ← R${i + 1} − (${fmt(factor)})R${row + 1}`,
        main: cellMatrix(M),
        highlightRows: [row, i],
      });
    }
    pivots.push(col);
    row++;
  }

  const inconsistent = M.some((r, i) => zeroRow(M, i) && !isZero(r[cols - 1]));
  const rhs = M.map((r) => r[cols - 1]);
  const coeff = M.map((r) => r.slice(0, cols - 1));
  let answer: string;
  if (inconsistent) answer = "Inconsistent: no solution.";
  else {
    const x = solveUnique(coeff, rhs);
    answer = x ? solutionText(x) : "Infinitely many solutions (free variables remain).";
  }
  steps.push({
    title: "Reduced row-echelon form",
    detail: answer,
    main: cellMatrix(M),
  });
  return { steps, answer };
}

/** Determinant by Gaussian elimination, showing the effect of each row operation. */
export function detSteps(A: RatMatrix): MethodResult {
  const n = A.length;
  if (n === 0 || A.some((r) => r.length !== n)) {
    return { steps: [], answer: "The determinant needs a square matrix." };
  }
  const M = clone(A);
  const steps: Step[] = [
    {
      title: "Expand by row operations",
      detail: "Adding a multiple of one row to another does not change the determinant. A row swap multiplies it by −1.",
      main: cellMatrix(M),
    },
  ];
  let sign = 1;
  for (let k = 0; k < n; k++) {
    let pivot = k;
    while (pivot < n && isZero(M[pivot][k])) pivot++;
    if (pivot === n) {
      steps.push({
        title: "A zero pivot column",
        detail: `Column ${k + 1} has no nonzero entry at or below the diagonal, so the determinant is 0.`,
        main: cellMatrix(M),
      });
      return { steps, answer: "det(A) = 0" };
    }
    if (pivot !== k) {
      [M[k], M[pivot]] = [M[pivot], M[k]];
      sign = -sign;
      steps.push({
        title: `Swap rows ${k + 1} and ${pivot + 1}`,
        detail: "The swap flips the sign of the determinant.",
        equation: `R${k + 1} ↔ R${pivot + 1}`,
        main: cellMatrix(M),
        highlightRows: [k, pivot],
      });
    }
    for (let i = k + 1; i < n; i++) {
      if (isZero(M[i][k])) continue;
      const factor = div(M[i][k], M[k][k]);
      for (let j = k; j < n; j++) M[i][j] = sub(M[i][j], mul(factor, M[k][j]));
      steps.push({
        title: `Eliminate row ${i + 1}`,
        detail: "A row replacement leaves the determinant unchanged.",
        equation: `R${i + 1} ← R${i + 1} − (${fmt(factor)})R${k + 1}`,
        main: cellMatrix(M),
        highlightRows: [k, i],
      });
    }
  }
  let product = ratSign(sign);
  for (let i = 0; i < n; i++) product = mul(product, M[i][i]);
  const value = det(A);
  steps.push({
    title: "Multiply the diagonal",
    detail: `The matrix is now triangular. Multiply the diagonal entries${sign === -1 ? ", then apply the sign from the row swap" : ""}.`,
    equation: `det(A) = ${sign === -1 ? "−" : ""}(${M.map((_, i) => fmt(M[i][i])).join(")(")}) = ${fmt(value)}`,
    main: cellMatrix(M),
  });
  return { steps, answer: `det(A) = ${fmt(value)}` };
}

function ratSign(s: number): Rat {
  return { n: s, d: 1 };
}

/** Inverse by Gauss-Jordan on [A | I]. */
export function inverseSteps(A: RatMatrix): MethodResult {
  const n = A.length;
  if (n === 0 || A.some((r) => r.length !== n)) {
    return { steps: [], answer: "The inverse needs a square matrix." };
  }
  const steps: Step[] = [
    {
      title: "Adjoin the identity matrix",
      detail: "Row operations applied to A are also applied to I. When the left half becomes I, the right half is A⁻¹.",
      main: cellMatrix(A.map((row, i) => [...row.map((x) => ({ ...x })), ...identity(n)[i]])),
    },
  ];
  const aug = A.map((row, i) => [...row.map((x) => ({ ...x })), ...identity(n)[i]]);
  const rows = n;
  const cols = 2 * n;
  let row = 0;
  for (let col = 0; col < n && row < rows; col++) {
    const p = pivotRow(aug, row, col);
    if (p === -1) continue;
    if (p !== row) {
      [aug[row], aug[p]] = [aug[p], aug[row]];
      steps.push({
        title: `Swap rows ${row + 1} and ${p + 1}`,
        detail: "Move a nonzero pivot into place (also swap the identity columns).",
        equation: `R${row + 1} ↔ R${p + 1}`,
        main: cellMatrix(aug),
        highlightRows: [row, p],
      });
    }
    if (aug[row][col].n !== 1 || aug[row][col].d !== 1) {
      const pv = aug[row][col];
      for (let j = 0; j < cols; j++) aug[row][j] = div(aug[row][j], pv);
      steps.push({
        title: "Scale the pivot row",
        detail: "Make the pivot equal to 1.",
        equation: `R${row + 1} ← R${row + 1} / (${fmt(pv)})`,
        main: cellMatrix(aug),
        highlightRows: [row],
      });
    }
    for (let i = 0; i < rows; i++) {
      if (i === row || isZero(aug[i][col])) continue;
      const factor = aug[i][col];
      for (let j = 0; j < cols; j++) aug[i][j] = sub(aug[i][j], mul(factor, aug[row][j]));
      steps.push({
        title: `Clear row ${i + 1}`,
        detail: "Eliminate above and below the pivot.",
        equation: `R${i + 1} ← R${i + 1} − (${fmt(factor)})R${row + 1}`,
        main: cellMatrix(aug),
        highlightRows: [row, i],
      });
    }
    row++;
  }
  const inv = inverse(A);
  steps.push({
    title: inv ? "Read the inverse" : "No inverse",
    detail: inv ? "The left half is I, so the right half is A⁻¹." : "The left half could not become I: A is singular.",
    main: cellMatrix(aug),
    matrices: inv ? [{ label: "A⁻¹", rows: cellMatrix(inv) }] : undefined,
  });
  return { steps, answer: inv ? "A⁻¹ is shown on the right" : "A is singular, so A⁻¹ does not exist." };
}

/** Cofactor expansion, used as an independent check on the elimination determinant. */
export function detByExpansion(A: RatMatrix): Rat {
  const n = A.length;
  if (n === 1) return A[0][0];
  if (n === 2) return sub(mul(A[0][0], A[1][1]), mul(A[0][1], A[1][0]));
  let total = ZERO;
  for (let j = 0; j < n; j++) {
    if (A[0][j].n === 0) continue;
    const minor = A.slice(1).map((row) => row.filter((_, c) => c !== j));
    const term = mul(A[0][j], detByExpansion(minor));
    total = j % 2 === 0 ? add(total, term) : sub(total, term);
  }
  return total;
}
