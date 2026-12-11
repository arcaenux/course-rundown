/**
 * The CSM 297 database practice room: a concept map of the whole course, exam-style drills,
 * SQL missions graded against the in-browser engine (lib/database/miniSql.ts), and guided ER builds
 * (lib/database/erBuilder.ts), with the Hospital and Manufacturing assignments as extra modules.
 * tests/unit/databaseRoom.test.ts checks that every concept can be practised somewhere and that
 * every SQL mission can be completed.
 */
import { allowed, emptyDatabase, run, type Database, type Result } from "./miniSql";
import { databaseMidsemQuestions, isBlankCorrect, type DatabaseMidsemTopic } from "./midsemQuestions";
import { ER_DIAGRAMS } from "./erDiagrams";
import { isAttribute, type ERDiagramData } from "./er";
import { activePhases, phaseNodes, type PhaseId, type Verdict } from "./erBuilder";

/* ------------------------------------------------------------------ concepts */

export type DbGroup = "intro" | "architecture" | "er" | "relational" | "sql";
export const DB_GROUPS: { id: DbGroup; label: string }[] = [
  { id: "intro", label: "Databases & the DBMS" },
  { id: "architecture", label: "Concepts & architecture" },
  { id: "er", label: "ER modelling" },
  { id: "relational", label: "Relational model & constraints" },
  { id: "sql", label: "SQL: DDL, DML, DCL" },
];

const g = (group: DbGroup, list: [string, string][]) => list.map(([id, label]) => ({ id, label, group }));

export const DB_CONCEPTS = [
  ...g("intro", [
    ["data", "Data: known facts with implicit meaning"],
    ["database", "Database: a collection of related data"],
    ["miniworld", "Miniworld (universe of discourse)"],
    ["db-properties", "Represents the miniworld, logically coherent, has a purpose"],
    ["dbms", "DBMS and database system"],
    ["dbms-jobs", "Defining, constructing, manipulating, sharing"],
    ["catalog", "Catalog and meta-data"],
    ["file-processing", "Traditional file processing and its problems"],
    ["redundancy", "Redundancy and inconsistency"],
    ["self-describing", "Self-describing nature of a database system"],
    ["program-data-indep", "Program-data independence and data abstraction"],
    ["views", "Multiple views"],
    ["concurrency", "Sharing, concurrency control and transactions (ACID)"],
    ["db-users", "Database users: DBA, designers, end users"],
    ["history", "History: hierarchical, network, relational (Codd 1970), ER (Chen)"],
  ]),
  ...g("architecture", [
    ["data-model", "Data model: structure, constraints, operations"],
    ["model-categories", "Conceptual, representational and physical models"],
    ["schema-state", "Schema vs state (intension vs extension)"],
    ["schema-diagram", "Schema diagram and schema construct"],
    ["states", "Empty, initial, current and valid states"],
    ["three-schema", "Three-schema (ANSI-SPARC) architecture"],
    ["levels", "External, conceptual and internal levels"],
    ["mappings", "Mappings between levels"],
    ["physical-indep", "Physical data independence"],
    ["logical-indep", "Logical data independence"],
    ["centralised", "Centralised architecture"],
    ["two-tier", "Two-tier client/server, ODBC and JDBC"],
    ["three-tier", "Three-tier and n-tier (web) architectures"],
  ]),
  ...g("er", [
    ["design-phases", "Phases of database design"],
    ["entity", "Entity, entity type and entity set"],
    ["attr-simple", "Simple (atomic) attributes"],
    ["attr-composite", "Composite attributes"],
    ["attr-multi", "Multivalued attributes"],
    ["attr-derived", "Derived attributes"],
    ["attr-key", "Key attributes"],
    ["attr-null", "Value sets and NULL"],
    ["relationship", "Relationship type, set and instance"],
    ["degree", "Degree: binary and ternary"],
    ["recursive", "Recursive relationships and role names"],
    ["rel-attr", "Attributes of relationships"],
    ["cardinality", "Cardinality ratios 1:1, 1:N, M:N"],
    ["participation", "Total and partial participation"],
    ["weak-entity", "Weak entity type and owner"],
    ["identifying-rel", "Identifying relationship"],
    ["partial-key", "Partial key (discriminator)"],
    ["chen-notation", "Chen notation symbols"],
    ["model-a-scenario", "Modelling a full scenario from requirements"],
  ]),
  ...g("relational", [
    ["relation", "Relation, tuple, attribute"],
    ["domain", "Domain and atomic values"],
    ["degree-arity", "Degree (arity) and cardinality of a relation"],
    ["schema-vs-state-rel", "Relation schema vs relation state"],
    ["superkey", "Superkey"],
    ["candidate-key", "Candidate key"],
    ["primary-key", "Primary key"],
    ["domain-constraint", "Domain constraint"],
    ["key-constraint", "Key constraint"],
    ["entity-integrity", "Entity integrity"],
    ["referential-integrity", "Referential integrity and foreign keys"],
    ["on-delete", "ON DELETE: RESTRICT, CASCADE, SET NULL"],
  ]),
  ...g("sql", [
    ["sql-langs", "DDL, DML and DCL"],
    ["create-table", "CREATE TABLE"],
    ["data-types", "Data types: INT, DECIMAL, CHAR, VARCHAR, DATE"],
    ["not-null-unique", "NOT NULL and UNIQUE"],
    ["default", "DEFAULT values"],
    ["pk-fk-sql", "PRIMARY KEY and FOREIGN KEY … REFERENCES"],
    ["alter-drop", "ALTER TABLE and DROP TABLE"],
    ["insert", "INSERT"],
    ["select-where", "SELECT … FROM … WHERE"],
    ["and-isnull", "AND and IS NULL"],
    ["update-delete", "UPDATE and DELETE"],
    ["grant-revoke", "GRANT and REVOKE"],
    ["deny-public", "DENY and PUBLIC"],
  ]),
];
export type DbConcept = (typeof DB_CONCEPTS)[number];

