/**
 * A deliberately small SQL interpreter for the CSM 297 playground.
 *
 * It covers what the course teaches about SQL: DDL (CREATE / ALTER / DROP
 * TABLE with data types and constraints), DCL (GRANT / REVOKE / DENY) and
 * basic DML (INSERT, SELECT … WHERE, UPDATE, DELETE). Every constraint the
 * relational model defines is enforced: domain, NOT NULL, key (PRIMARY KEY,
 * UNIQUE), entity integrity and referential integrity (with ON DELETE).
 *
 * Everything is pure: `run(db, sql, user)` returns a new database and results.
 */

export type Value = string | number | boolean | null;
export type Row = Record<string, Value>;

export type SqlType = { base: "INT" | "DECIMAL" | "CHAR" | "VARCHAR" | "DATE" | "BOOLEAN"; size?: number; scale?: number; text: string };
export type Column = { name: string; type: SqlType; notNull: boolean; default?: Value };
export type ForeignKey = { cols: string[]; refTable: string; refCols: string[]; onDelete: "RESTRICT" | "CASCADE" | "SET NULL" };
export type Table = { name: string; columns: Column[]; pk: string[]; uniques: string[][]; fks: ForeignKey[]; rows: Row[] };

export type Privilege = "SELECT" | "INSERT" | "UPDATE" | "DELETE";
export const PRIVILEGES: Privilege[] = ["SELECT", "INSERT", "UPDATE", "DELETE"];
/** perms[user][table][privilege] */
export type Perms = Record<string, Record<string, Partial<Record<Privilege, "GRANT" | "DENY">>>>;

export type Database = { tables: Record<string, Table>; perms: Perms };

export type Result =
  | { kind: "ok"; statement: string; message: string; table?: string }
  | { kind: "rows"; statement: string; columns: string[]; rows: Row[]; table: string }
  | { kind: "error"; statement: string; message: string };

export const OWNER = "dbo";

export function emptyDatabase(): Database {
  return { tables: {}, perms: {} };
}

/* ------------------------------ Tokens ------------------------------ */

type Tok = { t: "word" | "num" | "str" | "sym"; v: string };

export function tokenize(sql: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < sql.length) {
    const c = sql[i];
    if (/\s/.test(c)) {
      i++;
    } else if (c === "-" && sql[i + 1] === "-") {
      while (i < sql.length && sql[i] !== "\n") i++;
    } else if (c === "'") {
      let s = "";
      i++;
      while (i < sql.length) {
        if (sql[i] === "'" && sql[i + 1] === "'") {
          s += "'";
          i += 2;
        } else if (sql[i] === "'") break;
        else s += sql[i++];
      }
      if (i >= sql.length) throw new SqlError("A text value is missing its closing quote (').");
      i++;
      out.push({ t: "str", v: s });
    } else if (/[0-9]/.test(c) || (c === "-" && /[0-9]/.test(sql[i + 1] ?? "") && !isValueTok(out[out.length - 1]))) {
      let s = c;
      i++;
      while (i < sql.length && /[0-9.]/.test(sql[i])) s += sql[i++];
      out.push({ t: "num", v: s });
    } else if (/[A-Za-z_]/.test(c)) {
      let s = "";
      while (i < sql.length && /[A-Za-z0-9_]/.test(sql[i])) s += sql[i++];
      out.push({ t: "word", v: s });
    } else if (c === "[" || c === '"') {
      const close = c === "[" ? "]" : '"';
      let s = "";
      i++;
      while (i < sql.length && sql[i] !== close) s += sql[i++];
      i++;
      out.push({ t: "word", v: s });
    } else {
      const two = sql.slice(i, i + 2);
      if (["<>", "!=", "<=", ">="].includes(two)) {
        out.push({ t: "sym", v: two });
        i += 2;
      } else {
        out.push({ t: "sym", v: c });
        i++;
      }
    }
  }
  return out;
}

function isValueTok(t?: Tok) {
  return !!t && (t.t === "num" || t.t === "str" || (t.t === "word" && !KEYWORDS.has(t.v.toUpperCase())) || t.v === ")");
}

