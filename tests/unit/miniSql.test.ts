import { describe, expect, it } from "vitest";
import { emptyDatabase, run, splitStatements, type Database } from "@/lib/database/miniSql";

const SCHEMA = `
CREATE TABLE DEPARTMENT (
  Dnumber INT PRIMARY KEY,
  Dname VARCHAR(15) NOT NULL UNIQUE
);
CREATE TABLE EMPLOYEE (
  Ssn CHAR(9) NOT NULL,
  Name VARCHAR(30) NOT NULL,
  Salary DECIMAL(10,2),
  Dno INT,
  PRIMARY KEY (Ssn),
  FOREIGN KEY (Dno) REFERENCES DEPARTMENT(Dnumber) ON DELETE SET NULL
);
INSERT INTO DEPARTMENT VALUES (5, 'Research'), (4, 'Administration');
INSERT INTO EMPLOYEE VALUES ('123456789', 'John Smith', 30000, 5);
`;

function setup(): Database {
  const { db, results } = run(emptyDatabase(), SCHEMA);
  expect(results.every((r) => r.kind !== "error")).toBe(true);
  return db;
}

const last = (db: Database, sql: string, user?: string) => {
  const out = run(db, sql, user);
  const r = out.results[out.results.length - 1];
  return { ...out, r: { ...r, message: "message" in r ? r.message : "" } };
};

describe("mini SQL", () => {
  it("splits statements but not inside quotes or comments", () => {
    expect(splitStatements("SELECT * FROM T; -- a; comment\nINSERT INTO T VALUES ('a;b');")).toHaveLength(2);
  });

  it("creates tables with keys and foreign keys", () => {
    const db = setup();
    expect(db.tables.employee.pk).toEqual(["Ssn"]);
    expect(db.tables.employee.fks[0]).toMatchObject({ refTable: "DEPARTMENT", refCols: ["Dnumber"], onDelete: "SET NULL" });
    expect(db.tables.department.uniques).toEqual([["Dname"]]);
  });

  it("enforces each relational constraint", () => {
    const db = setup();
    expect(last(db, "INSERT INTO EMPLOYEE VALUES ('123456789', 'Ama', 1, 5)").r.message).toMatch(/Key constraint/);
    expect(last(db, "INSERT INTO EMPLOYEE VALUES (NULL, 'Ama', 1, 5)").r.message).toMatch(/Entity integrity/);
    expect(last(db, "INSERT INTO EMPLOYEE VALUES ('222222222', 'Ama', 1, 9)").r.message).toMatch(/Referential integrity/);
    expect(last(db, "INSERT INTO EMPLOYEE VALUES ('222222222', 'Ama', 'lots', 5)").r.message).toMatch(/Domain constraint/);
    expect(last(db, "INSERT INTO EMPLOYEE VALUES ('2222222229', 'Ama', 1, 5)").r.message).toMatch(/longer than 9/);
    expect(last(db, "INSERT INTO DEPARTMENT VALUES (6, 'Research')").r.message).toMatch(/UNIQUE/);
    expect(last(db, "INSERT INTO EMPLOYEE (Ssn, Salary) VALUES ('222222222', 1)").r.message).toMatch(/NOT NULL/);
  });

  it("leaves the database unchanged when a statement fails", () => {
    const db = setup();
    const { db: after } = run(db, "INSERT INTO DEPARTMENT VALUES (7, 'Sales'), (7, 'Again')");
    expect(after.tables.department.rows).toHaveLength(2);
  });

  it("selects with WHERE", () => {
    const db = setup();
    const { r } = last(db, "SELECT Dname FROM DEPARTMENT WHERE Dnumber >= 5");
    expect(r.kind === "rows" && r.rows).toEqual([{ Dname: "Research" }]);
  });

  it("applies ON DELETE SET NULL and RESTRICT", () => {
    const db = setup();
    const { db: after } = run(db, "DELETE FROM DEPARTMENT WHERE Dnumber = 5");
    expect(after.tables.employee.rows[0].Dno).toBeNull();
    const strict = run(emptyDatabase(), "CREATE TABLE D (N INT PRIMARY KEY); CREATE TABLE E (S INT PRIMARY KEY, N INT REFERENCES D(N)); INSERT INTO D VALUES (1); INSERT INTO E VALUES (1, 1); DELETE FROM D;");
    expect(strict.results[4].kind).toBe("error");
  });

  it("alters and drops tables", () => {
    const db = setup();
    const added = last(db, "ALTER TABLE EMPLOYEE ADD Email VARCHAR(40)");
    expect(added.db.tables.employee.rows[0].Email).toBeNull();
    expect(last(db, "ALTER TABLE EMPLOYEE ADD Phone VARCHAR(10) NOT NULL").r.kind).toBe("error");
    expect(last(db, "DROP TABLE DEPARTMENT").r.message).toMatch(/still reference/);
    const dropped = last(db, "DROP TABLE DEPARTMENT CASCADE");
    expect(dropped.db.tables.department).toBeUndefined();
    expect(dropped.db.tables.employee.fks).toHaveLength(0);
  });

  it("GRANT, REVOKE and DENY control what other users can do", () => {
    let db = setup();
    expect(last(db, "SELECT * FROM EMPLOYEE", "kofi").r.message).toMatch(/Permission denied/);
    db = run(db, "GRANT SELECT ON EMPLOYEE TO PUBLIC").db;
    expect(last(db, "SELECT * FROM EMPLOYEE", "kofi").r.kind).toBe("rows");
    db = run(db, "DENY SELECT ON EMPLOYEE TO kofi").db;
    expect(last(db, "SELECT * FROM EMPLOYEE", "kofi").r.kind).toBe("error");
    expect(last(db, "SELECT * FROM EMPLOYEE", "ama").r.kind).toBe("rows");
    db = run(db, "REVOKE SELECT ON EMPLOYEE FROM kofi").db;
    expect(last(db, "SELECT * FROM EMPLOYEE", "kofi").r.kind).toBe("rows");
    expect(last(db, "GRANT SELECT ON EMPLOYEE TO ama", "kofi").r.kind).toBe("error");
  });
});