/* ------------------------------------------------------------------ drills */

export type DbDrillTopic = "intro" | "architecture" | "er" | "relational" | "sql" | "midsem";
export const DB_DRILL_TOPICS: { id: DbDrillTopic; label: string }[] = [
  { id: "intro", label: "Databases & DBMS" },
  { id: "architecture", label: "Architecture" },
  { id: "er", label: "ER model" },
  { id: "relational", label: "Relational model" },
  { id: "sql", label: "SQL" },
  { id: "midsem", label: "Midsem 2026 paper" },
];

export type DbDrill = {
  id: string;
  topic: DbDrillTopic;
  prompt: string;
  options?: string[];
  correct?: number;
  answers?: string[];
  explain: string;
  concepts: string[];
};

let n = 0;
const mcq = (topic: DbDrillTopic, prompt: string, options: string[], correct: number, explain: string, concepts: string[]): DbDrill => ({
  id: `dbd${++n}`,
  topic,
  prompt,
  options,
  correct,
  explain,
  concepts,
});
const blank = (topic: DbDrillTopic, prompt: string, answers: string[], explain: string, concepts: string[]): DbDrill => ({
  id: `dbd${++n}`,
  topic,
  prompt,
  answers,
  explain,
  concepts,
});

/** Concepts each midsem question exercises, by its topic. */
const MIDSEM_CONCEPTS: Record<DatabaseMidsemTopic, string[]> = {
  intro: ["database"],
  architecture: ["three-schema"],
  "er-model": ["entity"],
  relational: ["relation"],
};

