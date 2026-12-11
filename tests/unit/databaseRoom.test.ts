import { describe, expect, it } from "vitest";
import { run } from "@/lib/database/miniSql";
import { DB_CONCEPTS, DB_DRILLS, ER_BUILDS, ER_BUILD_MODELS, SQL_MISSIONS, buildConcepts, isDbDrillCorrect, missionStart, type SqlCtx } from "@/lib/database/practiceRoom";
import { activePhases } from "@/lib/database/erBuilder";

const SOLUTIONS: Record<string, [string, string][]> = {
  ddl: [
    [
      "dbo",
      `CREATE TABLE DEPARTMENT (Dnumber INT NOT NULL, Dname VARCHAR(15) NOT NULL UNIQUE, PRIMARY KEY (Dnumber));
CREATE TABLE EMPLOYEE (Ssn CHAR(9) NOT NULL, Fname VARCHAR(15), Bdate DATE, Salary DECIMAL(10,2), Dno INT DEFAULT 1,
  PRIMARY KEY (Ssn), FOREIGN KEY (Dno) REFERENCES DEPARTMENT(Dnumber) ON DELETE SET NULL);`,
    ],
  ],
  alter: [["dbo", "ALTER TABLE EMPLOYEE ADD Email VARCHAR(40); ALTER TABLE EMPLOYEE DROP COLUMN Bdate; DROP TABLE DEPARTMENT; CREATE TABLE PROJECT (Pnumber INT NOT NULL, PRIMARY KEY (Pnumber)); DROP TABLE PROJECT;"]],
  dml: [
    [
      "dbo",
      `INSERT INTO EMPLOYEE VALUES ('123456789', 'John', 'Smith', '1965-01-09', 30000, 5);
INSERT INTO EMPLOYEE VALUES ('333445555', 'Franklin', 'Wong', '1955-12-08', 40000, 5);
INSERT INTO EMPLOYEE VALUES ('888665555', 'James', 'Borg', '1937-11-10', 55000, NULL);
SELECT * FROM EMPLOYEE;
SELECT Fname, Lname FROM EMPLOYEE WHERE Salary > 30000;
SELECT * FROM EMPLOYEE WHERE Dno = 5 AND Salary > 30000;
SELECT * FROM EMPLOYEE WHERE Dno IS NULL;
UPDATE EMPLOYEE SET Salary = 45000 WHERE Ssn = '333445555';
DELETE FROM EMPLOYEE WHERE Ssn = '123456789';`,
    ],
  ],
  constraints: [
    [
      "dbo",
      `INSERT INTO EMPLOYEE VALUES ('123456789', 'Ama', 'Mensah', '1990-03-01', 28000, 1);
INSERT INTO DEPARTMENT VALUES (7, 'Research');
INSERT INTO EMPLOYEE VALUES (NULL, 'Kofi', 'Boateng', '1992-07-14', 31000, 1);
INSERT INTO EMPLOYEE VALUES ('444444444', NULL, 'Asante', '1990-01-30', 26000, 1);
INSERT INTO EMPLOYEE VALUES ('987987987', 'Esi', 'Owusu', '1988-11-30', 26000, 7);
INSERT INTO EMPLOYEE VALUES ('666884444', 'Yaw', 'Asante', '30/01/1990', 26000, 1);
DELETE FROM DEPARTMENT WHERE Dnumber = 5;`,
    ],
  ],
  dcl: [
    ["kofi", "SELECT * FROM EMPLOYEE;"],
    ["dbo", "GRANT SELECT ON EMPLOYEE TO PUBLIC; GRANT INSERT, UPDATE ON EMPLOYEE TO ama;"],
    ["ama", "INSERT INTO EMPLOYEE VALUES ('555555555', 'Ama', 'Mensah', '1990-03-01', 28000, 1);"],
    ["dbo", "DENY SELECT ON EMPLOYEE TO kofi;"],
    ["kofi", "SELECT * FROM EMPLOYEE;"],
    ["dbo", "REVOKE SELECT ON EMPLOYEE FROM kofi;"],
  ],
};

function play(id: string) {
  const m = SQL_MISSIONS.find((x) => x.id === id)!;
  const ctx: SqlCtx = { db: missionStart(m), log: [] };
  const ever = m.tasks.map(() => false);
  for (const [user, sql] of SOLUTIONS[id]) {
    const r = run(ctx.db, sql, user);
    ctx.db = r.db;
    ctx.log.push(...r.results.map((result) => ({ sql: result.statement, user, result })));
    m.tasks.forEach((t, i) => (ever[i] ||= t.check(ctx)));
  }
  return { m, ever };
}

describe("database practice room", () => {
  for (const m of SQL_MISSIONS) {
    it(`SQL mission ${m.id}: every task can be completed`, () => {
      const { ever } = play(m.id);
      expect(m.tasks.filter((_, i) => !ever[i]).map((t) => t.text)).toEqual([]);
    });
    it(`SQL mission ${m.id}: nothing is ticked before anything runs`, () => {
      const ctx: SqlCtx = { db: missionStart(m), log: [] };
      expect(m.tasks.filter((t) => t.check(ctx)).map((t) => t.text)).toEqual([]);
    });
  }

  it("drills are well formed and use known concepts", () => {
    const ids = new Set(DB_CONCEPTS.map((c) => c.id));
    expect(new Set(DB_DRILLS.map((d) => d.id)).size).toBe(DB_DRILLS.length);
    for (const d of DB_DRILLS) {
      expect(!!d.options !== !!d.answers, d.id).toBe(true);
      if (d.options) expect(d.options[d.correct!], d.id).toBeDefined();
      else expect(d.prompt, d.id).toContain("____");
      for (const c of d.concepts) expect(ids.has(c), `${d.id}: ${c}`).toBe(true);
    }
    const blank = DB_DRILLS.find((d) => d.answers?.includes("intension"))!;
    expect(isDbDrillCorrect(blank, " Intension. ")).toBe(true);
  });

  it("every concept can be practised somewhere", () => {
    const covered = new Set<string>();
    for (const d of DB_DRILLS) d.concepts.forEach((c) => covered.add(c));
    for (const m of SQL_MISSIONS) for (const t of m.tasks) t.concepts.forEach((c) => covered.add(c));
    for (const b of ER_BUILDS) for (const p of activePhases(ER_BUILD_MODELS[b.id])) buildConcepts(ER_BUILD_MODELS[b.id], p.id).forEach((c) => covered.add(c));
    covered.add("model-a-scenario");
    expect(DB_CONCEPTS.filter((c) => !covered.has(c.id)).map((c) => c.id)).toEqual([]);
  });
});
