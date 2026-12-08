import type { ERDiagramData, ERKind, ERLink, ERNode } from "./er";

// Small builders keep the coordinate tables readable.
const ent = (id: string, label: string, x: number, y: number, step = 0, note?: string): ERNode => ({ id, label, kind: "entity", x, y, step, note });
const weak = (id: string, label: string, x: number, y: number, step: number, note?: string): ERNode => ({ id, label, kind: "weak", x, y, step, note });
const rel = (id: string, label: string, x: number, y: number, step: number, note?: string, kind: ERKind = "rel"): ERNode => ({
  id,
  label,
  kind,
  x,
  y,
  step,
  note,
});
const att = (id: string, label: string, x: number, y: number, parent: string, kind: ERKind = "attr", step?: number, note?: string): ERNode => ({
  id,
  label,
  kind,
  x,
  y,
  parent,
  step,
  note,
});
const link = (r: string, e: string, card: string, total = false, extra: Partial<ERLink> = {}): ERLink => ({ rel: r, ent: e, card, total, ...extra });

/* ------------------------------------------------------------------ */
/* Notation sampler: every Chen symbol in one small diagram            */
/* ------------------------------------------------------------------ */
const notation: ERDiagramData = {
  title: "Every Chen-notation symbol in one small diagram",
  description:
    "EMPLOYEE is a strong entity with key Ssn, composite Name (Fname, Lname), multivalued Phones and derived Age. EMPLOYEE WORKS_FOR one DEPARTMENT (N to 1, total for employees). DEPENDENT is a weak entity identified through EMPLOYEE by the identifying relationship DEPENDENTS_OF, with partial key Dep_name.",
  width: 900,
  height: 560,
  nodes: [
    ent("emp", "EMPLOYEE", 330, 250),
    ent("dept", "DEPARTMENT", 760, 250),
    att("name", "Name", 190, 150, "emp", "attr", 1, "Name is a composite attribute: it is made of Fname and Lname."),
    att("fname", "Fname", 90, 70, "name"),
    att("lname", "Lname", 240, 55, "name"),
    att("ssn", "Ssn", 360, 120, "emp", "key", 1, "Ssn is EMPLOYEE's key: no two employees share one."),
    att("bdate", "Birth_date", 500, 140, "emp", "attr", 1),
    att("age", "Age", 160, 300, "emp", "derived", 1, "Age is derived: the DBMS can work it out from Birth_date, so it need not be stored."),
    att("phones", "Phones", 150, 370, "emp", "multi", 1, "An employee may have several phone numbers, so Phones is multivalued."),
    att("dname", "Dname", 720, 140, "dept", "key", 1),
    att("dno", "Dnumber", 850, 150, "dept", "key", 1),
    rel("wf", "WORKS_FOR", 545, 250, 2, "WORKS_FOR is N:1. Every employee works for exactly one department (total), and a department has many employees."),
    rel("dep_of", "DEPENDENTS_OF", 330, 390, 3, "The identifying relationship. It links each DEPENDENT to the EMPLOYEE that owns it.", "idrel"),
    weak("dep", "DEPENDENT", 330, 500, 3, "DEPENDENT cannot be identified on its own: two employees may both have a child called Ama."),
    att("depname", "Dep_name", 165, 500, "dep", "partial", undefined, "Dep_name is the partial key: unique only among one employee's dependants."),
    att("relship", "Relationship", 510, 500, "dep"),
  ],
  links: [link("wf", "emp", "N", true), link("wf", "dept", "1"), link("dep_of", "emp", "1"), link("dep_of", "dep", "N", true)],
  steps: [
    { title: "Entity types", text: "Start with the things the miniworld is about. Each entity type is a rectangle." },
    { title: "Attributes", text: "Ovals hang off each entity. Look for the underlined key, the composite Name, the double-oval multivalued Phones and the dashed derived Age." },
    { title: "A relationship", text: "WORKS_FOR is a diamond. The 1 and N give the cardinality ratio, and the double line shows that every employee must take part (total participation)." },
    { title: "A weak entity", text: "DEPENDENT has no key of its own. The double rectangle and double diamond show that it is identified through its owner, EMPLOYEE." },
  ],
};

