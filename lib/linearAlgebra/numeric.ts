export type NumMatrix = number[][];

export const EPS = 1e-9;

export function zeros(rows: number, cols: number): NumMatrix {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => 0));
}

export function identity(n: number): NumMatrix {
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
}

export function transpose(A: NumMatrix): NumMatrix {
  const m = A.length;
  const n = A[0]?.length ?? 0;
  return Array.from({ length: n }, (_, j) => Array.from({ length: m }, (_, i) => A[i][j]));
}

export function multiply(A: NumMatrix, B: NumMatrix): NumMatrix {
  const m = A.length;
  const p = A[0]?.length ?? 0;
  const n = B[0]?.length ?? 0;
  const out = zeros(m, n);
  for (let i = 0; i < m; i++)
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let k = 0; k < p; k++) s += A[i][k] * B[k][j];
      out[i][j] = s;
    }
  return out;
}

export function matVec(A: NumMatrix, x: number[]): number[] {
  return A.map((row) => row.reduce((s, a, j) => s + a * x[j], 0));
}

export function maxAbs(A: NumMatrix): number {
  return A.reduce((m, row) => Math.max(m, ...row.map(Math.abs)), 0);
}

export function isSquare(A: NumMatrix): boolean {
  return A.length > 0 && A.every((row) => row.length === A.length);
}

export function norm(v: number[]): number {
  return Math.sqrt(v.reduce((s, x) => s + x * x, 0));
}

export function dot(a: number[], b: number[]): number {
  return a.reduce((s, x, i) => s + x * (b[i] ?? 0), 0);
}

export function column(A: NumMatrix, j: number): number[] {
  return A.map((row) => row[j]);
}

export function forwardSub(L: NumMatrix, b: number[]): number[] {
  const n = L.length;
  const y = new Array(n).fill(0);
  for (let i = 0; i < n; i++) {
    let s = b[i];
    for (let j = 0; j < i; j++) s -= L[i][j] * y[j];
    if (Math.abs(L[i][i]) < EPS) throw new Error("Zero on the diagonal during forward substitution");
    y[i] = s / L[i][i];
  }
  return y;
}

export function backSub(U: NumMatrix, y: number[]): number[] {
  const n = U.length;
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = y[i];
    for (let j = i + 1; j < n; j++) s -= U[i][j] * x[j];
    if (Math.abs(U[i][i]) < EPS) throw new Error("Zero on the diagonal during back substitution");
    x[i] = s / U[i][i];
  }
  return x;
}

export function isSymmetric(A: NumMatrix, tol = 1e-8): boolean {
  if (!isSquare(A)) return false;
  for (let i = 0; i < A.length; i++)
    for (let j = 0; j < i; j++) if (Math.abs(A[i][j] - A[j][i]) > tol) return false;
  return true;
}

export type CholeskyResult = {
  L: NumMatrix;
  R: NumMatrix;
  /** Upper-triangular factor written row by row as it is found. */
  partials: NumMatrix[];
  pivots: number[];
};

/** Cholesky A = L Lᵀ = Rᵀ R. Throws with a teaching message if A is not SPD. */
export function cholesky(A: NumMatrix): CholeskyResult {
  if (!isSquare(A)) throw new Error("Cholesky needs a square matrix.");
  if (!isSymmetric(A)) throw new Error("A must be symmetric: Aᵀ ≠ A.");
  const n = A.length;
  const L = zeros(n, n);
  const partials: NumMatrix[] = [];
  const pivots: number[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = A[i][j];
      for (let k = 0; k < j; k++) sum -= L[i][k] * L[j][k];
      if (i === j) {
        pivots.push(sum);
        if (sum <= EPS) {
          throw new Error(
            `The pivot for row ${i + 1} is ${sum.toFixed(4)}. A Cholesky factor with real entries needs every pivot to be positive; this matrix is not positive definite.`
          );
        }
        L[i][j] = Math.sqrt(sum);
      } else {
        if (Math.abs(L[j][j]) < EPS) throw new Error("Zero pivot in the Cholesky factor.");
        L[i][j] = sum / L[j][j];
      }
      partials.push(L.map((row) => row.slice()));
    }
  }
  return { L, R: transpose(L), partials, pivots };
}

export type QRResult = {
  Q: NumMatrix;
  R: NumMatrix;
  /** u_j, r_ij values recorded while Gram–Schmidt runs. */
  frames: { j: number; u: number[]; r: number[]; norm: number; q: number[] }[];
};

/** Modified Gram–Schmidt QR for an m×n matrix with full column rank. */
export function qr(A: NumMatrix): QRResult {
  const m = A.length;
  const n = A[0]?.length ?? 0;
  if (m < n) throw new Error("This QR routine needs at least as many rows as columns.");
  const Q = zeros(m, n);
  const R = zeros(n, n);
  const frames: QRResult["frames"] = [];
  for (let j = 0; j < n; j++) {
    let v = column(A, j);
    const r = new Array(n).fill(0);
    for (let i = 0; i < j; i++) {
      r[i] = dot(column(Q, i), v);
      v = v.map((x, k) => x - r[i] * Q[k][i]);
    }
    const nv = norm(v);
    if (nv < 1e-8) throw new Error("The columns are linearly dependent, so a full QR factor does not exist.");
    r[j] = nv;
    for (let i = 0; i <= j; i++) R[i][j] = r[i];
    const q = v.map((x) => x / nv);
    for (let i = 0; i < m; i++) Q[i][j] = q[i];
    frames.push({ j, u: v, r, norm: nv, q });
  }
  return { Q, R, frames };
}