export const DB_DRILLS: DbDrill[] = [
  /* intro */
  blank("intro", "Data are known facts that can be recorded and that have ____ meaning.", ["implicit"], "The course's first definition: data are known facts with implicit meaning.", ["data"]),
  blank("intro", "A database is a collection of ____ data.", ["related"], "A database is a collection of related data.", ["database"]),
  mcq("intro", "The part of the real world a database represents is called the:", ["Catalog", "Miniworld (universe of discourse)", "Schema", "Domain"], 1, "Also called the universe of discourse (UoD). Changes to it are reflected in the database.", ["miniworld"]),
  mcq("intro", "Which is NOT one of the implicit properties of a database?", ["It represents some aspect of the real world", "It is logically coherent", "It is designed for a purpose", "It must be stored on one computer"], 3, "A database represents the miniworld, is logically coherent and has an intended purpose. Where it is stored doesn't matter.", ["db-properties"]),
  mcq("intro", "A DBMS is:", ["A collection of related data", "A general-purpose collection of programs to create and maintain a database", "A single table", "A query result"], 1, "The database plus the DBMS software together form a database system.", ["dbms"]),
  blank("intro", "The database together with the DBMS software is called a database ____.", ["system"], "Database + DBMS = database system.", ["dbms"]),
  mcq("intro", "Specifying the data types, structures and constraints of a database is called:", ["Constructing", "Defining", "Manipulating", "Sharing"], 1, "Defining. Constructing stores the data; manipulating queries and updates it; sharing allows simultaneous access.", ["dbms-jobs"]),
  blank("intro", "The DBMS stores the database definition in the ____, also called the data dictionary.", ["catalog", "catalogue"], "The catalog holds the meta-data.", ["catalog"]),
  blank("intro", "Data that describes other data is called ____.", ["meta-data", "metadata", "meta data"], "Meta-data, stored in the catalog.", ["catalog"]),
  mcq("intro", "In traditional file processing, the grades office and the accounts office each keep a student's address. This causes:", ["Data independence", "Redundancy, which can lead to inconsistency", "Concurrency control", "Data abstraction"], 1, "The same fact stored twice must be updated twice; if one copy is missed, the copies disagree.", ["file-processing", "redundancy"]),
  mcq("intro", "Because the catalog describes the structure of the database, a database system is said to be:", ["Self-describing", "Redundant", "Hierarchical", "Centralised"], 0, "The self-describing nature: the DBMS reads the catalog to learn the structure, so one DBMS can serve many databases.", ["self-describing"]),
  mcq("intro", "Changing how a file is stored without having to change the programs that use it is:", ["Program-data independence", "Redundancy", "A view", "Normalisation"], 0, "The structure lives in the catalog, not in the programs.", ["program-data-indep"]),
  mcq("intro", "A subset of the database, or virtual data derived from it, shown to one user group is a:", ["Schema", "View", "Domain", "Tuple"], 1, "Multiple views: each user sees only what they need.", ["views"]),
  mcq("intro", "What does the I in ACID stand for?", ["Integrity", "Isolation", "Independence", "Indexing"], 1, "Atomicity, Consistency, Isolation, Durability.", ["concurrency"]),
  mcq("intro", "Which component makes sure that two users updating the same data at once leave it correct?", ["Concurrency control", "The catalog", "A view", "The schema diagram"], 0, "Concurrency control lets many users share data safely.", ["concurrency"]),
  mcq("intro", "The person responsible for authorising access, coordinating use and acquiring resources for the database is the:", ["End user", "Database administrator (DBA)", "Application programmer", "System analyst"], 1, "The DBA administers the database and the DBMS.", ["db-users"]),
  mcq("intro", "Who proposed the relational model, and when?", ["Chen, 1976", "Codd, 1970", "Bachman, 1960s", "Stallman, 1983"], 1, "E. F. Codd in 1970. Chen proposed the ER model in 1976; Bachman led the network (CODASYL) model.", ["history"]),
  mcq("intro", "Early hierarchical and network systems made programs depend on the physical structure because they:", ["Used SQL", "Navigated pointers between records", "Had no files", "Used views"], 1, "Programs had to know how records were linked by pointers.", ["history"]),

  /* architecture */
  mcq("architecture", "A data model is a collection of concepts to describe:", ["Only the data values", "The structure of a database, its constraints and (usually) operations", "The hardware", "The users"], 1, "Structure (data types, relationships), constraints, and basic operations.", ["data-model"]),
  mcq("architecture", "The ER model is an example of which category of data model?", ["Physical", "Representational", "Conceptual (high-level)", "Hierarchical"], 2, "ER: conceptual. Relational: representational (implementation). Record formats: physical.", ["model-categories"]),
  mcq("architecture", "The relational model is an example of a:", ["Conceptual model", "Representational (implementation) model", "Physical model", "Network model"], 1, "It can be understood by users and implemented directly.", ["model-categories"]),
  mcq("architecture", "The description of a database, specified in design and rarely changed, is the:", ["Database state", "Database schema", "Snapshot", "Extension"], 1, "The schema (intension). The state (extension) is the data at one moment.", ["schema-state"]),
  blank("architecture", "The database schema is also called the ____; a database state is also called the extension.", ["intension"], "Schema = intension; state = extension.", ["schema-state"]),
  mcq("architecture", "Each object in a schema, such as STUDENT or COURSE, is a:", ["Schema construct", "Tuple", "Domain", "View"], 0, "A displayed schema is a schema diagram; each object in it is a schema construct.", ["schema-diagram"]),
  mcq("architecture", "The database state when data is first loaded is the:", ["Empty state", "Initial state", "Current state", "Valid state"], 1, "Empty (schema only) → initial (first load) → current (after each update).", ["states"]),
  mcq("architecture", "The three-schema architecture is also called the:", ["ANSI-SPARC architecture", "Client/server architecture", "CODASYL architecture", "n-tier architecture"], 0, "ANSI-SPARC.", ["three-schema"]),
  mcq("architecture", "Which level describes the whole database for a community of users, hiding storage details?", ["External", "Conceptual", "Internal", "Physical"], 1, "Conceptual. External = user views; internal = physical storage and access paths.", ["levels"]),
  mcq("architecture", "User views are described at the:", ["Internal level", "Conceptual level", "External level", "Physical level"], 2, "Each external schema is one user group's view.", ["levels", "views"]),
  mcq("architecture", "Requests and results passing between levels are transformed by:", ["Views", "Mappings", "Domains", "Triggers"], 1, "The external/conceptual and conceptual/internal mappings.", ["mappings"]),
  mcq("architecture", "Adding an index or moving files to new disks without changing the conceptual schema shows:", ["Logical data independence", "Physical data independence", "Redundancy", "Concurrency"], 1, "Physical data independence: only the internal schema changes.", ["physical-indep"]),
  mcq("architecture", "Adding an attribute to the conceptual schema without changing external schemas or programs shows:", ["Logical data independence", "Physical data independence", "Entity integrity", "Normalisation"], 0, "Logical data independence, harder to achieve than physical.", ["logical-indep"]),
  mcq("architecture", "In a centralised architecture, the terminals:", ["Run the DBMS", "Only display; all processing is on the mainframe", "Hold the data", "Run the business logic"], 1, "Dumb terminals had no processing power.", ["centralised"]),
  mcq("architecture", "In a two-tier client/server architecture, the client talks to the DBMS through a standard API such as:", ["HTTP", "ODBC or JDBC", "FTP", "SMTP"], 1, "ODBC (Open Database Connectivity) or JDBC for Java.", ["two-tier"]),
  mcq("architecture", "In a three-tier architecture, the middle tier:", ["Stores the data", "Holds the business rules and checks credentials", "Only displays pages", "Is the disk"], 1, "The application/web server sits between the client and the database server.", ["three-tier"]),

  /* ER */
  mcq("er", "Order the phases of database design:", ["Logical, conceptual, physical, requirements", "Requirements, conceptual, logical, physical", "Conceptual, requirements, physical, logical", "Physical, logical, conceptual, requirements"], 1, "Requirements collection & analysis → conceptual design (ER) → logical design (data model mapping) → physical design.", ["design-phases"]),
  blank("er", "Logical design is also called data model ____.", ["mapping"], "Turning the conceptual schema into the DBMS's model, usually relational.", ["design-phases"]),
  mcq("er", "A collection of entities that have the same attributes is an:", ["Entity type", "Entity instance", "Attribute", "Relationship"], 0, "Entity type (its current members form the entity set).", ["entity"]),
  mcq("er", "Name made of Fname, Minit and Lname is a:", ["Multivalued attribute", "Composite attribute", "Derived attribute", "Key attribute"], 1, "Composite: it divides into parts.", ["attr-composite"]),
  mcq("er", "A doctor's several phone numbers form a:", ["Composite attribute", "Multivalued attribute", "Derived attribute", "Simple attribute"], 1, "Multivalued: drawn as a double oval, {Phone}.", ["attr-multi"]),
  mcq("er", "Age, calculated from Birth_date, is a:", ["Derived attribute", "Key attribute", "Multivalued attribute", "Composite attribute"], 0, "Derived: drawn as a dashed oval.", ["attr-derived"]),
  mcq("er", "In Chen notation a key attribute is:", ["A double oval", "Underlined", "A dashed oval", "A diamond"], 1, "Underlined name. A partial key has a dashed underline.", ["attr-key", "chen-notation"]),
  mcq("er", "An attribute that cannot be divided further is:", ["Composite", "Simple (atomic)", "Multivalued", "Derived"], 1, "Simple or atomic.", ["attr-simple"]),
  mcq("er", "When an attribute value is not applicable or unknown, it is:", ["Zero", "NULL", "A derived value", "A key"], 1, "NULL. Each attribute takes values from its value set (domain).", ["attr-null"]),
  mcq("er", "The number of entity types taking part in a relationship type is its:", ["Cardinality", "Degree", "Participation", "Arity of the entity"], 1, "Degree: binary (2), ternary (3).", ["degree"]),
  mcq("er", "A relationship between DOCTOR and DOCTOR (consultant supervises junior) is:", ["Ternary", "Recursive, with role names", "Identifying", "Derived"], 1, "Recursive (unary) relationship; role names tell the sides apart.", ["recursive"]),
  mcq("er", "A doctor treats a patient on a date with a diagnosis. Date and Diagnosis belong to:", ["DOCTOR", "PATIENT", "The TREATS relationship", "Neither: drop them"], 2, "They describe one doctor–patient pairing, so they are attributes of the M:N relationship.", ["rel-attr"]),
  mcq("er", "Each employee works for one department; a department has many employees. WORKS_FOR (EMPLOYEE:DEPARTMENT) is:", ["1:1", "1:N", "N:1", "M:N"], 2, "Many employees, one department.", ["cardinality"]),
  mcq("er", "Every department must have a manager. DEPARTMENT's participation in MANAGES is:", ["Partial", "Total, drawn as a double line", "Recursive", "Derived"], 1, "Total participation (existence dependency), a double line.", ["participation"]),
  mcq("er", "An entity type with no key attribute of its own is a:", ["Strong entity", "Weak entity", "Relationship", "Composite attribute"], 1, "Weak entity type: a double rectangle, identified through its owner.", ["weak-entity"]),
  mcq("er", "The relationship that links a weak entity to its owner is drawn as a:", ["Single diamond", "Double diamond", "Double oval", "Dashed oval"], 1, "The identifying relationship: a double diamond.", ["identifying-rel"]),
  blank("er", "The attribute that distinguishes weak entities of the same owner is the ____ key.", ["partial"], "Partial key (discriminator), dashed underline.", ["partial-key"]),
  mcq("er", "Ward 1 in Cardiology and Ward 1 in Maternity are different wards. So WARD is:", ["A strong entity with key Ward_no", "A weak entity owned by DEPARTMENT, partial key Ward_no", "A relationship", "A multivalued attribute"], 1, "From the Hospital assignment's marking notes.", ["weak-entity", "partial-key", "model-a-scenario"]),

  /* relational */
  mcq("relational", "In the relational model, a row is called a:", ["Domain", "Tuple", "Attribute", "Relation"], 1, "Row = tuple, column header = attribute, table = relation.", ["relation"]),
  mcq("relational", "A set of atomic values from which an attribute takes its values is a:", ["Domain", "Tuple", "Key", "State"], 0, "Domain, e.g. the set of valid phone numbers.", ["domain"]),
  mcq("relational", "The number of attributes of a relation is its:", ["Cardinality", "Degree (arity)", "Domain", "Key"], 1, "Degree. The number of tuples is the cardinality.", ["degree-arity"]),
  mcq("relational", "R(A₁, …, Aₙ) with a name and attribute list is a:", ["Relation state", "Relation schema", "Tuple", "Domain"], 1, "The schema; r(R), a set of tuples, is the state.", ["schema-vs-state-rel"]),
  mcq("relational", "Any set of attributes whose values are unique for every tuple is a:", ["Superkey", "Foreign key", "Domain", "Partial key"], 0, "A superkey. A minimal superkey is a key (candidate key).", ["superkey"]),
  mcq("relational", "A minimal superkey is a:", ["Foreign key", "Candidate key", "Composite attribute", "Tuple"], 1, "Remove any attribute and it is no longer unique. One candidate key is chosen as the primary key.", ["candidate-key", "primary-key"]),
  mcq("relational", "'No primary key value can be NULL' is the:", ["Referential integrity constraint", "Entity integrity constraint", "Domain constraint", "Key constraint"], 1, "Entity integrity.", ["entity-integrity"]),
  mcq("relational", "A foreign key value must match an existing primary key value in the referenced relation or be NULL. This is:", ["Entity integrity", "Referential integrity", "Domain constraint", "Key constraint"], 1, "Referential integrity.", ["referential-integrity"]),
  mcq("relational", "Inserting '30/01/1990' into a DATE column breaks the:", ["Domain constraint", "Key constraint", "Entity integrity", "Referential integrity"], 0, "Each value must come from the attribute's domain.", ["domain-constraint"]),
  mcq("relational", "Two tuples with the same primary key value break the:", ["Key constraint", "Domain constraint", "Referential integrity", "Entity integrity"], 0, "Key values must be unique.", ["key-constraint"]),
  mcq("relational", "Deleting a department that employees reference sets their Dno to NULL. The foreign key was declared:", ["ON DELETE RESTRICT", "ON DELETE CASCADE", "ON DELETE SET NULL", "UNIQUE"], 2, "SET NULL. CASCADE deletes the employees; RESTRICT refuses the delete.", ["on-delete"]),

  /* SQL */
  mcq("sql", "CREATE, ALTER and DROP belong to:", ["DML", "DDL", "DCL", "TCL"], 1, "Data Definition Language. INSERT/SELECT/UPDATE/DELETE are DML; GRANT/REVOKE/DENY are DCL.", ["sql-langs"]),
  mcq("sql", "GRANT and REVOKE belong to:", ["DDL", "DML", "DCL", "None"], 2, "Data Control Language.", ["sql-langs", "grant-revoke"]),
  mcq("sql", "Which type stores exactly 9 characters, padding if shorter?", ["VARCHAR(9)", "CHAR(9)", "INT", "DECIMAL(9)"], 1, "CHAR(n) is fixed length; VARCHAR(n) is variable up to n.", ["data-types"]),
  mcq("sql", "DECIMAL(10,2) allows:", ["10 digits before the point", "10 digits in total, 2 after the point", "2 digits in total", "Text of length 10"], 1, "Precision 10, scale 2.", ["data-types"]),
  mcq("sql", "Which makes Dname required and unique?", ["Dname VARCHAR(15) UNIQUE NOT NULL", "Dname VARCHAR(15) DEFAULT NULL", "Dname KEY", "Dname REQUIRED"], 0, "NOT NULL forbids NULL; UNIQUE forbids duplicates.", ["not-null-unique"]),
  mcq("sql", "Dno INT DEFAULT 1 means:", ["Dno must be 1", "If an INSERT gives no Dno, it becomes 1", "Dno is the key", "Dno can't change"], 1, "The default is used when no value is given.", ["default"]),
  mcq("sql", "Which declares a foreign key?", ["FOREIGN KEY (Dno) REFERENCES DEPARTMENT(Dnumber)", "PRIMARY KEY (Dno)", "UNIQUE (Dno)", "CHECK (Dno)"], 0, "FOREIGN KEY (cols) REFERENCES table(cols), optionally with ON DELETE.", ["pk-fk-sql"]),
  mcq("sql", "To add an Email column to EMPLOYEE:", ["ALTER TABLE EMPLOYEE ADD Email VARCHAR(40);", "UPDATE EMPLOYEE ADD Email;", "INSERT COLUMN Email;", "CREATE Email IN EMPLOYEE;"], 0, "ALTER TABLE … ADD column.", ["alter-drop"]),
  mcq("sql", "Why is WHERE Super_ssn = NULL wrong?", ["NULL is never equal to anything; use IS NULL", "Super_ssn can't be NULL", "= is not SQL", "It deletes rows"], 0, "Comparisons with NULL are unknown. Use IS NULL / IS NOT NULL.", ["and-isnull"]),
  blank("sql", "To show only the rows that meet a condition, add a ____ clause to SELECT.", ["WHERE"], "SELECT columns FROM table WHERE condition.", ["select-where"]),
  mcq("sql", "Which changes existing rows?", ["INSERT", "UPDATE", "ALTER", "GRANT"], 1, "UPDATE … SET … WHERE … changes values; ALTER changes structure.", ["update-delete"]),
  mcq("sql", "PUBLIC has SELECT on EMPLOYEE and kofi has been DENIED SELECT. Can kofi read EMPLOYEE?", ["Yes, PUBLIC wins", "No, DENY overrides the grant", "Only on Mondays", "Only with UPDATE"], 1, "DENY beats GRANT, including grants to PUBLIC.", ["deny-public"]),
  mcq("sql", "REVOKE SELECT ON EMPLOYEE FROM kofi (after a DENY) does what?", ["Denies again", "Removes kofi's DENY entry, so the PUBLIC grant applies again", "Deletes the table", "Grants ALL"], 1, "REVOKE removes a previous GRANT or DENY.", ["grant-revoke", "deny-public"]),
  mcq("sql", "Which adds a new row?", ["INSERT INTO EMPLOYEE VALUES (…);", "ADD ROW EMPLOYEE (…);", "UPDATE EMPLOYEE NEW (…);", "CREATE ROW (…);"], 0, "INSERT INTO table [(cols)] VALUES (…).", ["insert"]),

  /* The 2026 midsem paper, as it was set. */
  ...databaseMidsemQuestions.map(
    (q): DbDrill => ({ id: q.id, topic: "midsem", prompt: q.prompt, answers: q.answers, explain: q.explanation, concepts: MIDSEM_CONCEPTS[q.topic] })
  ),
];