/* ------------------------------------------------------------------ */
/* COMPANY (Elmasri & Navathe, Figure 3.2)                             */
/* ------------------------------------------------------------------ */
const company: ERDiagramData = {
  title: "The COMPANY database ER diagram",
  description:
    "Four entity types: EMPLOYEE, DEPARTMENT, PROJECT and the weak entity DEPENDENT. Relationships: WORKS_FOR (employee N to department 1), MANAGES (1 to 1, with Start_date), CONTROLS (department 1 to project N), WORKS_ON (employee M to project N, with Hours), SUPERVISION (recursive on EMPLOYEE, supervisor 1 to supervisee N) and the identifying relationship DEPENDENTS_OF (employee 1 to dependent N).",
  width: 1080,
  height: 820,
  nodes: [
    ent("emp", "EMPLOYEE", 300, 330),
    ent("dept", "DEPARTMENT", 830, 200),
    ent("proj", "PROJECT", 830, 640),
    // EMPLOYEE attributes
    att("ename", "Name", 220, 175, "emp", "attr", 1, "A composite attribute made of Fname, Minit and Lname."),
    att("fname", "Fname", 110, 100, "ename"),
    att("minit", "Minit", 220, 85, "ename"),
    att("lname", "Lname", 330, 100, "ename"),
    att("addr", "Address", 455, 140, "emp", "attr", 1),
    att("ssn", "Ssn", 455, 205, "emp", "key", 1),
    att("salary", "Salary", 95, 215, "emp", "attr", 1),
    att("bdate", "Bdate", 85, 290, "emp", "attr", 1),
    att("sex", "Sex", 85, 365, "emp", "attr", 1),
    // DEPARTMENT attributes
    att("dname", "Name", 690, 95, "dept", "key", 1),
    att("dnum", "Number", 830, 75, "dept", "key", 1, "DEPARTMENT has two keys: Name and Number are each unique."),
    att("dloc", "Locations", 970, 100, "dept", "multi", 1, "A department can be in several locations, so Locations is multivalued."),
    att("nemp", "Number_of_employees", 900, 300, "dept", "derived", 1, "Derived: count the employees who WORK_FOR the department."),
    // PROJECT attributes
    att("pname", "Name", 700, 730, "proj", "key", 1),
    att("pnum", "Number", 830, 760, "proj", "key", 1),
    att("ploc", "Location", 970, 720, "proj", "attr", 1),
    // Relationships
    rel("wf", "WORKS_FOR", 560, 235, 2, "N:1. Each employee works for one department; total on both sides."),
    rel("man", "MANAGES", 560, 370, 2, "1:1. A department has one manager; not every employee manages (partial), but every department is managed (total)."),
    att("sdate", "Start_date", 560, 455, "man", "attr", undefined, "An attribute of the relationship: it belongs to the pairing, not to the employee or the department."),
    rel("ctrl", "CONTROLS", 830, 430, 3, "1:N. A department controls many projects; every project is controlled by one department (total)."),
    rel("won", "WORKS_ON", 540, 590, 3, "M:N. An employee works on several projects and a project has several employees."),
    att("hours", "Hours", 540, 680, "won", "attr", undefined, "Hours belongs to WORKS_ON: it depends on the employee AND the project together."),
    rel("sup", "SUPERVISION", 140, 500, 4, "A recursive relationship: EMPLOYEE plays both roles, supervisor (1) and supervisee (N)."),
    rel("depof", "DEPENDENTS_OF", 300, 560, 5, "The identifying relationship for DEPENDENT.", "idrel"),
    weak("dep", "DEPENDENT", 300, 720, 5, "A weak entity: identified by its owner EMPLOYEE plus its partial key Name."),
    att("depname", "Name", 140, 700, "dep", "partial"),
    att("depsex", "Sex", 150, 780, "dep"),
    att("depbd", "Birth_date", 455, 785, "dep"),
    att("deprel", "Relationship", 460, 720, "dep"),
  ],
  links: [
    link("wf", "emp", "N", true),
    link("wf", "dept", "1", true),
    link("man", "emp", "1"),
    link("man", "dept", "1", true),
    link("ctrl", "dept", "1"),
    link("ctrl", "proj", "N", true),
    link("won", "emp", "M", true),
    link("won", "proj", "N", true),
    link("sup", "emp", "1", false, { role: "supervisor", dx: -58, dy: 4 }),
    link("sup", "emp", "N", false, { role: "supervisee", dx: -10, dy: 22, roleSide: -1 }),
    link("depof", "emp", "1"),
    link("depof", "dep", "N", true),
  ],
  steps: [
    { title: "Find the entity types", text: "The requirements describe employees, departments and projects, each with its own key. These are the strong entity types." },
    { title: "Add their attributes", text: "Name is composite; DEPARTMENT has two keys, a multivalued Locations and a derived Number_of_employees." },
    { title: "WORKS_FOR and MANAGES", text: "Employees and departments are linked twice: membership (N:1) and management (1:1, with Start_date on the relationship)." },
    { title: "CONTROLS and WORKS_ON", text: "A department controls projects (1:N). Employees work on projects (M:N), and Hours belongs to that pairing." },
    { title: "SUPERVISION", text: "An employee supervises other employees: a recursive relationship with role names on each line." },
    { title: "DEPENDENT", text: "Dependants are identified only through their employee, so DEPENDENT is weak and DEPENDENTS_OF is its identifying relationship." },
  ],
};