const KEYWORDS = new Set(["VALUES", "WHERE", "AND", "SET", "DEFAULT", "CHECK", "SELECT", "BY"]);

export class SqlError extends Error {}

/** Splits a script into statements on semicolons that are not inside quotes. */
export function splitStatements(sql: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inStr = false;
  for (let i = 0; i < sql.length; i++) {
    const c = sql[i];
    if (c === "'" ) inStr = !inStr;
    if (!inStr && c === "-" && sql[i + 1] === "-") {
      while (i < sql.length && sql[i] !== "\n") cur += sql[i++];
      cur += "\n";
      continue;
    }
    if (c === ";" && !inStr) {
      if (cur.replace(/--[^\n]*/g, "").trim()) out.push(cur.trim());
      cur = "";
    } else cur += c;
  }
  if (cur.replace(/--[^\n]*/g, "").trim()) out.push(cur.trim());
  return out;
}

class Parser {
  i = 0;
  constructor(public toks: Tok[]) {}
  peek(o = 0) {
    return this.toks[this.i + o];
  }
  done() {
    return this.i >= this.toks.length;
  }
  isWord(w: string, o = 0) {
    const t = this.peek(o);
    return !!t && t.t === "word" && t.v.toUpperCase() === w;
  }
  isSym(s: string) {
    const t = this.peek();
    return !!t && t.t === "sym" && t.v === s;
  }
  word(w?: string): string {
    const t = this.peek();
    if (!t || t.t !== "word" || (w && t.v.toUpperCase() !== w)) throw new SqlError(`Expected ${w ?? "a name"} but found ${t ? `"${t.v}"` : "the end of the statement"}.`);
    this.i++;
    return t.v;
  }
  optWord(w: string) {
    if (this.isWord(w)) {
      this.i++;
      return true;
    }
    return false;
  }
  sym(s: string) {
    const t = this.peek();
    if (!t || t.t !== "sym" || t.v !== s) throw new SqlError(`Expected "${s}" but found ${t ? `"${t.v}"` : "the end of the statement"}.`);
    this.i++;
  }
  optSym(s: string) {
    if (this.isSym(s)) {
      this.i++;
      return true;
    }
    return false;
  }
  nameList(): string[] {
    this.sym("(");
    const names = [this.word()];
    while (this.optSym(",")) names.push(this.word());
    this.sym(")");
    return names;
  }
  value(): Value {
    const t = this.peek();
    if (!t) throw new SqlError("Expected a value but the statement ended.");
    this.i++;
    if (t.t === "str") return t.v;
    if (t.t === "num") return Number(t.v);
    if (t.t === "word") {
      const u = t.v.toUpperCase();
      if (u === "NULL") return null;
      if (u === "TRUE") return true;
      if (u === "FALSE") return false;
    }
    throw new SqlError(`"${t.v}" is not a value. Text values go in single quotes, e.g. 'Accra'.`);
  }
  end() {
    if (!this.done()) throw new SqlError(`Unexpected "${this.peek()!.v}" near the end of the statement.`);
  }
}

/* ------------------------------ Types ------------------------------ */

function parseType(p: Parser): SqlType {
  const w = p.word().toUpperCase();
  const sizes: number[] = [];
  if (p.optSym("(")) {
    sizes.push(Number(p.value()));
    if (p.optSym(",")) sizes.push(Number(p.value()));
    p.sym(")");
  }
  const text = sizes.length ? `${w}(${sizes.join(",")})` : w;
  if (["INT", "INTEGER", "SMALLINT", "BIGINT"].includes(w)) return { base: "INT", text };
  if (["DECIMAL", "NUMERIC", "DEC", "FLOAT", "REAL", "MONEY"].includes(w)) return { base: "DECIMAL", size: sizes[0], scale: sizes[1], text };
  if (["CHAR", "CHARACTER", "NCHAR"].includes(w)) return { base: "CHAR", size: sizes[0] ?? 1, text };
  if (["VARCHAR", "NVARCHAR", "VARCHAR2", "TEXT"].includes(w)) return { base: "VARCHAR", size: sizes[0], text };
  if (["DATE", "DATETIME", "TIMESTAMP"].includes(w)) return { base: "DATE", text };
  if (["BOOLEAN", "BOOL", "BIT"].includes(w)) return { base: "BOOLEAN", text };
  throw new SqlError(`Unknown data type ${w}. Try INT, DECIMAL(p,s), CHAR(n), VARCHAR(n), DATE or BOOLEAN.`);
}

