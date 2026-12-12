import { describe, expect, it } from "vitest";
import { det, identity, inverse, matMul, matParse, rank, solveUnique } from "@/lib/linearAlgebra/matrix";
import { detByExpansion, detSteps, gaussianSteps, inverseSteps, rrefSteps } from "@/lib/linearAlgebra/elimination";
import { cholesky, leastSquaresLine, multiply, qr, qrSolve, svd, thomas, transpose } from "@/lib/linearAlgebra/numeric";
import { choleskySteps, luCrout, luDoolittle, plu, qrSteps } from "@/lib/linearAlgebra/decomposition";
import { add, div, fmt, mul, parseRat, rat, sub } from "@/lib/linearAlgebra/rational";
import { angleDeg, dot, norm, orthogonal, vectorProjection } from "@/lib/linearAlgebra/vectors";

const M = (rows: string[][]) => {
  const parsed = matParse(rows);
  if (!parsed) throw new Error("bad fixture");
  return parsed;
};

const close = (a: number, b: number, tol = 1e-6) => expect(Math.abs(a - b)).toBeLessThan(tol);

describe("rational arithmetic", () => {
  it("parses integers, fractions and decimals", () => {
    expect(fmt(parseRat("3")!)).toBe("3");
    expect(fmt(parseRat("-6/4")!)).toBe("-3/2");
    expect(fmt(parseRat("0.75")!)).toBe("3/4");
    expect(parseRat("1/0")).toBeNull();
    expect(parseRat("√2")).toBeNull();
  });
  it("adds, subtracts, multiplies and divides exactly", () => {
    const a = rat(1, 3);
    const b = rat(1, 6);
    expect(fmt(add(a, b))).toBe("1/2");
    expect(fmt(sub(a, b))).toBe("1/6");
    expect(fmt(mul(a, b))).toBe("1/18");
    expect(fmt(div(a, b))).toBe("2");
  });
});

describe("systems, determinants and inverses", () => {
  const A = M([
    ["1", "1", "1"],
    ["4", "3", "-1"],
    ["3", "5", "3"],
  ]);
  const b = M([["1"], ["6"], ["4"]]).map((r) => r[0]);

  it("solves the lecture system exactly", () => {
    expect(solveUnique(A, b)!.map(fmt)).toEqual(["1", "1/2", "-1/2"]);
  });

  it("computes the lecture determinant both ways", () => {
    expect(fmt(det(A))).toBe("10");
    expect(fmt(detByExpansion(A))).toBe("10");
  });

  it("finds the lecture inverse", () => {
    const inv = inverse(A)!;
    expect(inv.map((r) => r.map(fmt))).toEqual([
      ["7/5", "1/5", "-2/5"],
      ["-3/2", "0", "1/2"],
      ["11/10", "-1/5", "-1/10"],
    ]);
    expect(matMul(inv, A).map((r) => r.map(fmt))).toEqual([
      ["1", "0", "0"],
      ["0", "1", "0"],
      ["0", "0", "1"],
    ]);
  });

  it("produces step frames for Gaussian, Gauss-Jordan, inverse and determinant", () => {
    expect(gaussianSteps(A, b).steps.length).toBeGreaterThan(3);
    expect(rrefSteps(A, b).answer).toContain("x1 = 1");
    expect(inverseSteps(A).answer).toContain("A⁻¹");
    expect(detSteps(A).answer).toBe("det(A) = 10");
  });

  it("handles singular and 4×4 homogeneous systems", () => {
    const singular = M([
      ["1", "2"],
      ["2", "4"],
    ]);
    expect(det(singular).n).toBe(0);
    expect(inverse(singular)).toBeNull();

    const H = M([
      ["-3", "1", "1", "1"],
      ["1", "-3", "1", "1"],
      ["1", "1", "-3", "1"],
      ["1", "1", "1", "-3"],
    ]);
    expect(det(H).n).toBe(0);
    expect(rank(H)).toBe(3);
  });

  it("solves the 4×4 decomposition exercise", () => {
    const K = M([
      ["2", "1", "1", "1"],
      ["4", "0", "2", "1"],
      ["3", "2", "2", "0"],
      ["1", "3", "2", "6"],
    ]);
    const rhs = M([["2"], ["3"], ["-1"], ["2"]]).map((r) => r[0]);
    const x = solveUnique(K, rhs)!;
    const check = K.map((row) => row.reduce((s, a, j) => add(s, mul(a, x[j])), rat(0)));
    expect(check.map(fmt)).toEqual(rhs.map(fmt));
    expect(inverse(K)).not.toBeNull();
  });
});