export function qrSolve(A: NumMatrix, b: number[]): { x: number[]; Q: NumMatrix; R: NumMatrix; qtb: number[] } {
  const { Q, R } = qr(A);
  const qtb = Q[0].map((_, j) => Q.reduce((s, row, i) => s + row[j] * b[i], 0));
  return { x: backSub(R, qtb), Q, R, qtb };
}

export type SVDResult = {
  U: NumMatrix;
  S: number[];
  Vt: NumMatrix;
  rank: number;
};

/** One-sided Jacobi SVD, accurate enough for the teaching examples in this course. */
export function svd(A: NumMatrix): SVDResult {
  let B = A.map((row) => row.slice());
  const m = B.length;
  const n = B[0]?.length ?? 0;
  let transposed = false;
  if (m < n) {
    B = transpose(B);
    transposed = true;
  }
  const rows = B.length;
  const cols = B[0]?.length ?? 0;
  const V = identity(cols);
  for (let sweep = 0; sweep < 80; sweep++) {
    let off = 0;
    for (let p = 0; p < cols - 1; p++)
      for (let q = p + 1; q < cols; q++) {
        const bp = column(B, p);
        const bq = column(B, q);
        const alpha = dot(bp, bp);
        const beta = dot(bq, bq);
        const gamma = dot(bp, bq);
        off = Math.max(off, Math.abs(gamma) / Math.sqrt(alpha * beta + 1e-30));
        if (Math.abs(gamma) < 1e-12 * Math.sqrt(alpha * beta + 1e-30)) continue;
        const zeta = (beta - alpha) / (2 * gamma);
        const t = Math.sign(zeta || 1) / (Math.abs(zeta) + Math.sqrt(1 + zeta * zeta));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = c * t;
        for (let i = 0; i < rows; i++) {
          const x = B[i][p];
          const y = B[i][q];
          B[i][p] = c * x - s * y;
          B[i][q] = s * x + c * y;
        }
        for (let i = 0; i < cols; i++) {
          const x = V[i][p];
          const y = V[i][q];
          V[i][p] = c * x - s * y;
          V[i][q] = s * x + c * y;
        }
      }
    if (off < 1e-13) break;
  }
  const order = Array.from({ length: cols }, (_, j) => j).sort((a, b) => norm(column(B, b)) - norm(column(B, a)));
  const S = order.map((j) => norm(column(B, j)));
  let U = zeros(rows, cols);
  for (let k = 0; k < cols; k++) {
    const j = order[k];
    const sigma = S[k];
    const v = column(B, j);
    for (let i = 0; i < rows; i++) U[i][k] = sigma < 1e-10 ? 0 : v[i] / sigma;
  }
  const Vt = transpose(order.map((j) => column(V, j)));
  if (transposed) {
    const oldU = U;
    U = Vt;
    // The left/right factors swap when the original matrix was wide.
    return { U: transpose(Vt), S, Vt: transpose(oldU), rank: S.filter((s) => s > 1e-8).length };
  }
  return { U, S, Vt, rank: S.filter((s) => s > 1e-8).length };
}

export type Fit = {
  slope: number;
  intercept: number;
  predicted: number[];
  residuals: number[];
  sse: number;
  sst: number;
  r2: number;
  M: NumMatrix;
  y: number[];
  p: number[];
};

export function leastSquaresLine(points: [number, number][]): Fit {
  const M = points.map(([x]) => [x, 1]);
  const y = points.map(([, v]) => v);
  const { x: p } = qrSolve(M, y);
  const predicted = points.map(([x]) => p[0] * x + p[1]);
  const residuals = points.map(([, v], i) => v - predicted[i]);
  const sse = residuals.reduce((s, r) => s + r * r, 0);
  const mean = y.reduce((s, v) => s + v, 0) / y.length;
  const sst = y.reduce((s, v) => s + (v - mean) ** 2, 0);
  return { slope: p[0], intercept: p[1], predicted, residuals, sse, sst, r2: sst === 0 ? 1 : 1 - sse / sst, M, y, p };
}

/** Solves a tridiagonal system by the Thomas algorithm. */
export function thomas(lower: number[], diag: number[], upper: number[], d: number[]): number[] {
  const n = diag.length;
  const c = [...upper];
  const dd = [...d];
  const b = [...diag];
  for (let i = 1; i < n; i++) {
    const w = lower[i - 1] / b[i - 1];
    b[i] -= w * c[i - 1];
    dd[i] -= w * dd[i - 1];
  }
  const x = new Array(n).fill(0);
  x[n - 1] = dd[n - 1] / b[n - 1];
  for (let i = n - 2; i >= 0; i--) x[i] = (dd[i] - c[i] * x[i + 1]) / b[i];
  return x;
}