/** Checks a value against a column's domain; returns the stored value. */
export function coerce(col: Column, v: Value): Value {
  if (v === null) return null;
  const t = col.type;
  const bad = (why: string) => new SqlError(`Domain constraint: ${JSON.stringify(v)} is not a valid ${t.text} for ${col.name} (${why}).`);
  switch (t.base) {
    case "INT":
      if (typeof v === "number" && Number.isInteger(v)) return v;
      if (typeof v === "string" && /^-?\d+$/.test(v)) return Number(v);
      throw bad("whole numbers only");
    case "DECIMAL": {
      const n = typeof v === "number" ? v : typeof v === "string" && /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : NaN;
      if (Number.isNaN(n)) throw bad("numbers only");
      if (t.size !== undefined) {
        const [whole, frac = ""] = Math.abs(n).toString().split(".");
        const scale = t.scale ?? 0;
        if (frac.length > scale) throw bad(`at most ${scale} decimal place${scale === 1 ? "" : "s"}`);
        if (whole.replace(/^0$/, "").length > t.size - scale) throw bad(`at most ${t.size} digits in total`);
      }
      return n;
    }
    case "CHAR":
    case "VARCHAR": {
      const s = String(v);
      if (t.size !== undefined && s.length > t.size) throw bad(`longer than ${t.size} characters`);
      return s;
    }
    case "DATE": {
      const s = String(v);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s))) throw bad("dates are written 'YYYY-MM-DD'");
      return s;
    }
    case "BOOLEAN":
      if (typeof v === "boolean") return v;
      if (v === 1 || v === 0) return v === 1;
      throw bad("TRUE or FALSE");
  }
}

/* --------------------------- Helpers ------------------------------- */

const key = (name: string) => name.toLowerCase();

function getTable(db: Database, name: string): Table {
  const t = db.tables[key(name)];
  if (!t) throw new SqlError(`There is no table called ${name}. CREATE it first.`);
  return t;
}

function colOf(t: Table, name: string): Column {
  const c = t.columns.find((c) => key(c.name) === key(name));
  if (!c) throw new SqlError(`Table ${t.name} has no column ${name}. Its columns are ${t.columns.map((c) => c.name).join(", ")}.`);
  return c;
}

const same = (a: Value, b: Value) => (typeof a === "string" && typeof b === "string" ? a.toLowerCase() === b.toLowerCase() : a === b);

/** Who may do `priv` on `table`? The owner may do anything; DENY beats GRANT, and PUBLIC counts for everyone. */
export function allowed(db: Database, user: string, table: string, priv: Privilege): boolean {
  if (key(user) === OWNER) return true;
  const look = (u: string) => db.perms[key(u)]?.[key(table)]?.[priv];
  const mine = look(user), pub = look("public");
  if (mine === "DENY" || pub === "DENY") return false;
  return mine === "GRANT" || pub === "GRANT";
}

function need(db: Database, user: string, table: Table, priv: Privilege) {
  if (!allowed(db, user, table.name, priv)) {
    throw new SqlError(`Permission denied: ${user} has no ${priv} permission on ${table.name}. The owner (${OWNER}) must GRANT it first.`);
  }
}

