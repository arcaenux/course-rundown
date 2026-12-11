import { describe, expect, it } from "vitest";
import { ER_DIAGRAMS } from "@/lib/database/erDiagrams";
import { EMPTY_BUILD, activePhases, connect, evaluate, phaseNodes, solveNode, type BuildState } from "@/lib/database/erBuilder";

const solveAll = (name: keyof typeof ER_DIAGRAMS) => {
  const m = ER_DIAGRAMS[name];
  let s: BuildState = EMPTY_BUILD;
  for (const n of m.nodes) s = solveNode(m, s, n.id);
  return { m, s };
};

describe("ER builder checking", () => {
  for (const name of ["notation", "company", "hospital", "manufacturing"] as const) {
    it(`${name}: the solved diagram passes every check`, () => {
      const { m, s } = solveAll(name);
      const bad = [...evaluate(m, s)].filter(([, v]) => !v.ok).map(([id, v]) => `${id}: ${v.problems.join(" ")}`);
      expect(bad).toEqual([]);
    });
    it(`${name}: every node belongs to exactly one phase`, () => {
      const m = ER_DIAGRAMS[name];
      const total = activePhases(m).reduce((n, p) => n + phaseNodes(m, p.id).length, 0);
      expect(total).toBe(m.nodes.length);
    });
  }

  it("starts with nothing correct", () => {
    const m = ER_DIAGRAMS.hospital;
    expect([...evaluate(m, EMPTY_BUILD).values()].some((v) => v.ok)).toBe(false);
  });

  it("explains a wrong shape, a wrong owner and wrong participation", () => {
    const { m, s } = solveAll("hospital");
    const wrong: BuildState = {
      placed: { ...s.placed, ward: { ...s.placed.ward, kind: "entity" }, floors: { ...s.placed.floors, kind: "attr" } },
      conns: s.conns.map((c) =>
        c.from === "dph" ? { ...c, to: "pat" } : c.from === "heads" && c.to === "dept" ? { ...c, total: false } : c
      ),
    };
    const v = evaluate(m, wrong);
    expect(v.get("ward")!.problems.join()).toMatch(/weak entity/);
    expect(v.get("floors")!.problems.join()).toMatch(/multivalued/);
    expect(v.get("dph")!.problems.join()).toMatch(/doesn't describe PATIENT/);
    expect(v.get("heads")!.problems.join()).toMatch(/total/);
  });

  it("accepts either participation where the requirements allow both", () => {
    const { m, s } = solveAll("hospital");
    const flipped = { ...s, conns: s.conns.map((c) => (c.from === "treats" ? { ...c, total: true } : c)) };
    expect(evaluate(m, flipped).get("treats")!.ok).toBe(true);
  });

  it("refuses entity-to-entity lines and lets a recursive relationship connect twice", () => {
    let s: BuildState = { placed: { a: { kind: "entity", x: 0, y: 0 }, b: { kind: "entity", x: 0, y: 0 }, r: { kind: "rel", x: 0, y: 0 } }, conns: [] };
    expect(connect(s, "a", "b", "c1").error).toMatch(/relationship diamond/);
    s = connect(s, "r", "a", "c1").state;
    s = connect(s, "a", "r", "c2").state;
    expect(s.conns).toHaveLength(2);
    expect(connect(s, "r", "a", "c3").error).toMatch(/twice/);
  });
});
