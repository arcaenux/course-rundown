import { add, div, fmt, isZero, mul, neg, ONE, parseRat, rat, sub, ZERO, type Rat } from "./rational";
import type { Cell } from "./types";

export type RatMatrix = Rat[][];

export function zeros(rows: number, cols: number): RatMatrix {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ ...ZERO })));
}

export function identity(n: number): RatMatrix {
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? { ...ONE } : { ...ZERO }))
  );
}

export function clone(A: RatMatrix): RatMatrix {
  return A.map((row) => row.map((x) => ({ ...x })));
}

export function matParse(rows: string[][]): RatMatrix | null {
  if (rows.length === 0 || rows.some((r) => r.length !== rows[0].length)) return null;
  const out: RatMatrix = [];
  for (const row of rows) {
    const parsed: Rat[] = [];
    for (const cell of row) {
      const value = parseRat(cell);
      if (!value) return null;
      parsed.push(value);
    }
    out.push(parsed);
  }
  return out;
}

export function vecParse(values: string[]): Rat[] | null {
  const out: Rat[] = [];
  for (const value of values) {
    const parsed = parseRat(value);
    if (!parsed) return null;
    out.push(parsed);
  }
  return out;
}

export function matNumbers(A: RatMatrix): number[][] {
  return A.map((row) => row.map((x) => x.n / x.d));
}

export function fmtMat(A: RatMatrix): string[][] {
  return A.map((row) => row.map(fmt));
}

export function fmtVec(v: Rat[]): string[] {
  return v.map(fmt);
}

export function matAdd(A: RatMatrix, B: RatMatrix): RatMatrix {
  return A.map((row, i) => row.map((x, j) => add(x, B[i][j])));
}

export function matSub(A: RatMatrix, B: RatMatrix): RatMatrix {
  return A.map((row, i) => row.map((x, j) => sub(x, B[i][j])));
}

export function matScale(A: RatMatrix, k: Rat): RatMatrix {
  return A.map((row) => row.map((x) => mul(x, k)));
}

export function matMul(A: RatMatrix, B: RatMatrix): RatMatrix {
  const m = A.length;
  const p = A[0]?.length ?? 0;
  const n = B[0]?.length ?? 0;
  const out = zeros(m, n);
  for (let i = 0; i < m; i++)
    for (let j = 0; j < n; j++) {
      let sum = ZERO;
      for (let k = 0; k < p; k++) sum = add(sum, mul(A[i][k], B[k][j]));
      out[i][j] = sum;
    }
  return out;
}

export function matTranspose(A: RatMatrix): RatMatrix {
  const m = A.length;
  const n = A[0]?.length ?? 0;
  return Array.from({ length: n }, (_, j) => Array.from({ length: m }, (_, i) => ({ ...A[i][j] })));
}

export function matVec(A: RatMatrix, x: Rat[]): Rat[] {
  return A.map((row) => row.reduce((sum, a, j) => add(sum, mul(a, x[j])), ZERO));
}

export function matEquals(A: RatMatrix, B: RatMatrix): boolean {
  return (
    A.length === B.length &&
    A.every((row, i) => row.length === B[i].length && row.every((x, j) => x.n === B[i][j].n && x.d === B[i][j].d))
  );
}

/** Exact determinant by fraction-free Gaussian elimination. */
export function det(A: RatMatrix): Rat {
  const n = A.length;
  if (n === 0 || A.some((r) => r.length !== n)) throw new Error("Determinant needs a square matrix");
  const M = clone(A);
  let sign = 1;
  for (let k = 0; k < n; k++) {
    let pivot = k;
    while (pivot < n && isZero(M[pivot][k])) pivot++;
    if (pivot === n) return ZERO;
    if (pivot !== k) {
      [M[k], M[pivot]] = [M[pivot], M[k]];
      sign = -sign;
    }
    const p = M[k][k];
    for (let i = k + 1; i < n; i++) {
      const factor = div(M[i][k], p);
      for (let j = k; j < n; j++) M[i][j] = sub(M[i][j], mul(factor, M[k][j]));
    }
  }
  let out = rat(sign);
  for (let i = 0; i < n; i++) out = mul(out, M[i][i]);
  return out;
}