describe("LU, Crout and partial pivoting", () => {
  it("matches the slide Doolittle factors", () => {
    const A = M([
      ["1", "-1", "3"],
      ["2", "-3", "1"],
      ["3", "2", "1"],
    ]);
    const { L, U } = luDoolittle(A);
    expect(L.map((r) => r.map(fmt))).toEqual([
      ["1", "0", "0"],
      ["2", "1", "0"],
      ["3", "-5", "1"],
    ]);
    expect(U.map((r) => r.map(fmt))).toEqual([
      ["1", "-1", "3"],
      ["0", "-1", "-5"],
      ["0", "0", "-33"],
    ]);
  });

  it("matches the slide Crout factors and solves the system", () => {
    const A = M([
      ["1", "1", "1"],
      ["2", "-1", "-1"],
      ["1", "-1", "1"],
    ]);
    const b = M([["3"], ["3"], ["9"]]).map((r) => r[0]);
    const { L, U, answer } = luCrout(A, b);
    expect(L.map((r) => r.map(fmt))).toEqual([
      ["1", "0", "0"],
      ["2", "-3", "0"],
      ["1", "-2", "2"],
    ]);
    expect(U.map((r) => r.map(fmt))).toEqual([
      ["1", "1", "1"],
      ["0", "1", "1"],
      ["0", "0", "1"],
    ]);
    expect(answer).toBe("x1 = 2, x2 = -3, x3 = 4");
  });

  it("pivots when the first pivot is zero", () => {
    const A = M([
      ["0", "2", "1"],
      ["1", "1", "1"],
      ["2", "1", "3"],
    ]);
    const { P, L, U } = plu(A);
    expect(matMul(matMul(P, A), identity(3)).map((r) => r.map(fmt))).toEqual(matMul(P, A).map((r) => r.map(fmt)));
    expect(matMul(L, U).map((r) => r.map(fmt))).toEqual(matMul(P, A).map((r) => r.map(fmt)));
  });
});

describe("Cholesky", () => {
  it("recovers the Group 9 factor R0", () => {
    const A = M([
      ["4", "2", "4"],
      ["2", "10", "5"],
      ["4", "5", "9"],
    ]);
    const { R } = cholesky(A.map((r) => r.map((x) => x.n / x.d)));
    expect(R.map((r) => r.map((x) => Number(x.toFixed(8))))).toEqual([
      [2, 1, 2],
      [0, 3, 1],
      [0, 0, 2],
    ]);
  });

  it("solves the slide system", () => {
    const A = M([
      ["25", "15", "-5"],
      ["15", "18", "0"],
      ["-5", "0", "11"],
    ]);
    const b = M([["35"], ["33"], ["6"]]).map((r) => r[0]);
    const result = choleskySteps(A, b);
    expect(result.answer).toBe("x1 = 1, x2 = 1, x3 = 1");
  });

  it("rejects a matrix that is not positive definite", () => {
    const bad = M([
      ["1", "2"],
      ["2", "1"],
    ]).map((r) => r.map((x) => x.n / x.d));
    expect(() => cholesky(bad)).toThrow(/not positive definite/);
  });
});

describe("QR and least squares", () => {
  it("orthonormalises the lecture matrix", () => {
    const A = M([
      ["1", "3", "3"],
      ["-1", "1", "2"],
      ["3", "4", "5"],
    ]);
    const { Q, R } = qr(A.map((r) => r.map((x) => x.n / x.d)));
    const qtq = multiply(transpose(Q), Q);
    qtq.forEach((row, i) => row.forEach((x, j) => close(x, i === j ? 1 : 0, 1e-8)));
    expect(Q[0][0]).toBeCloseTo(0.301511, 5);
    expect(R[0][0]).toBeCloseTo(Math.sqrt(11), 5);
  });

  it("solves a square system and derives |det A|", () => {
    const A = [
      [1, 3, 3],
      [-1, 1, 2],
      [3, 4, 5],
    ];
    const solved = qrSolve(A, [1, 0, 4]);
    solved.x.forEach((x, i) => close(x, [1, -1, 1][i], 1e-8));
    const { R } = qr(A);
    close(Math.abs(R[0][0] * R[1][1] * R[2][2]), 9, 1e-6);
  });

  it("recovers the Group 9 least-squares line", () => {
    const fit = leastSquaresLine([
      [-2, 1],
      [-1, 1],
      [0, 2],
      [1, 3],
      [2, 4],
    ]);
    close(fit.slope, 0.8);
    close(fit.intercept, 2.2);
    close(fit.r2, 0.941176, 1e-5);
    fit.residuals.forEach((r, i) => close(r, [0.4, -0.4, -0.2, 0, 0.2][i]));
    expect(qrSteps(M([["1", "3"], ["-1", "1"], ["3", "4"]])).steps.length).toBeGreaterThan(2);
  });

  it("fits the lecture exercise", () => {
    const fit = leastSquaresLine([
      [1, 2],
      [2, 3],
      [3, 5],
      [4, 4],
      [5, 6],
    ]);
    close(fit.slope, 0.9);
    close(fit.intercept, 1.3);
  });
});

describe("SVD, Thomas and vectors", () => {
  it("handles a diagonal matrix", () => {
    const A = [
      [3, 0],
      [0, 4],
    ];
    const { U, S, Vt, rank: r } = svd(A);
    expect(S[0]).toBeCloseTo(4);
    expect(S[1]).toBeCloseTo(3);
    expect(r).toBe(2);
    const reconstructed = multiply(U, multiply([[S[0], 0], [0, S[1]]], Vt));
    reconstructed.forEach((row, i) => row.forEach((x, j) => close(x, A[i][j], 1e-8)));
  });

  it("solves a tridiagonal system by the Thomas algorithm", () => {
    const x = thomas([-1, -1], [2, 2, 2], [-1, -1], [1, 0, 1]);
    x.forEach((v, i) => close(v, [1, 1, 1][i]));
  });

  it("does vector projection and angles", () => {
    const v = [3, 4];
    const u = [1, 0];
    expect(vectorProjection(v, u)).toEqual([3, 0]);
    close(norm(v), 5);
    close(dot(v, u), 3);
    close(angleDeg([1, 0], [0, 1]), 90);
    expect(orthogonal([1, -2, 3], [2, 7, 4])).toBe(true);
    close(norm([6, -1, -2]), Math.sqrt(41));
  });
});
