/**
 * A tiny EMPLOYEE / DEPARTMENT database used by the constraint lab.
 * Pure functions, so the rules can be unit tested without a browser.
 */

export type Department = { dnumber: number; dname: string };
export type Employee = { ssn: string | null; name: string; salary: string; dno: number | null };
export type OnDelete = "restrict" | "cascade" | "set-null";

export type Violation =
  | { kind: "domain"; field: keyof Employee; message: string }
  | { kind: "key"; field: "ssn"; message: string }
  | { kind: "entity"; field: "ssn"; message: string }
  | { kind: "referential"; field: "dno"; message: string };

export const VIOLATION_TITLES: Record<Violation["kind"], string> = {
  domain: "Domain constraint",
  key: "Key constraint",
  entity: "Entity integrity constraint",
  referential: "Referential integrity constraint",
};

export const START_DEPARTMENTS: Department[] = [
  { dnumber: 1, dname: "Headquarters" },
  { dnumber: 4, dname: "Administration" },
  { dnumber: 5, dname: "Research" },
];

export const START_EMPLOYEES: Employee[] = [
  { ssn: "123456789", name: "John Smith", salary: "30000", dno: 5 },
  { ssn: "333445555", name: "Franklin Wong", salary: "40000", dno: 5 },
  { ssn: "999887777", name: "Alicia Zelaya", salary: "25000", dno: 4 },
  { ssn: "888665555", name: "James Borg", salary: "55000", dno: 1 },
];

/** Check an INSERT INTO EMPLOYEE against every constraint, reporting the first one broken. */
export function checkInsert(emp: Employee, employees: Employee[], departments: Department[]): Violation | null {
  if (emp.ssn === null || emp.ssn.trim() === "") {
    return { kind: "entity", field: "ssn", message: "Ssn is the primary key, so it cannot be NULL. A NULL key would leave the row with nothing to identify it." };
  }
  if (!/^\d{9}$/.test(emp.ssn)) {
    return { kind: "domain", field: "ssn", message: `"${emp.ssn}" is not in the domain of Ssn, which is exactly 9 digits.` };
  }
  if (!/^\d+$/.test(emp.salary)) {
    return { kind: "domain", field: "salary", message: `"${emp.salary}" is not in the domain of Salary (a whole number of cedis).` };
  }
  if (employees.some((e) => e.ssn === emp.ssn)) {
    return { kind: "key", field: "ssn", message: `Another employee already has Ssn ${emp.ssn}. Key values must be unique, so no two tuples may share one.` };
  }
  if (emp.dno !== null && !departments.some((d) => d.dnumber === emp.dno)) {
    return {
      kind: "referential",
      field: "dno",
      message: `Dno ${emp.dno} is a foreign key, but there is no DEPARTMENT with Dnumber ${emp.dno}. A foreign key must match an existing primary key, or be NULL.`,
    };
  }
  return null;
}

export type DeleteResult =
  | { ok: false; message: string; referencing: string[] }
  | { ok: true; employees: Employee[]; departments: Department[]; affected: string[]; message: string };

/** DELETE a department, honouring the chosen referential triggered action. */
export function deleteDepartment(dnumber: number, mode: OnDelete, employees: Employee[], departments: Department[]): DeleteResult {
  const referencing = employees.filter((e) => e.dno === dnumber);
  const remaining = departments.filter((d) => d.dnumber !== dnumber);
  const names = referencing.map((e) => e.ssn ?? "?");
  if (referencing.length === 0) {
    return { ok: true, employees, departments: remaining, affected: [], message: `Department ${dnumber} had no employees, so deleting it breaks nothing.` };
  }
  if (mode === "restrict") {
    return {
      ok: false,
      referencing: names,
      message: `Rejected: ${referencing.length} employee(s) still refer to department ${dnumber}. Deleting it would leave their Dno pointing at nothing (ON DELETE RESTRICT).`,
    };
  }
  if (mode === "cascade") {
    return {
      ok: true,
      employees: employees.filter((e) => e.dno !== dnumber),
      departments: remaining,
      affected: names,
      message: `ON DELETE CASCADE: the ${referencing.length} employee(s) in department ${dnumber} were deleted with it.`,
    };
  }
  return {
    ok: true,
    employees: employees.map((e) => (e.dno === dnumber ? { ...e, dno: null } : e)),
    departments: remaining,
    affected: names,
    message: `ON DELETE SET NULL: the ${referencing.length} employee(s) keep their rows, but their Dno is now NULL.`,
  };
}
