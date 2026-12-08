/**
 * CSM 297 Database Concepts and Technologies I: mid-semester 2026 (CBE, fill in the blank).
 *
 * Transcribed from photos of the on-screen paper. The paper drew questions
 * from a pool, so some appeared on more than one page; each appears once here.
 * The answers were worked out against the course notes (Elmasri & Navathe
 * wording) because the paper itself shows no key.
 */

export type DatabaseMidsemTopic =
  | "intro"
  | "architecture"
  | "er-model"
  | "relational";

export const DATABASE_MIDSEM_TOPIC_LABELS: Record<DatabaseMidsemTopic, string> = {
  intro: "Databases & the DBMS",
  architecture: "Concepts & architecture",
  "er-model": "ER model",
  relational: "Relational model",
};

export type FillBlankQuestion = {
  id: string;
  topic: DatabaseMidsemTopic;
  /** The sentence with the gap written as "____". */
  prompt: string;
  /** The first entry is the model answer; the rest are also accepted. */
  answers: string[];
  explanation: string;
};

export const databaseMidsemQuestions: FillBlankQuestion[] = [
  {
    id: "db-ms-1",
    topic: "intro",
    prompt: "Data is defined as known facts that can be recorded and that have ____ meaning.",
    answers: ["implicit"],
    explanation: "From the very first definition in the notes: data are known facts that can be recorded and that have implicit meaning.",
  },
  {
    id: "db-ms-2",
    topic: "intro",
    prompt: "For a database to be accurate and reliable at all times, it must be a true reflection of the ____ that it represents; changes must be reflected as soon as possible.",
    answers: ["miniworld", "mini-world", "mini world", "universe of discourse", "UoD"],
    explanation: "A database represents some aspect of the real world, called the miniworld or universe of discourse (UoD).",
  },
  {
    id: "db-ms-3",
    topic: "intro",
    prompt: "The database definition and descriptive information stored in the database in the form of a catalog or dictionary is called ____.",
    answers: ["meta-data", "metadata", "meta data"],
    explanation: "The DBMS catalog stores the structure of each file, data types and constraints. That description of the data is meta-data.",
  },
  {
    id: "db-ms-4",
    topic: "intro",
    prompt: "A Database Management System (DBMS) is software that allows users to create, store, manage, and ____ databases.",
    answers: ["manipulate", "retrieve", "query", "access", "maintain"],
    explanation: "The DBMS is the general-purpose software for defining, constructing, manipulating and sharing databases. Manipulating covers querying, updating and reporting.",
  },
  {
    id: "db-ms-5",
    topic: "intro",
    prompt: "In traditional ____ processing, each user defines and implements the files needed for a specific software application as part of programming that application.",
    answers: ["file"],
    explanation: "Traditional file processing: the grade office and the accounts office each keep their own student files and programs, which leads to redundancy.",
  },
  {
    id: "db-ms-6",
    topic: "intro",
    prompt: "Programs written in different languages that cannot easily access each other's files suffer from ____ file formats.",
    answers: ["incompatible"],
    explanation: "Incompatible file formats are one of the limitations of the file-based approach: a COBOL program cannot easily read a C program's files.",
  },
  {
    id: "db-ms-7",
    topic: "intro",
    prompt: "In file-based systems, security requirements are added to the system in an ____ manner, making it difficult to enforce access constraints.",
    answers: ["ad hoc", "ad-hoc", "adhoc"],
    explanation: "With no central control, each application bolts on its own security piecemeal (ad hoc), so a consistent policy is hard to enforce.",
  },
  {
    id: "db-ms-8",
    topic: "intro",
    prompt: "The file-based limitation where programs are written to satisfy only particular functions, requiring a new program for every new requirement, is called ____ queries or proliferation of application programs.",
    answers: ["fixed"],
    explanation: "Fixed queries: every new question needs a new program, so the number of programs keeps growing.",
  },
  {
    id: "db-ms-9",
    topic: "intro",
    prompt: "The main characteristic of a database that allows changing data structures and storage organization without changing the DBMS access programs is called program-data ____.",
    answers: ["independence"],
    explanation: "Program-data independence: the structure lives in the catalog, not in the programs, so it can change without rewriting them.",
  },
  {
    id: "db-ms-10",
    topic: "intro",
    prompt: "____ is a state where every relation in a database remains consistent, and a DBMS provides methods and techniques to detect attempts to leave the database in an inconsistent state.",
    answers: ["consistency"],
    explanation: "Consistency is one of the DBMS characteristics: the system can detect and refuse changes that would break its rules.",
  },
  {
    id: "db-ms-11",
    topic: "intro",
    prompt: "Integrity refers to the maintenance and assurance that the data in a database are correct and ____.",
    answers: ["consistent"],
    explanation: "Integrity: the data are correct and consistent. Constraints are how a DBMS enforces it.",
  },
  {
    id: "db-ms-12",
    topic: "intro",
    prompt: "A DBMS provides a ____ query language as one of its key functions, as opposed to procedural programming.",
    answers: ["declarative", "non-procedural", "nonprocedural", "high-level"],
    explanation: "With a declarative language such as SQL you say what you want, not how to fetch it. The DBMS works out the how.",
  },
  {
    id: "db-ms-13",
    topic: "intro",
    prompt: "DBMS supports a multi-user environment and allows users to access and manipulate data in ____.",
    answers: ["parallel", "concurrently", "concurrency"],
    explanation: "Multi-user and concurrent access: many users work on the same data at the same time, with concurrency control keeping it correct.",
  },
  {
    id: "db-ms-14",
    topic: "intro",
    prompt: "____ control within the DBMS guarantees that each transaction is correctly executed or aborted.",
    answers: ["concurrency"],
    explanation: "Concurrency control makes sure each transaction either runs correctly or is aborted, as in the airline-seat example: one seat, one clerk at a time.",
  },
  {
    id: "db-ms-15",
    topic: "intro",
    prompt: "____ isolation is a property that determines when and how changes made by one operation become visible to other concurrent users and systems.",
    answers: ["transaction"],
    explanation: "Transaction isolation (the I in ACID) decides when one transaction's changes become visible to others.",
  },
  {
    id: "db-ms-16",
    topic: "intro",
    prompt: "The DBMS feature that takes internal actions on data is referred to as ____ processing.",
    answers: ["active"],
    explanation: "Active processing: triggers and active rules let the DBMS act on data by itself when events happen.",
  },
  {
    id: "db-ms-17",
    topic: "intro",
    prompt: "The Hierarchical and Network Models were introduced in the mid ____ and dominated database processing during the 1970s.",
    answers: ["1960s", "1960's", "60s", "1960"],
    explanation: "1960s: IMS (hierarchical) and CODASYL (network). Codd's relational model came in 1970.",
  },
  {
    id: "db-ms-18",
    topic: "intro",
    prompt: "The relational model enables programmers to view data ____ rather than physically.",
    answers: ["logically", "logical"],
    explanation: "Codd separated the logical organisation (schema) from the physical storage methods.",
  },
  {
    id: "db-ms-19",
    topic: "architecture",
    prompt: "The ____ database state refers to the database state when it is initially loaded into the system.",
    answers: ["initial"],
    explanation: "Empty state → initial state (first load) → current state after each update. Each valid state satisfies the schema.",
  },
  {
    id: "db-ms-20",
    topic: "er-model",
    prompt: "During the requirements collection and analysis step, database designers ____ prospective database users to understand and document their data requirements.",
    answers: ["interview"],
    explanation: "Step 1 of database design: designers interview prospective users to understand and document their data requirements.",
  },
  {
    id: "db-ms-21",
    topic: "er-model",
    prompt: "An entity-relationship (ER) model is a ____ schema that describes how entities are related in a database and serves as a blueprint for database implementation.",
    answers: ["conceptual"],
    explanation: "Taken word for word from the ER lecture notes: the ER model is a conceptual schema and a blueprint for the physical database.",
  },
  {
    id: "db-ms-22",
    topic: "er-model",
    prompt: "A collection of similar entities grouped together is called an entity ____, similar to a class in object-oriented languages.",
    answers: ["type", "set"],
    explanation: "Entity type (the class-like definition) / entity set (its current collection). Both words are used for a group of similar entities.",
  },
  {
    id: "db-ms-23",
    topic: "er-model",
    prompt: "A ____ attribute allows an entity to have multiple values for that attribute, such as Color of a CAR or PreviousDegrees of a STUDENT.",
    answers: ["multivalued", "multi-valued", "multi valued"],
    explanation: "Multivalued attributes are drawn as a double oval: {Color}, {PreviousDegrees}.",
  },
  {
    id: "db-ms-24",
    topic: "er-model",
    prompt: "In ER diagrams, each key attribute is ____ to distinguish it from other attributes.",
    answers: ["underlined"],
    explanation: "Key attributes have their names underlined inside the oval.",
  },
  {
    id: "db-ms-25",
    topic: "er-model",
    prompt: "Each attribute has a ____ set, also known as a data type, associated with it, such as integer, string, subrange, or enumerated type.",
    answers: ["value"],
    explanation: "The value set (domain) of an attribute lists the values it may take.",
  },
  {
    id: "db-ms-26",
    topic: "er-model",
    prompt: "Relationships of the same type are grouped or typed into a ____ type, such as WORKS_ON or MANAGES.",
    answers: ["relationship"],
    explanation: "A relationship type groups relationship instances of the same kind, such as all the WORKS_ON pairs.",
  },
  {
    id: "db-ms-27",
    topic: "er-model",
    prompt: "The current set of relationship instances represented in the database, reflecting the current state of a relationship type, is called the relationship ____.",
    answers: ["set"],
    explanation: "Relationship type = the schema-level definition; relationship set = the instances that exist right now.",
  },
  {
    id: "db-ms-28",
    topic: "er-model",
    prompt: "The relationship type connecting EMPLOYEE to DEPARTMENT for management purposes is called ____.",
    answers: ["MANAGES"],
    explanation: "In COMPANY, MANAGES is 1:1 between EMPLOYEE and DEPARTMENT, with the attribute Start_date. WORKS_FOR is the N:1 membership link.",
  },
  {
    id: "db-ms-29",
    topic: "er-model",
    prompt: "Entities of a weak entity type are identified by the combination of a ____ key of the weak entity type and the particular entity they are related to in the identifying entity type.",
    answers: ["partial"],
    explanation: "A weak entity has only a partial key (dashed underline), such as DEPENDENT's Dependent_name. It is unique only together with its owner's key.",
  },
  {
    id: "db-ms-30",
    topic: "relational",
    prompt: "A relation is a mathematical concept based on the ideas of ____.",
    answers: ["sets", "set", "set theory"],
    explanation: "A relation is a set of tuples, so rows have no inherent order and no duplicates.",
  },
  {
    id: "db-ms-31",
    topic: "relational",
    prompt: "In the formal model, the column header is called an ____ name.",
    answers: ["attribute"],
    explanation: "Informal → formal: table → relation, column header → attribute, row → tuple, set of allowed values → domain.",
  },
  {
    id: "db-ms-32",
    topic: "relational",
    prompt: "A row in the CUSTOMER relation consisting of four values is called a ____-tuple.",
    answers: ["4", "four"],
    explanation: "A tuple of n values is an n-tuple, so four values make a 4-tuple.",
  },
  {
    id: "db-ms-33",
    topic: "relational",
    prompt: "The ____ state is a subset of the Cartesian product of the domains of its attributes.",
    answers: ["relation"],
    explanation: "r(R) ⊆ dom(A1) × dom(A2) × … × dom(An): a relation state picks some of all the possible combinations.",
  },
  {
    id: "db-ms-34",
    topic: "relational",
    prompt: "If a relation has several candidate keys, one is chosen arbitrarily to be the ____ key.",
    answers: ["primary"],
    explanation: "One candidate key becomes the primary key (underlined); the rest stay unique keys.",
  },
  {
    id: "db-ms-35",
    topic: "relational",
    prompt: "Sometimes ____ or sequential numbers are assigned as keys to identify the rows in a table.",
    answers: ["row-ids", "row ids", "rowids", "row-id", "artificial keys", "surrogate keys"],
    explanation: "When no natural key is convenient, a row-id or sequence number is used as an artificial (surrogate) key.",
  },
  {
    id: "db-ms-36",
    topic: "relational",
    prompt: "There are three main types of constraints in the relational model: key constraints, entity integrity constraints, and ____ integrity constraints.",
    answers: ["referential"],
    explanation: "Key, entity integrity (no NULL primary key) and referential integrity (foreign keys must match an existing row or be NULL).",
  },
  {
    id: "db-ms-37",
    topic: "relational",
    prompt: "The ____ integrity constraint is specified between two relations and is used to maintain the consistency among tuples in the two relations.",
    answers: ["referential"],
    explanation: "Referential integrity works across two relations: a foreign key in one must refer to an existing primary key in the other.",
  },
  {
    id: "db-ms-38",
    topic: "relational",
    prompt: "The COMPANY database schema shown in the presentation contains ____ relation schemas.",
    answers: ["6", "six"],
    explanation: "EMPLOYEE, DEPARTMENT, DEPT_LOCATIONS, PROJECT, WORKS_ON and DEPENDENT: six relation schemas.",
  },
];

/** Lower-case, trim, and collapse spaces and punctuation so "Ad-hoc " matches "ad hoc". */
export function normaliseBlank(answer: string): string {
  return answer
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function isBlankCorrect(q: FillBlankQuestion, given: string): boolean {
  const g = normaliseBlank(given);
  if (!g) return false;
  return q.answers.some((a) => normaliseBlank(a) === g);
}
