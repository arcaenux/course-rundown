import { describe, expect, it } from "vitest";
import { START_DEPARTMENTS, START_EMPLOYEES, checkInsert, deleteDepartment } from "@/lib/database/constraints";
import { databaseMidsemQuestions, isBlankCorrect } from "@/lib/database/midsemQuestions";
import { ER_DIAGRAMS } from "@/lib/database/erDiagrams";

describe("constraint lab rules", () => {
  const ok = { ssn: "453453453", name: "Joyce", salary: "25000", dno: 5 };
  it("accepts a valid row and names each violation", () => {
    expect(checkInsert(ok, START_EMPLOYEES, START_DEPARTMENTS)).toBeNull();
    expect(checkInsert({ ...ok, ssn: null }, START_EMPLOYEES, START_DEPARTMENTS)?.kind).toBe("entity");
    expect(checkInsert({ ...ok, ssn: "123456789" }, START_EMPLOYEES, START_DEPARTMENTS)?.kind).toBe("key");
    expect(checkInsert({ ...ok, dno: 7 }, START_EMPLOYEES, START_DEPARTMENTS)?.kind).toBe("referential");
    expect(checkInsert({ ...ok, salary: "high" }, START_EMPLOYEES, START_DEPARTMENTS)?.kind).toBe("domain");
    expect(checkInsert({ ...ok, dno: null }, START_EMPLOYEES, START_DEPARTMENTS)).toBeNull();
  });
  it("follows RESTRICT, CASCADE and SET NULL", () => {
    expect(deleteDepartment(5, "restrict", START_EMPLOYEES, START_DEPARTMENTS).ok).toBe(false);
    const c = deleteDepartment(5, "cascade", START_EMPLOYEES, START_DEPARTMENTS);
    expect(c.ok && c.employees).toHaveLength(2);
    const n = deleteDepartment(5, "set-null", START_EMPLOYEES, START_DEPARTMENTS);
    expect(n.ok && n.employees.filter((e) => e.dno === null)).toHaveLength(2);
  });
});

describe("database midsem bank", () => {
  it("has unique ids and accepts its own model answers", () => {
    const ids = databaseMidsemQuestions.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const q of databaseMidsemQuestions) {
      expect(q.prompt).toContain("____");
      for (const a of q.answers) expect(isBlankCorrect(q, a)).toBe(true);
    }
  });
  it("is forgiving about case, spaces and hyphens but not wrong answers", () => {
    const q = databaseMidsemQuestions.find((x) => x.answers.includes("ad hoc"))!;
    expect(isBlankCorrect(q, "  Ad-Hoc ")).toBe(true);
    expect(isBlankCorrect(q, "random")).toBe(false);
    expect(isBlankCorrect(q, "")).toBe(false);
  });
});

describe("ER diagrams", () => {
  it("only link and parent to nodes that exist", () => {
    for (const d of Object.values(ER_DIAGRAMS)) {
      const ids = new Set(d.nodes.map((n) => n.id));
      expect(ids.size).toBe(d.nodes.length);
      for (const n of d.nodes) if (n.parent) expect(ids.has(n.parent)).toBe(true);
      for (const l of d.links) {
        expect(ids.has(l.rel)).toBe(true);
        expect(ids.has(l.ent)).toBe(true);
      }
      const maxStep = Math.max(...d.nodes.map((n) => n.step ?? 0));
      expect(maxStep).toBe(d.steps.length - 1);
      for (const n of d.nodes) {
        expect(n.x).toBeGreaterThan(0);
        expect(n.x).toBeLessThan(d.width);
        expect(n.y).toBeGreaterThan(0);
        expect(n.y).toBeLessThan(d.height);
      }
    }
  });
});