function checkRow(db: Database, t: Table, row: Row, skip?: Row) {
  for (const c of t.columns) {
    if (row[c.name] === null && (c.notNull || t.pk.includes(c.name))) {
      throw new SqlError(
        t.pk.includes(c.name)
          ? `Entity integrity: ${c.name} is part of the primary key of ${t.name}, so it cannot be NULL.`
          : `NOT NULL constraint: ${c.name} must have a value.`
      );
    }
  }
  const others = t.rows.filter((r) => r !== skip);
  for (const k of [t.pk, ...t.uniques]) {
    if (!k.length) continue;
    if (others.some((r) => k.every((c) => row[c] !== null && same(r[c], row[c])))) {
      throw new SqlError(
        `${k === t.pk ? "Key constraint (PRIMARY KEY)" : "Key constraint (UNIQUE)"}: another row of ${t.name} already has ${k.map((c) => `${c} = ${fmt(row[c])}`).join(", ")}.`
      );
    }
  }
  for (const fk of t.fks) {
    const vals = fk.cols.map((c) => row[c]);
    if (vals.some((v) => v === null)) continue;
    const ref = db.tables[key(fk.refTable)];
    if (!ref || !ref.rows.some((r) => fk.refCols.every((rc, i) => same(r[rc], vals[i])))) {
      throw new SqlError(
        `Referential integrity: ${fk.cols.join(", ")} = ${vals.map(fmt).join(", ")} does not match any ${fk.refCols.join(", ")} in ${fk.refTable}. A foreign key must refer to an existing row (or be NULL).`
      );
    }
  }
}

export function fmt(v: Value): string {
  if (v === null) return "NULL";
  if (typeof v === "string") return `'${v}'`;
  return String(v);
}

type Cond = { col: string; op: string; val: Value }[];

function parseWhere(p: Parser): Cond {
  const conds: Cond = [];
  if (!p.optWord("WHERE")) return conds;
  do {
    const col = p.word();
    if (p.optWord("IS")) {
      const not = p.optWord("NOT");
      p.word("NULL");
      conds.push({ col, op: not ? "IS NOT" : "IS", val: null });
    } else {
      const t = p.peek();
      if (!t || t.t !== "sym" || !["=", "<>", "!=", "<", ">", "<=", ">="].includes(t.v)) throw new SqlError("WHERE needs a comparison such as Salary > 30000.");
      p.i++;
      conds.push({ col, op: t.v, val: p.value() });
    }
  } while (p.optWord("AND"));
  return conds;
}

function matches(t: Table, row: Row, cond: Cond): boolean {
  return cond.every(({ col, op, val }) => {
    const c = colOf(t, col);
    const v = row[c.name];
    if (op === "IS") return v === null;
    if (op === "IS NOT") return v !== null;
    if (v === null || val === null) return false;
    const a = typeof v === "string" ? v.toLowerCase() : v;
    const b = typeof val === "string" ? val.toLowerCase() : val;
    switch (op) {
      case "=":
        return a === b || (typeof a === "number" && Number(b) === a);
      case "<>":
      case "!=":
        return !(a === b || (typeof a === "number" && Number(b) === a));
      case "<":
        return a < b;
      case ">":
        return a > b;
      case "<=":
        return a <= b;
      default:
        return a >= b;
    }
  });
}

/* ---------------------------- Statements --------------------------- */

function parseColumnDef(p: Parser, t: Table) {
  const name = p.word();
  if (t.columns.some((c) => key(c.name) === key(name))) throw new SqlError(`Column ${name} is defined twice.`);
  const col: Column = { name, type: parseType(p), notNull: false };
  for (;;) {
    if (p.isWord("NOT") && p.isWord("NULL", 1)) {
      p.i += 2;
      col.notNull = true;
    } else if (p.optWord("NULL")) {
      col.notNull = false;
    } else if (p.isWord("PRIMARY")) {
      p.i++;
      p.word("KEY");
      if (t.pk.length) throw new SqlError(`${t.name} already has a primary key; a table has only one.`);
      t.pk = [name];
    } else if (p.optWord("UNIQUE")) {
      t.uniques.push([name]);
    } else if (p.optWord("DEFAULT")) {
      col.default = p.value();
    } else if (p.optWord("REFERENCES")) {
      const refTable = p.word();
      const refCols = p.isSym("(") ? p.nameList() : [];
      t.fks.push({ cols: [name], refTable, refCols, onDelete: parseOnDelete(p) });
    } else break;
  }
  return col;
}

function parseOnDelete(p: Parser): ForeignKey["onDelete"] {
  if (!p.isWord("ON")) return "RESTRICT";
  p.i++;
  p.word("DELETE");
  if (p.optWord("CASCADE")) return "CASCADE";
  if (p.optWord("SET")) {
    p.word("NULL");
    return "SET NULL";
  }
  if (p.optWord("RESTRICT")) return "RESTRICT";
  p.word("NO");
  p.word("ACTION");
  return "RESTRICT";
}

