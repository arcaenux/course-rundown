// Exact rational arithmetic for the linear-algebra labs.
// Course examples use small integers and fractions, so a number-based
// numerator/denominator pair is enough and keeps matrix code readable.

export type Rat = { n: number; d: number };

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a || 1;
}

/** Builds a reduced fraction. Throws on a zero denominator or non-integers. */
export function rat(n: number, d = 1): Rat {
  if (!Number.isFinite(n) || !Number.isFinite(d)) throw new Error("Not a finite number");
  if (!Number.isInteger(n) || !Number.isInteger(d)) throw new Error("Fractions need integer parts");
  if (d === 0) throw new Error("Division by zero");
  if (d < 0) {
    n = -n;
    d = -d;
  }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}

export const ZERO: Rat = { n: 0, d: 1 };
export const ONE: Rat = { n: 1, d: 1 };

/** Parses "3", "-2", "7/4", "0.75" or "-1.25". Returns null for anything else. */
export function parseRat(raw: string): Rat | null {
  const s = raw.trim().replace(/\s+/g, "").replace(/^\+/, "");
  if (!s) return null;
  if (/^-?\d+\/-?\d+$/.test(s)) {
    const [a, b] = s.split("/");
    const num = Number(a);
    const den = Number(b);
    if (!Number.isInteger(num) || !Number.isInteger(den) || den === 0) return null;
    return rat(num, den);
  }
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s);
  if (!m) return null;
  const sign = m[1] === "-" ? -1 : 1;
  const whole = Number(m[2]);
  const frac = m[3] ?? "";
  if (frac.length > 9) return null;
  const den = 10 ** frac.length;
  return rat(sign * (whole * den + (frac ? Number(frac) : 0)), den);
}

export function toNumber(r: Rat): number {
  return r.n / r.d;
}

export function isZero(r: Rat): boolean {
  return r.n === 0;
}

export function eq(a: Rat, b: Rat): boolean {
  return a.n === b.n && a.d === b.d;
}

export function add(a: Rat, b: Rat): Rat {
  return rat(a.n * b.d + b.n * a.d, a.d * b.d);
}
export function sub(a: Rat, b: Rat): Rat {
  return rat(a.n * b.d - b.n * a.d, a.d * b.d);
}
export function mul(a: Rat, b: Rat): Rat {
  return rat(a.n * b.n, a.d * b.d);
}
export function div(a: Rat, b: Rat): Rat {
  if (b.n === 0) throw new Error("Division by zero");
  return rat(a.n * b.d, a.d * b.n);
}
export function neg(a: Rat): Rat {
  return { n: -a.n, d: a.d };
}
export function abs(a: Rat): Rat {
  return a.n < 0 ? neg(a) : a;
}
export function sign(a: Rat): number {
  return Math.sign(a.n);
}

/** Formats a fraction for display: integers as "3", others as "7/4". */
export function fmt(r: Rat): string {
  return r.d === 1 ? String(r.n) : `${r.n}/${r.d}`;
}

/** Formats a decimal or integer to a fixed number of decimals, trimming zeros. */
export function fmtNum(x: number, digits = 4): string {
  if (!Number.isFinite(x)) return "—";
  if (Math.abs(x) < 1e-10) return "0";
  const s = x.toFixed(digits).replace(/\.?0+$/, "");
  return s === "-0" ? "0" : s;
}

/** A nicely spaced decimal for prose, e.g. 0.3015. */
export function fmtLong(x: number, digits = 4): string {
  if (!Number.isFinite(x)) return "—";
  return x.toFixed(digits);
}