export function isDbDrillCorrect(d: DbDrill, given: string | number): boolean {
  if (d.options) return given === d.correct;
  return isBlankCorrect({ id: d.id, topic: "intro", prompt: d.prompt, answers: d.answers ?? [], explanation: "" }, String(given));
}

/* ------------------------------------------------------------------ SQL missions */

export type SqlLogEntry = { sql: string; user: string; result: Result };
export type SqlCtx = { db: Database; log: SqlLogEntry[] };
export type SqlTask = { text: string; hint: string; concepts: string[]; check: (c: SqlCtx) => boolean };
export type SqlMission = { id: string; title: string; summary: string; setup?: string; starter: string; users?: string[]; tasks: SqlTask[] };

const T = (db: Database, name: string) => db.tables[name.toLowerCase()];
const col = (db: Database, table: string, name: string) => T(db, table)?.columns.find((c) => c.name.toLowerCase() === name.toLowerCase());
const ok = (c: SqlCtx, re: RegExp, user?: string) => c.log.some((l) => l.result.kind !== "error" && re.test(l.sql) && (!user || l.user === user));
const err = (c: SqlCtx, re: RegExp, user?: string) => c.log.some((l) => l.result.kind === "error" && re.test(l.result.message) && (!user || l.user === user));
const rowsFrom = (c: SqlCtx, re: RegExp, test?: (r: Extract<Result, { kind: "rows" }>) => boolean) =>
  c.log.some((l) => l.result.kind === "rows" && re.test(l.sql) && (!test || test(l.result)));