function parseTableConstraint(p: Parser, t: Table): boolean {
  if (p.optWord("CONSTRAINT")) p.word();
  if (p.isWord("PRIMARY")) {
    p.i++;
    p.word("KEY");
    if (t.pk.length) throw new SqlError(`${t.name} already has a primary key; a table has only one.`);
    t.pk = p.nameList();
    return true;
  }
  if (p.optWord("UNIQUE")) {
    t.uniques.push(p.nameList());
    return true;
  }
  if (p.isWord("FOREIGN")) {
    p.i++;
    p.word("KEY");
    const cols = p.nameList();
    p.word("REFERENCES");
    const refTable = p.word();
    const refCols = p.isSym("(") ? p.nameList() : [];
    t.fks.push({ cols, refTable, refCols, onDelete: parseOnDelete(p) });
    return true;
  }
  return false;
}

/** Canonical column names and checks that every key/foreign key refers to real columns. */
function resolveConstraints(db: Database, t: Table) {
  const canon = (n: string) => colOf(t, n).name;
  t.pk = t.pk.map(canon);
  t.uniques = t.uniques.map((u) => u.map(canon));
  for (const fk of t.fks) {
    fk.cols = fk.cols.map(canon);
    const ref = key(fk.refTable) === key(t.name) ? t : db.tables[key(fk.refTable)];
    if (!ref) throw new SqlError(`FOREIGN KEY refers to ${fk.refTable}, which does not exist yet. Create the referenced table first.`);
    fk.refTable = ref.name;
    if (!fk.refCols.length) fk.refCols = ref.pk;
    fk.refCols = fk.refCols.map((c) => colOf(ref, c).name);
    const isKey = [ref.pk, ...ref.uniques].some((k) => k.length === fk.refCols.length && k.every((c) => fk.refCols.includes(c)));
    if (!isKey) throw new SqlError(`A foreign key must reference a key: ${fk.refCols.join(", ")} is not the primary key (or UNIQUE) of ${ref.name}.`);
    if (fk.cols.length !== fk.refCols.length) throw new SqlError("The foreign key and the key it references need the same number of columns.");
  }
}

function createTable(db: Database, p: Parser, user: string): Result {
  if (key(user) !== OWNER) throw new SqlError(`Only the owner (${OWNER}) may create tables in this playground.`);
  p.word("TABLE");
  const name = p.word();
  if (db.tables[key(name)]) throw new SqlError(`A table called ${name} already exists. DROP it first or pick another name.`);
  const t: Table = { name, columns: [], pk: [], uniques: [], fks: [], rows: [] };
  p.sym("(");
  do {
    if (!parseTableConstraint(p, t)) t.columns.push(parseColumnDef(p, t));
  } while (p.optSym(","));
  p.sym(")");
  p.end();
  if (!t.columns.length) throw new SqlError("A table needs at least one column.");
  resolveConstraints(db, t);
  db.tables[key(name)] = t;
  const bits = [`${t.columns.length} column${t.columns.length === 1 ? "" : "s"}`];
  if (t.pk.length) bits.push(`primary key (${t.pk.join(", ")})`);
  if (t.fks.length) bits.push(`${t.fks.length} foreign key${t.fks.length === 1 ? "" : "s"}`);
  return { kind: "ok", statement: "", message: `Table ${name} created: ${bits.join(", ")}.`, table: name };
}

function referencedBy(db: Database, t: Table) {
  return Object.values(db.tables).filter((o) => o !== t && o.fks.some((f) => key(f.refTable) === key(t.name)));
}