/* ------------------------------------------------------------------ */
/* HOSPITAL assignment: model solution                                 */
/* ------------------------------------------------------------------ */
const hospital: ERDiagramData = {
  title: "HOSPITAL: model ER diagram",
  description:
    "Strong entities: DEPARTMENT, DOCTOR, NURSE, PATIENT, MEDICATION and ADMISSION. Weak entities: WARD (owned by DEPARTMENT, partial key Ward_no) and NEXT_OF_KIN (owned by PATIENT). Relationships: HEADS (doctor 1 to department 1, total for department, with Start_date), BELONGS_TO (doctor N to department 1, total both sides), SUPERVISES (recursive on DOCTOR, consultant 1 to junior N), ASSIGNED_TO (nurse N to ward 1), MANAGES (nurse 1 to ward 1), PRIMARY_DOCTOR (doctor 1 to patient N), TREATS (doctor M to patient N, with Date and Diagnosis), PRESCRIBES (doctor, patient and medication, with Date, Dosage and Duration), ADMITTED (patient 1 to admission N) and IN_WARD (ward 1 to admission N).",
  width: 1460,
  height: 1130,
  nodes: [
    // Strong entities
    ent("dept", "DEPARTMENT", 260, 230),
    ent("doc", "DOCTOR", 820, 230),
    ent("nurse", "NURSE", 210, 970),
    ent("pat", "PATIENT", 820, 640),
    ent("med", "MEDICATION", 1300, 640),
    ent("adm", "ADMISSION", 560, 960, 0, "Modelled here as a strong entity with its own key, Admission_no. Modelling it as a relationship with attributes is also accepted, if you justify it."),
    // DEPARTMENT attributes
    att("dno", "Dept_no", 105, 150, "dept", "key", 1),
    att("dname", "Dept_name", 250, 110, "dept", "key", 1, "Each name is also unique, so Dept_name is a second key."),
    att("dext", "Phone_ext", 395, 115, "dept", "attr", 1),
    att("floors", "Floors", 100, 290, "dept", "multi", 1, "A department may be on several floors: multivalued."),
    // DOCTOR attributes
    att("dsid", "Staff_id", 690, 110, "doc", "key", 1),
    att("dnm", "Name", 850, 115, "doc", "attr", 1, "Composite: first name, middle initial and last name."),
    att("dfn", "Fname", 755, 40, "dnm"),
    att("dmi", "Minit", 870, 30, "dnm"),
    att("dln", "Lname", 985, 45, "dnm"),
    att("yos", "Years_of_service", 1080, 105, "doc", "derived", 1, "Derived from Date_employed."),
    att("dph", "Phone", 1110, 165, "doc", "multi", 1, "A doctor may have more than one phone number."),
    att("spec", "Specialisation", 1250, 215, "doc", "attr", 1),
    att("ddob", "Birth_date", 1240, 285, "doc", "attr", 1),
    att("demp", "Date_employed", 1275, 120, "doc", "attr", 1),
    // NURSE attributes
    att("nsid", "Staff_id", 80, 1030, "nurse", "key", 1),
    att("nnm", "Name", 70, 945, "nurse", "attr", 1),
    att("nsex", "Sex", 160, 1075, "nurse", "attr", 1),
    att("nph", "Phone", 290, 1075, "nurse", "attr", 1),
    att("ngr", "Grade", 345, 1015, "nurse", "attr", 1),
    // PATIENT attributes
    att("pno", "Patient_no", 650, 600, "pat", "key", 1),
    att("pnm", "Name", 650, 665, "pat", "attr", 1),
    att("psex", "Sex", 700, 735, "pat", "attr", 1),
    att("pdob", "Birth_date", 965, 705, "pat", "attr", 1),
    att("page", "Age", 1010, 635, "pat", "derived", 1, "Derived from Birth_date, never stored."),
    att("pph", "Contact_phone", 1095, 765, "pat", "attr", 1),
    att("paddr", "Address", 905, 785, "pat", "attr", 1, "Composite: house number, street, town and region."),
    att("phn", "House_no", 1020, 830, "paddr"),
    att("pst", "Street", 1110, 875, "paddr"),
    att("ptown", "Town", 1000, 905, "paddr"),
    att("preg", "Region", 890, 895, "paddr"),
    // MEDICATION attributes
    att("mcode", "Drug_code", 1300, 540, "med", "key", 1),
    att("mname", "Name", 1405, 585, "med", "attr", 1),
    att("mcost", "Unit_cost", 1395, 715, "med", "attr", 1),
    att("mform", "Dosage_form", 1290, 750, "med", "attr", 1),
    // ADMISSION attributes
    att("ano", "Admission_no", 420, 1040, "adm", "key", 1),
    att("adate", "Admit_date", 545, 1080, "adm", "attr", 1),
    att("ddate", "Discharge_date", 670, 1040, "adm", "attr", 1, "Blank (NULL) while the patient is still on the ward."),
    att("bed", "Bed_no", 690, 965, "adm", "attr", 1),
    // Weak entities
    rel("hasw", "HAS_WARD", 260, 415, 2, "Identifying relationship: each WARD is identified through its DEPARTMENT.", "idrel"),
    weak("ward", "WARD", 260, 600, 2, "Weak: Ward 1 in Cardiology and Ward 1 in Maternity are different wards."),
    att("wno", "Ward_no", 110, 545, "ward", "partial", undefined, "Partial key: unique only within one department."),
    att("wname", "Ward_name", 105, 615, "ward"),
    att("wcap", "Bed_capacity", 130, 685, "ward"),
    rel("haskin", "HAS_KIN", 820, 845, 2, "Identifying relationship for NEXT_OF_KIN.", "idrel"),
    weak("nok", "NEXT_OF_KIN", 820, 1010, 2, "Weak: a contact cannot exist without its patient."),
    att("kname", "Name", 975, 985, "nok", "partial"),
    att("kph", "Phone", 1005, 1050, "nok"),
    att("kaddr", "Address", 915, 1090, "nok"),
    att("krel", "Relationship", 760, 1090, "nok"),
    // Department and doctor relationships
    rel("heads", "HEADS", 540, 150, 3, "1:1. One doctor heads a department; every department must have a head (total)."),
    att("hstart", "Start_date", 540, 65, "heads", "attr", undefined, "Belongs to HEADS: the date this doctor started heading this department."),
    rel("belongs", "BELONGS_TO", 540, 310, 3, "N:1, total on both sides: every doctor belongs to a department and every department has at least one doctor."),
    rel("sup", "SUPERVISES", 1100, 360, 3, "Recursive 1:N on DOCTOR: a consultant supervises several juniors; each junior has at most one consultant."),
    // Nurse relationships
    rel("assigned", "ASSIGNED_TO", 120, 790, 4, "N:1. Each nurse is assigned to one ward (total); a ward may have many nurses."),
    rel("manages", "MANAGES", 300, 790, 4, "1:1. Each ward has exactly one nurse as ward manager (total on WARD)."),
    // Patient care
    rel("primary", "PRIMARY_DOCTOR", 820, 440, 5, "1:N. Each patient has one primary doctor (total); a doctor may be primary doctor for many patients."),
    rel("treats", "TREATS", 630, 440, 5, "M:N. Date and Diagnosis belong to the treatment, not to the doctor or the patient alone."),
    att("tdate", "Date", 490, 410, "treats"),
    att("tdiag", "Diagnosis", 495, 475, "treats"),
    rel(
      "presc",
      "PRESCRIBES",
      1080,
      560,
      5,
      "Links DOCTOR, PATIENT and MEDICATION in one prescription. The marking notes list it as M:N with attributes; drawing it as a ternary relationship, as here, records who prescribed what to whom in one place."
    ),
    att("prdate", "Date", 1150, 470, "presc"),
    att("prdose", "Dosage", 1235, 520, "presc"),
    att("prdur", "Duration", 1200, 690, "presc"),
    // Admission
    rel("admitted", "ADMITTED", 690, 815, 6, "1:N. A patient may be admitted many times; each admission is for one patient (total)."),
    rel("inward", "IN_WARD", 430, 770, 6, "1:N. Each admission is to one ward (total); a ward has many admissions."),
  ],
  links: [
    link("hasw", "dept", "1"),
    link("hasw", "ward", "N", true),
    link("haskin", "pat", "1"),
    link("haskin", "nok", "N", true),
    link("heads", "doc", "1"),
    link("heads", "dept", "1", true),
    link("belongs", "doc", "N", true),
    link("belongs", "dept", "1", true),
    link("sup", "doc", "1", false, { role: "consultant", dx: 50, dy: 0, roleSide: -1 }),
    link("sup", "doc", "N", false, { role: "junior", dx: 20, dy: 22 }),
    link("assigned", "nurse", "N", true),
    link("assigned", "ward", "1"),
    link("manages", "nurse", "1"),
    link("manages", "ward", "1", true),
    link("primary", "doc", "1"),
    link("primary", "pat", "N", true),
    link("treats", "doc", "M"),
    link("treats", "pat", "N"),
    link("presc", "doc", "M"),
    link("presc", "pat", "N"),
    link("presc", "med", "P"),
    link("admitted", "pat", "1"),
    link("admitted", "adm", "N", true),
    link("inward", "ward", "1"),
    link("inward", "adm", "N", true),
  ],
  steps: [
    { title: "Strong entity types", text: "Each of these has a key of its own: DEPARTMENT, DOCTOR, NURSE, PATIENT, MEDICATION and ADMISSION (unique admission number)." },
    {
      title: "Attributes",
      text: "Composite: Name and Address. Multivalued: the doctor's phones and the department's floors. Derived: Age and Years_of_service. Two keys on DEPARTMENT (number and name).",
    },
    { title: "Weak entity types", text: "WARD is owned by DEPARTMENT (partial key Ward_no) and NEXT_OF_KIN by PATIENT. Each hangs off a double diamond with total participation." },
    { title: "Doctors and departments", text: "BELONGS_TO (N:1), HEADS (1:1 with Start_date, total on DEPARTMENT) and the recursive SUPERVISES (1:N) between consultants and juniors." },
    { title: "Nurses and wards", text: "ASSIGNED_TO (N:1) records where a nurse works. MANAGES (1:1) records the one ward manager." },
    { title: "Patient care", text: "PRIMARY_DOCTOR (1:N), TREATS (M:N with Date, Diagnosis) and PRESCRIBES (doctor + patient + medication, with Date, Dosage, Duration)." },
    { title: "Admissions", text: "ADMISSION links a patient to a ward on a date, with a bed. Each admission belongs to exactly one patient and one ward." },
  ],
};

export const ER_DIAGRAMS = { notation, company, hospital } satisfies Record<string, ERDiagramData>;
export type ERDiagramName = keyof typeof ER_DIAGRAMS;
