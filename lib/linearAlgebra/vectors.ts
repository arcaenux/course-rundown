import { fmtNum } from "./rational";

export type Vec = number[];

export function add(a: Vec, b: Vec): Vec {
  return a.map((x, i) => x + b[i]);
}
export function sub(a: Vec, b: Vec): Vec {
  return a.map((x, i) => x - b[i]);
}
export function scale(k: number, a: Vec): Vec {
  return a.map((x) => k * x);
}
export function dot(a: Vec, b: Vec): number {
  return a.reduce((s, x, i) => s + x * b[i], 0);
}
export function norm(a: Vec): number {
  return Math.sqrt(dot(a, a));
}
export function normalize(a: Vec): Vec {
  const n = norm(a);
  if (n === 0) throw new Error("The zero vector has no direction.");
  return a.map((x) => x / n);
}
export function angleDeg(a: Vec, b: Vec): number {
  const denom = norm(a) * norm(b);
  if (denom === 0) return NaN;
  const c = Math.min(1, Math.max(-1, dot(a, b) / denom));
  return (Math.acos(c) * 180) / Math.PI;
}
export function orthogonal(a: Vec, b: Vec, tol = 1e-10): boolean {
  return Math.abs(dot(a, b)) < tol;
}
export function scalarProjection(v: Vec, u: Vec): number {
  return dot(v, u) / norm(u);
}
export function vectorProjection(v: Vec, u: Vec): Vec {
  return scale(dot(v, u) / dot(u, u), u);
}
export function distance(a: Vec, b: Vec): number {
  return norm(sub(a, b));
}
export function parallel(a: Vec, b: Vec, tol = 1e-8): boolean {
  const cross = [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const na = norm(a);
  const nb = norm(b);
  return norm(cross) <= tol * na * nb && na > 0 && nb > 0;
}
export function cross(a: Vec, b: Vec): Vec {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
export function fmtVec(v: Vec): string {
  return `(${v.map((x) => fmtNum(x, 3)).join(", ")})`;
}