function dropTable(db: Database, p: Parser, user: string): Result {
  if (key(user) !== OWNER) throw new SqlError(`Only the owner (${OWNER}) may drop tables.`);
  p.word("TABLE");
  const t = getTable(db, p.word());
  const cascade = p.optWord("CASCADE");
  p.optWord("RESTRICT");
  p.end();
  const refs = referencedBy(db, t);
  if (refs.length && !cascade) {
    throw new SqlError(`Cannot drop ${t.name}: ${refs.map((r) => r.name).join(", ")} still reference${refs.length === 1 ? "s" : ""} it through a foreign key. Drop those first, or use DROP TABLE ${t.name} CASCADE.`);
  }
  for (const r of refs) r.fks = r.fks.filter((f) => key(f.refTable) !== key(t.name));
  delete db.tables[key(t.name)];
  for (const u of Object.values(db.perms)) delete u[key(t.name)];
  return {
    kind: "ok",
    statement: "",
    message: `Table ${t.name} dropped, with its ${t.rows.length} row${t.rows.length === 1 ? "" : "s"}, its constraints and its permissions.${refs.length ? ` The foreign keys in ${refs.map((r) => r.name).join(", ")} were removed too.` : ""}`,
  };
}

function alterTable(db: Database, p: Parser, user: string): Result {
  if (key(user) !== OWNER) throw new SqlError(`Only the owner (${OWNER}) may alter tables.`);
  p.word("TABLE");
  const t = getTable(db, p.word());
  if (p.optWord("ADD")) {
    p.optWord("COLUMN");
    if (p.isWord("CONSTRAINT") || p.isWord("PRIMARY") || p.isWord("UNIQUE") || p.isWord("FOREIGN")) {
      const copy: Table = { ...t, pk: [...t.pk], uniques: [...t.uniques], fks: [...t.fks] };
      parseTableConstraint(p, copy);
      p.end();
      resolveConstraints(db, copy);
      // The new constraint must hold for the rows already there.
      copy.rows = [];
      for (const r of t.rows) {
        checkRow(db, copy, r);
        copy.rows.push(r);
      }
      db.tables[key(t.name)] = copy;
      return { kind: "ok", statement: "", message: `Constraint added to ${t.name}; all existing rows satisfy it.`, table: t.name };
    }
    const col = parseColumnDef(p, t);
    p.end();
    if (col.notNull && t.rows.length && col.default === undefined) {
      throw new SqlError(`Cannot add ${col.name} as NOT NULL: the ${t.rows.length} existing rows would have no value for it. Give it a DEFAULT, or allow NULL.`);
    }
    t.columns.push(col);
    for (const r of t.rows) r[col.name] = col.default === undefined ? null : coerce(col, col.default);
    resolveConstraints(db, t);
    return {
      kind: "ok",
      statement: "",
      message: `Column ${col.name} ${col.type.text} added to ${t.name}.${t.rows.length ? ` Existing rows got ${col.default === undefined ? "NULL" : fmt(col.default)}.` : ""}`,
      table: t.name,
    };
  }
  if (p.optWord("DROP")) {
    p.optWord("COLUMN");
    const c = colOf(t, p.word());
    p.end();
    if (t.pk.includes(c.name)) throw new SqlError(`${c.name} is part of the primary key, so it cannot be dropped.`);
    if (referencedBy(db, t).some((o) => o.fks.some((f) => key(f.refTable) === key(t.name) && f.refCols.includes(c.name)))) {
      throw new SqlError(`${c.name} is referenced by a foreign key in another table.`);
    }
    if (t.columns.length === 1) throw new SqlError("A table must keep at least one column.");
    t.columns = t.columns.filter((x) => x !== c);
    t.uniques = t.uniques.filter((u) => !u.includes(c.name));
    t.fks = t.fks.filter((f) => !f.cols.includes(c.name));
    for (const r of t.rows) delete r[c.name];
    return { kind: "ok", statement: "", message: `Column ${c.name} dropped from ${t.name}.`, table: t.name };
  }
  throw new SqlError("ALTER TABLE supports ADD column, ADD constraint and DROP COLUMN here.");
}