const sameCols = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x.toLowerCase() === b[i].toLowerCase());
const t = (text: string, hint: string, concepts: string[], check: SqlTask["check"]): SqlTask => ({ text, hint, concepts, check });

const TABLES = `CREATE TABLE DEPARTMENT (
  Dnumber INT NOT NULL,
  Dname   VARCHAR(15) NOT NULL UNIQUE,
  PRIMARY KEY (Dnumber)
);
CREATE TABLE EMPLOYEE (
  Ssn    CHAR(9) NOT NULL,
  Fname  VARCHAR(15) NOT NULL,
  Lname  VARCHAR(15) NOT NULL,
  Bdate  DATE,
  Salary DECIMAL(10,2),
  Dno    INT DEFAULT 1,
  PRIMARY KEY (Ssn),
  FOREIGN KEY (Dno) REFERENCES DEPARTMENT(Dnumber)
);`;
const DATA = `INSERT INTO DEPARTMENT VALUES (1, 'Headquarters'), (4, 'Administration'), (5, 'Research');
INSERT INTO EMPLOYEE VALUES ('123456789', 'John', 'Smith', '1965-01-09', 30000, 5);
INSERT INTO EMPLOYEE VALUES ('333445555', 'Franklin', 'Wong', '1955-12-08', 40000, 5);
INSERT INTO EMPLOYEE VALUES ('999887777', 'Alicia', 'Zelaya', '1968-01-19', 25000, 4);
INSERT INTO EMPLOYEE VALUES ('888665555', 'James', 'Borg', '1937-11-10', 55000, NULL);`;