/** Reduced row-echelon form of an augmented matrix. */
export function rref(augmented: RatMatrix): RatMatrix {
  const M = clone(augmented);
  const rows = M.length;
  const cols = M[0]?.length ?? 0;
  let row = 0;
  for (let col = 0; col < cols && row < rows; col++) {
    let pivot = row;
    while (pivot < rows && isZero(M[pivot][col])) pivot++;
    if (pivot === rows) continue;
    if (pivot !== row) [M[row], M[pivot]] = [M[pivot], M[row]];
    const p = M[row][col];
    if (p.n !== 1 || p.d !== 1) {
      for (let j = col; j < cols; j++) M[row][j] = div(M[row][j], p);
    }
    for (let i = 0; i < rows; i++) {
      if (i === row || isZero(M[i][col])) continue;
      const factor = M[i][col];
      for (let j = col; j < cols; j++) M[i][j] = sub(M[i][j], mul(factor, M[row][j]));
    }
    row++;
  }
  return M;
}

/** Rank of the coefficient portion of a matrix. */
export function rank(A: RatMatrix): number {
  if (A.length === 0) return 0;
  const R = rref(A);
  let count = 0;
  for (const row of R) if (row.some((x) => !isZero(x))) count++;
  return count;
}

/** Inverse by Gauss-Jordan on [A | I]. Returns null for singular matrices. */
export function inverse(A: RatMatrix): RatMatrix | null {
  const n = A.length;
  if (n === 0 || A.some((row) => row.length !== n)) return null;
  const aug = A.map((row, i) => [...row.map((x) => ({ ...x })), ...identity(n)[i]]);
  const R = rref(aug);
  for (let i = 0; i < n; i++) if (!R[i][i] || R[i][i].n !== 1 || R[i][i].d !== 1) return null;
  return R.map((row) => row.slice(n));
}

/** Solves Ax = b exactly. Returns null when there is no unique solution. */
export function solveUnique(A: RatMatrix, b: Rat[]): Rat[] | null {
  const n = A.length;
  if (n === 0 || A.some((row) => row.length !== n) || b.length !== n) return null;
  const aug = A.map((row, i) => [...row.map((x) => ({ ...x })), { ...b[i] }]);
  const R = rref(aug);
  const out: Rat[] = [];
  for (let i = 0; i < n; i++) {
    if (R[i][i].n !== 1 || R[i][i].d !== 1) return null;
    const value = R[i][n];
    for (let j = 0; j < n; j++) if (j !== i && !isZero(R[i][j])) return null;
    out.push(value);
  }
  return out;
}

/** Human-readable solution such as "x1 = 1, x2 = 1/2, x3 = −1/2". */
export function solutionText(x: Rat[] | null): string {
  if (!x) return "No unique solution";
  return x.map((v, i) => `x${i + 1} = ${fmt(v)}`).join(", ");
}

export function vecNumbers(v: Rat[]): number[] {
  return v.map((x) => x.n / x.d);
}

export function matToCells(A: RatMatrix): Cell[][] {
  return A.map((row) => row.map(fmt));
}

export function vecToCells(v: Rat[]): Cell[] {
  return v.map(fmt);
}

/** Row picture of an augmented system, for display. */
export function augmented(A: RatMatrix, b: Rat[]): RatMatrix {
  return A.map((row, i) => [...row, { ...b[i] }]);
}

/** Extracts the coefficient columns and right-hand side from an augmented matrix. */
export function splitAugmented(aug: RatMatrix): { A: RatMatrix; b: Rat[] } {
  return {
    A: aug.map((row) => row.slice(0, -1)),
    b: aug.map((row) => row[row.length - 1]),
  };
}

export const NEG_ONE = neg(ONE);