function insert(db: Database, p: Parser, user: string): Result {
  p.word("INTO");
  const t = getTable(db, p.word());
  need(db, user, t, "INSERT");
  const cols = p.isSym("(") ? p.nameList().map((c) => colOf(t, c).name) : t.columns.map((c) => c.name);
  p.word("VALUES");
  const added: Row[] = [];
  do {
    p.sym("(");
    const vals = [p.value()];
    while (p.optSym(",")) vals.push(p.value());
    p.sym(")");
    if (vals.length !== cols.length) throw new SqlError(`${vals.length} value${vals.length === 1 ? "" : "s"} given for ${cols.length} column${cols.length === 1 ? "" : "s"} (${cols.join(", ")}).`);
    const row: Row = {};
    for (const c of t.columns) {
      const at = cols.indexOf(c.name);
      row[c.name] = coerce(c, at >= 0 ? vals[at] : (c.default ?? null));
    }
    checkRow(db, { ...t, rows: [...t.rows, ...added] }, row);
    added.push(row);
  } while (p.optSym(","));
  p.end();
  t.rows.push(...added);
  return { kind: "ok", statement: "", message: `${added.length} row${added.length === 1 ? "" : "s"} inserted into ${t.name}.`, table: t.name };
}

function select(db: Database, p: Parser, user: string): Result {
  const star = p.optSym("*");
  const cols: string[] = [];
  if (!star) {
    cols.push(p.word());
    while (p.optSym(",")) cols.push(p.word());
  }
  p.word("FROM");
  const t = getTable(db, p.word());
  need(db, user, t, "SELECT");
  const cond = parseWhere(p);
  p.end();
  const names = star ? t.columns.map((c) => c.name) : cols.map((c) => colOf(t, c).name);
  const rows = t.rows.filter((r) => matches(t, r, cond)).map((r) => Object.fromEntries(names.map((n) => [n, r[n]])));
  return { kind: "rows", statement: "", columns: names, rows, table: t.name };
}

function deleteRows(db: Database, p: Parser, user: string): Result {
  p.word("FROM");
  const t = getTable(db, p.word());
  need(db, user, t, "DELETE");
  const cond = parseWhere(p);
  p.end();
  const gone = t.rows.filter((r) => matches(t, r, cond));
  const notes: string[] = [];
  const cascade = (table: Table, rows: Row[]) => {
    for (const other of Object.values(db.tables)) {
      for (const fk of other.fks.filter((f) => key(f.refTable) === key(table.name))) {
        const hit = other.rows.filter((r) => rows.some((g) => fk.cols.every((c, i) => r[c] !== null && same(r[c], g[fk.refCols[i]]))));
        if (!hit.length) continue;
        if (fk.onDelete === "RESTRICT") {
          throw new SqlError(`Referential integrity: ${hit.length} row(s) of ${other.name} still refer to the row(s) you are deleting from ${table.name} (ON DELETE RESTRICT). Nothing was deleted.`);
        }
        if (fk.onDelete === "SET NULL") {
          for (const r of hit) for (const c of fk.cols) r[c] = null;
          notes.push(`${hit.length} row(s) of ${other.name} had ${fk.cols.join(", ")} set to NULL`);
        } else {
          cascade(other, hit);
          other.rows = other.rows.filter((r) => !hit.includes(r));
          notes.push(`${hit.length} row(s) of ${other.name} were deleted too (CASCADE)`);
        }
      }
    }
  };
  cascade(t, gone);
  t.rows = t.rows.filter((r) => !gone.includes(r));
  return { kind: "ok", statement: "", message: `${gone.length} row${gone.length === 1 ? "" : "s"} deleted from ${t.name}.${notes.length ? " " + notes.join("; ") + "." : ""}`, table: t.name };
}

function update(db: Database, p: Parser, user: string): Result {
  const t = getTable(db, p.word());
  need(db, user, t, "UPDATE");
  p.word("SET");
  const sets: { col: Column; val: Value }[] = [];
  do {
    const col = colOf(t, p.word());
    p.sym("=");
    sets.push({ col, val: coerce(col, p.value()) });
  } while (p.optSym(","));
  const cond = parseWhere(p);
  p.end();
  const hits = t.rows.filter((r) => matches(t, r, cond));
  for (const r of hits) {
    const next = { ...r };
    for (const s of sets) next[s.col.name] = s.val;
    checkRow(db, t, next, r);
    if (sets.some((s) => t.pk.includes(s.col.name)) && referencedBy(db, t).some((o) => o.fks.some((f) => key(f.refTable) === key(t.name) && o.rows.some((orow) => f.cols.every((c, i) => same(orow[c], r[f.refCols[i]])))))) {
      throw new SqlError(`Referential integrity: other rows refer to this ${t.name} key, so it cannot change.`);
    }
    Object.assign(r, next);
  }
  return { kind: "ok", statement: "", message: `${hits.length} row${hits.length === 1 ? "" : "s"} updated in ${t.name}.`, table: t.name };
}