export const SQL_MISSIONS: SqlMission[] = [
  {
    id: "ddl",
    title: "Define the tables (DDL)",
    summary: "CREATE TABLE with data types, PRIMARY KEY, NOT NULL, UNIQUE, DEFAULT and a FOREIGN KEY with an ON DELETE rule.",
    starter: "-- Create DEPARTMENT first: EMPLOYEE will reference it.\nCREATE TABLE DEPARTMENT (\n  Dnumber INT NOT NULL,\n  \n);",
    tasks: [
      t("Create DEPARTMENT with Dnumber INT as its primary key", "CREATE TABLE DEPARTMENT ( Dnumber INT NOT NULL, …, PRIMARY KEY (Dnumber) );", ["create-table", "pk-fk-sql", "primary-key"], (c) => sameCols(T(c.db, "DEPARTMENT")?.pk ?? [], ["Dnumber"])),
      t("Give DEPARTMENT a Dname VARCHAR(15) that is NOT NULL and UNIQUE", "Dname VARCHAR(15) NOT NULL UNIQUE", ["not-null-unique", "data-types"], (c) => !!col(c.db, "DEPARTMENT", "Dname")?.notNull && !!T(c.db, "DEPARTMENT")?.uniques.some((u) => sameCols(u, ["Dname"]))),
      t("Create EMPLOYEE with Ssn CHAR(9) as its primary key", "Ssn CHAR(9) NOT NULL, … PRIMARY KEY (Ssn)", ["create-table", "data-types", "primary-key"], (c) => sameCols(T(c.db, "EMPLOYEE")?.pk ?? [], ["Ssn"]) && col(c.db, "EMPLOYEE", "Ssn")?.type.base === "CHAR"),
      t("Give EMPLOYEE a Salary DECIMAL(10,2) and a Bdate DATE", "Salary DECIMAL(10,2), Bdate DATE", ["data-types"], (c) => col(c.db, "EMPLOYEE", "Salary")?.type.base === "DECIMAL" && col(c.db, "EMPLOYEE", "Bdate")?.type.base === "DATE"),
      t("Give EMPLOYEE a Dno INT with DEFAULT 1", "Dno INT DEFAULT 1", ["default"], (c) => col(c.db, "EMPLOYEE", "Dno")?.default === 1),
      t("Make Dno a foreign key to DEPARTMENT(Dnumber)", "FOREIGN KEY (Dno) REFERENCES DEPARTMENT(Dnumber)", ["pk-fk-sql", "referential-integrity"], (c) => !!T(c.db, "EMPLOYEE")?.fks.some((f) => f.refTable.toLowerCase() === "department")),
      t("Choose ON DELETE SET NULL or ON DELETE CASCADE for it", "… REFERENCES DEPARTMENT(Dnumber) ON DELETE SET NULL", ["on-delete"], (c) => !!T(c.db, "EMPLOYEE")?.fks.some((f) => f.onDelete !== "RESTRICT")),
    ],
  },
  {
    id: "alter",
    title: "Change the structure (ALTER, DROP)",
    summary: "Add and drop columns, and see why a referenced table can't be dropped.",
    setup: TABLES,
    starter: "ALTER TABLE EMPLOYEE ADD Email VARCHAR(40);",
    tasks: [
      t("Add an Email VARCHAR(40) column to EMPLOYEE", "ALTER TABLE EMPLOYEE ADD Email VARCHAR(40);", ["alter-drop"], (c) => !!col(c.db, "EMPLOYEE", "Email")),
      t("Drop the Bdate column", "ALTER TABLE EMPLOYEE DROP COLUMN Bdate;", ["alter-drop"], (c) => !!T(c.db, "EMPLOYEE") && !col(c.db, "EMPLOYEE", "Bdate")),
      t("Try to DROP the DEPARTMENT table and read why it is refused", "DROP TABLE DEPARTMENT;", ["alter-drop", "referential-integrity"], (c) => err(c, /Cannot drop DEPARTMENT/i)),
      t("Create a PROJECT table, then drop it", "CREATE TABLE PROJECT (Pnumber INT, PRIMARY KEY (Pnumber)); DROP TABLE PROJECT;", ["create-table", "alter-drop"], (c) => ok(c, /^\s*DROP\s+TABLE\s+PROJECT/i) && !T(c.db, "PROJECT")),
    ],
  },
  {
    id: "dml",
    title: "Insert and query (DML)",
    summary: "INSERT rows, SELECT with WHERE, AND and IS NULL, then UPDATE and DELETE.",
    setup: `${TABLES}\nINSERT INTO DEPARTMENT VALUES (1, 'Headquarters'), (4, 'Administration'), (5, 'Research');`,
    starter: "INSERT INTO EMPLOYEE VALUES ('123456789', 'John', 'Smith', '1965-01-09', 30000, 5);\nSELECT * FROM EMPLOYEE;",
    tasks: [
      t("Insert at least three employees", "INSERT INTO EMPLOYEE VALUES ('333445555', 'Franklin', 'Wong', '1955-12-08', 40000, 5);", ["insert"], (c) => c.log.filter((l) => l.result.kind === "ok" && /^\s*INSERT\s+INTO\s+EMPLOYEE/i.test(l.sql)).length >= 3),
      t("Insert an employee with no department (Dno NULL)", "… , NULL);", ["insert", "attr-null"], (c) => !!T(c.db, "EMPLOYEE")?.rows.some((r) => r.Dno === null)),
      t("Show every employee", "SELECT * FROM EMPLOYEE;", ["select-where"], (c) => rowsFrom(c, /SELECT\s+\*\s+FROM\s+EMPLOYEE/i)),
      t("Show only the first and last names of employees earning more than 30000", "SELECT Fname, Lname FROM EMPLOYEE WHERE Salary > 30000;", ["select-where"], (c) =>
        rowsFrom(c, /WHERE\s+Salary\s*>/i, (r) => sameCols(r.columns, ["Fname", "Lname"]))
      ),
      t("Combine two conditions with AND", "SELECT * FROM EMPLOYEE WHERE Dno = 5 AND Salary > 30000;", ["and-isnull"], (c) => rowsFrom(c, /WHERE.+\bAND\b/i)),
      t("Find the employees with no department", "SELECT * FROM EMPLOYEE WHERE Dno IS NULL;", ["and-isnull", "attr-null"], (c) => rowsFrom(c, /IS\s+NULL/i, (r) => r.rows.length > 0)),
      t("Give one employee a raise with UPDATE", "UPDATE EMPLOYEE SET Salary = 45000 WHERE Ssn = '333445555';", ["update-delete"], (c) => c.log.some((l) => l.result.kind === "ok" && /^\s*UPDATE/i.test(l.sql) && /^[1-9]\d* rows? updated/.test(l.result.message))),
      t("Delete one employee", "DELETE FROM EMPLOYEE WHERE Ssn = '123456789';", ["update-delete"], (c) => c.log.some((l) => l.result.kind === "ok" && /^\s*DELETE/i.test(l.sql) && /^[1-9]\d* rows? deleted/.test(l.result.message))),
    ],
  },
  {
    id: "constraints",
    title: "Break the constraints",
    summary: "Make the DBMS refuse each kind of invalid change, and read which constraint it enforces.",
    setup: `${TABLES}\n${DATA}`,
    starter: "-- Each of these is refused for a different reason. Change them to try your own.\nINSERT INTO EMPLOYEE VALUES ('123456789', 'Ama', 'Mensah', '1990-03-01', 28000, 1);",
    tasks: [
      t("Insert a second employee with an existing Ssn (key constraint)", "INSERT INTO EMPLOYEE VALUES ('123456789', …);", ["key-constraint", "primary-key"], (c) => err(c, /Key constraint \(PRIMARY KEY\)/)),
      t("Insert a department with an existing name (UNIQUE)", "INSERT INTO DEPARTMENT VALUES (7, 'Research');", ["key-constraint", "not-null-unique"], (c) => err(c, /Key constraint \(UNIQUE\)/)),
      t("Insert an employee with a NULL Ssn (entity integrity)", "INSERT INTO EMPLOYEE VALUES (NULL, 'Kofi', 'Boateng', '1992-07-14', 31000, 1);", ["entity-integrity"], (c) => err(c, /Entity integrity/)),
      t("Leave out a NOT NULL value (Fname)", "INSERT INTO EMPLOYEE VALUES ('444444444', NULL, 'Asante', '1990-01-30', 26000, 1);", ["not-null-unique"], (c) => err(c, /NOT NULL constraint/)),
      t("Insert an employee in department 7, which doesn't exist (referential integrity)", "… , 7);", ["referential-integrity"], (c) => err(c, /does not match any/)),
      t("Insert a date in the wrong format (domain constraint)", "'30/01/1990' instead of '1990-01-30'", ["domain-constraint", "domain"], (c) => err(c, /Domain constraint/)),
      t("Delete a department that employees still reference (RESTRICT)", "DELETE FROM DEPARTMENT WHERE Dnumber = 5;", ["on-delete", "referential-integrity"], (c) => err(c, /ON DELETE RESTRICT/)),
    ],
  },
  {
    id: "dcl",
    title: "Permissions (DCL)",
    summary: "GRANT, REVOKE and DENY, and run statements as other users to test them.",
    setup: `${TABLES}\n${DATA}`,
    users: ["dbo", "ama", "kofi"],
    starter: "-- Switch \"Run as\" to kofi and try this first:\nSELECT * FROM EMPLOYEE;",
    tasks: [
      t("As kofi, try to read EMPLOYEE before any GRANT", "Run as kofi: SELECT * FROM EMPLOYEE;", ["grant-revoke"], (c) => err(c, /Permission denied/, "kofi")),
      t("As dbo, let everyone read EMPLOYEE", "GRANT SELECT ON EMPLOYEE TO PUBLIC;", ["grant-revoke", "deny-public"], (c) => c.db.perms.public?.employee?.SELECT === "GRANT"),
      t("Let ama insert and update employees", "GRANT INSERT, UPDATE ON EMPLOYEE TO ama;", ["grant-revoke"], (c) => allowed(c.db, "ama", "EMPLOYEE", "INSERT") && allowed(c.db, "ama", "EMPLOYEE", "UPDATE")),
      t("As ama, insert an employee", "Run as ama: INSERT INTO EMPLOYEE VALUES ('555555555', 'Ama', 'Mensah', '1990-03-01', 28000, 1);", ["insert", "grant-revoke"], (c) => ok(c, /^\s*INSERT/i, "ama")),
      t("DENY kofi SELECT, even though PUBLIC has it, and check he is refused", "DENY SELECT ON EMPLOYEE TO kofi; then run as kofi", ["deny-public"], (c) => c.db.perms.kofi?.employee?.SELECT === "DENY" || (ok(c, /^\s*DENY/i) && err(c, /Permission denied/, "kofi"))),
      t("REVOKE the DENY so kofi can read again", "REVOKE SELECT ON EMPLOYEE FROM kofi;", ["grant-revoke", "deny-public"], (c) => ok(c, /^\s*DENY/i) && ok(c, /^\s*REVOKE/i) && allowed(c.db, "kofi", "EMPLOYEE", "SELECT")),
    ],
  },
];