function dcl(db: Database, p: Parser, verb: "GRANT" | "REVOKE" | "DENY", user: string): Result {
  if (key(user) !== OWNER) throw new SqlError(`Only the owner (${OWNER}) can ${verb} permissions here.`);
  const privs: Privilege[] = [];
  if (p.optWord("ALL")) {
    p.optWord("PRIVILEGES");
    privs.push(...PRIVILEGES);
  } else {
    do {
      const w = p.word().toUpperCase() as Privilege;
      if (!PRIVILEGES.includes(w)) throw new SqlError(`${w} is not a privilege here. Use SELECT, INSERT, UPDATE, DELETE or ALL.`);
      privs.push(w);
    } while (p.optSym(","));
  }
  p.word("ON");
  const t = getTable(db, p.word());
  if (!p.optWord("TO") && !p.optWord("FROM")) throw new SqlError(`${verb} … ON ${t.name} needs TO (or FROM) and a user name.`);
  const users = [p.word()];
  while (p.optSym(",")) users.push(p.word());
  p.end();
  for (const u of users) {
    if (key(u) === OWNER) throw new SqlError(`${OWNER} owns everything already.`);
    const perms = ((db.perms[key(u)] ??= {})[key(t.name)] ??= {});
    for (const pr of privs) {
      if (verb === "REVOKE") delete perms[pr];
      else perms[pr] = verb;
    }
  }
  const what = `${privs.join(", ")} on ${t.name}`;
  const who = users.join(", ");
  const message =
    verb === "GRANT"
      ? `${who} may now ${what}.`
      : verb === "DENY"
        ? `${who} is denied ${what}, even if a role such as PUBLIC grants it.`
        : `Any GRANT or DENY of ${what} for ${who} was removed.`;
  return { kind: "ok", statement: "", message, table: t.name };
}

function execute(db: Database, sql: string, user: string): Result {
  const p = new Parser(tokenize(sql));
  if (p.done()) throw new SqlError("Empty statement.");
  if (p.optWord("USE")) {
    const name = p.word();
    p.end();
    return { kind: "ok", statement: sql, message: `Using database ${name}. (This playground has one database, so USE has no further effect.)` };
  }
  const verb = p.word().toUpperCase();
  switch (verb) {
    case "CREATE":
      return createTable(db, p, user);
    case "DROP":
      return dropTable(db, p, user);
    case "ALTER":
      return alterTable(db, p, user);
    case "INSERT":
      return insert(db, p, user);
    case "SELECT":
      return select(db, p, user);
    case "DELETE":
      return deleteRows(db, p, user);
    case "UPDATE":
      return update(db, p, user);
    case "GRANT":
    case "REVOKE":
    case "DENY":
      return dcl(db, p, verb, user);
    default:
      throw new SqlError(`${verb} is not supported here. Try CREATE, ALTER, DROP, INSERT, SELECT, UPDATE, DELETE, GRANT, REVOKE or DENY.`);
  }
}

/**
 * Runs a script statement by statement. Each statement is atomic: if it fails,
 * the database is left exactly as it was before that statement.
 */
export function run(db: Database, script: string, user = OWNER): { db: Database; results: Result[] } {
  let current = db;
  const results: Result[] = [];
  let statements: string[];
  try {
    statements = splitStatements(script);
  } catch (e) {
    return { db, results: [{ kind: "error", statement: script, message: (e as Error).message }] };
  }
  for (const s of statements) {
    const draft = structuredClone(current);
    try {
      const r = execute(draft, s, user);
      results.push({ ...r, statement: s });
      current = draft;
    } catch (e) {
      results.push({ kind: "error", statement: s, message: e instanceof SqlError ? e.message : `Could not run this statement: ${(e as Error).message}` });
    }
  }
  return { db: current, results };
}