/** A mission's starting database. */
export function missionStart(m: SqlMission): Database {
  return m.setup ? run(emptyDatabase(), m.setup).db : emptyDatabase();
}

/* ------------------------------------------------------------------ ER builds */

export type ErBuildId = "notation" | "company" | "hospital" | "manufacturing";
export const ER_BUILDS: { id: ErBuildId; title: string; summary: string }[] = [
  { id: "notation", title: "Notation warm-up", summary: "Every Chen symbol in one small diagram: entities, a weak entity, keys, composite, multivalued and derived attributes." },
  { id: "company", title: "The COMPANY database", summary: "The textbook diagram: departments, employees, projects, supervision and dependents." },
  { id: "hospital", title: "Assignment: HOSPITAL", summary: "The full Hospital assignment." },
  { id: "manufacturing", title: "Assignment: ADANSI MANUFACTURING", summary: "The full Manufacturing assignment." },
];

/** The concepts a finished phase of a build has practised, judged from what the model contains. */
export function buildConcepts(model: ERDiagramData, phase: PhaseId): string[] {
  const nodes = phaseNodes(model, phase);
  const out = new Set<string>(["chen-notation"]);
  if (phase === "entities") {
    out.add("entity");
    if (nodes.some((x) => x.kind === "weak")) out.add("weak-entity");
  }
  if (phase === "attributes" || phase === "relattrs") {
    for (const x of nodes) {
      if (x.kind === "key") out.add("attr-key");
      if (x.kind === "partial") out.add("partial-key");
      if (x.kind === "multi") out.add("attr-multi");
      if (x.kind === "derived") out.add("attr-derived");
      if (x.kind === "attr") out.add("attr-simple");
      if (model.nodes.some((c) => c.parent === x.id && isAttribute(c.kind))) out.add("attr-composite");
    }
    if (phase === "relattrs") out.add("rel-attr");
  }
  if (phase === "relationships") {
    out.add("relationship").add("cardinality").add("participation").add("degree");
    if (nodes.some((x) => x.kind === "idrel")) out.add("identifying-rel");
    if (model.links.some((l) => l.role)) out.add("recursive");
  }
  return [...out];
}

/** Phases of a build whose every part is correct. */
export function finishedPhases(model: ERDiagramData, verdicts: Map<string, Verdict>): PhaseId[] {
  return activePhases(model)
    .filter((p) => phaseNodes(model, p.id).every((x) => verdicts.get(x.id)?.ok))
    .map((p) => p.id);
}

export const ER_BUILD_MODELS: Record<ErBuildId, ERDiagramData> = ER_DIAGRAMS;
