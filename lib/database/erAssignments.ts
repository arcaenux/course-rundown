/**
 * The two CSM 297 ER modelling assignments, broken into checkable decisions.
 * Each item asks for a few choices (ratio, participation, attribute kind…);
 * `accept` lists other answers that are also defensible from the requirements.
 */

export type ERChoiceField = { label: string; options: string[]; answer: string; accept?: string[] };
export type ERChoiceItem = { id: string; group: string; prompt: string; requirement: string; fields: ERChoiceField[]; explanation: string };
export type ERAssignment = { slug: string; title: string; intro: string; requirements: string[]; items: ERChoiceItem[]; assumptions?: string[] };

const RATIO = ["1:1", "1:N", "N:1", "M:N"];
const PART = ["total", "partial"];
const KIND = ["simple", "key", "composite", "multivalued", "derived", "partial key"];

const rel = (
  id: string,
  name: string,
  a: string,
  b: string,
  requirement: string,
  ratio: string,
  pa: string,
  pb: string,
  explanation: string,
  accept: { pa?: string[]; pb?: string[]; ratio?: string[] } = {}
): ERChoiceItem => ({
  id,
  group: "Relationships",
  prompt: `${name}: ${a} : ${b}`,
  requirement,
  fields: [
    { label: `Cardinality ratio (${a} : ${b})`, options: RATIO, answer: ratio, accept: accept.ratio },
    { label: `${a} participation`, options: PART, answer: pa, accept: accept.pa },
    { label: `${b} participation`, options: PART, answer: pb, accept: accept.pb },
  ],
  explanation,
});

const attr = (id: string, name: string, owner: string, requirement: string, kind: string, explanation: string, accept?: string[]): ERChoiceItem => ({
  id,
  group: "Attributes",
  prompt: `${owner}.${name}`,
  requirement,
  fields: [{ label: "Kind of attribute", options: KIND, answer: kind, accept }],
  explanation,
});

const weak = (id: string, entity: string, owners: string[], owner: string, keyOptions: string[], key: string, requirement: string, explanation: string): ERChoiceItem => ({
  id,
  group: "Weak entities",
  prompt: entity,
  requirement,
  fields: [
    { label: "Owner (identifying) entity", options: owners, answer: owner },
    { label: "Partial key", options: keyOptions, answer: key },
  ],
  explanation,
});

export const hospitalAssignment: ERAssignment = {
  slug: "hospital",
  title: "HOSPITAL database",
  intro: "Model a hospital's departments, wards, staff, patients, treatments and prescriptions.",
  requirements: [
    "The hospital is organised into DEPARTMENTs: unique number, unique name, phone extension. Each is headed by one doctor (record the start date). A department may be on several floors.",
    "Each department has WARDs. A ward number is unique only within its department. Store the ward name and bed capacity.",
    "DOCTOR: staff ID, name (first, middle initial, last), phone numbers (several), specialisation, date of birth, date employed, years of service. Each doctor belongs to exactly one department; each department has at least one doctor. A junior doctor has at most one supervising consultant; a consultant supervises several juniors.",
    "NURSE: staff ID, name, sex, phone, grade. Each nurse is assigned to one ward; a ward has many nurses and one nurse as ward manager.",
    "PATIENT: unique number, name, sex, date of birth, address (house number, street, town, region), contact phone, age. A patient may be admitted several times: each ADMISSION has a unique number, admission and discharge dates, the ward and the bed number. Each patient has one primary doctor.",
    "Doctors treat patients (many to many); each treatment records a date and a diagnosis. MEDICATIONs have a drug code, name, unit cost and dosage form; a doctor may prescribe several medications to a patient, recording the date, dosage and duration.",
    "Each patient may have several NEXT OF KIN contacts, identified only through the patient: name, phone, address, relationship.",
  ],
  items: [
    weak("h-w1", "WARD", ["DEPARTMENT", "NURSE", "PATIENT"], "DEPARTMENT", ["Ward_no", "Ward_name", "Bed_capacity"], "Ward_no", "A ward number is unique only within its department.", "Ward 1 in Cardiology and Ward 1 in Maternity are different wards, so WARD is weak, owned by DEPARTMENT, with partial key Ward_no."),
    weak("h-w2", "NEXT_OF_KIN", ["PATIENT", "DOCTOR", "ADMISSION"], "PATIENT", ["Name", "Phone", "Relationship"], "Name", "A contact cannot exist without its patient.", "NEXT_OF_KIN depends on PATIENT for its identity. Its name distinguishes the contacts of one patient."),
    rel("h-r1", "HEADS", "DOCTOR", "DEPARTMENT", "Each department is headed by one doctor; we keep the date that doctor started as head.", "1:1", "partial", "total", "1:1. Most doctors head nothing (partial), but every department has a head (total). Start_date is an attribute of HEADS."),
    rel("h-r2", "BELONGS_TO", "DOCTOR", "DEPARTMENT", "Each doctor belongs to exactly one department, and each department must have at least one doctor.", "N:1", "total", "total", "Many doctors to one department. 'Exactly one' and 'at least one' make it total on both sides."),
    rel("h-r3", "SUPERVISES", "consultant", "junior", "Each junior doctor has at most one supervising consultant; a consultant may supervise several juniors.", "1:N", "partial", "partial", "A recursive relationship on DOCTOR with role names. Not every doctor is a consultant, and 'at most one' allows a junior with no supervisor, so both sides are partial."),
    rel("h-r4", "ASSIGNED_TO", "NURSE", "WARD", "Each nurse is assigned to one ward, and a ward may have many nurses.", "N:1", "total", "partial", "N:1, total for NURSE ('each nurse is assigned'). A ward 'may' have nurses: partial.", { pb: ["total"] }),
    rel("h-r5", "MANAGES", "NURSE", "WARD", "Each ward has one nurse who serves as ward manager.", "1:1", "partial", "total", "1:1. Only some nurses manage (partial); every ward has a manager (total)."),
    rel("h-r6", "PRIMARY_DOCTOR", "DOCTOR", "PATIENT", "Each patient has one doctor recorded as their primary doctor. A doctor may be the primary doctor for many patients.", "1:N", "partial", "total", "One doctor to many patients; every patient has one (total); a doctor 'may' be one (partial)."),
    rel("h-r7", "TREATS", "DOCTOR", "PATIENT", "A doctor may treat many patients, and a patient may be treated by many doctors. Each time, record the date and diagnosis.", "M:N", "partial", "partial", "M:N with attributes Date and Diagnosis on the relationship: they describe one doctor–patient treatment.", { pa: ["total"], pb: ["total"] }),
    rel("h-r8", "ADMITTED", "PATIENT", "ADMISSION", "A patient may be admitted several times; each admission is of one patient.", "1:N", "partial", "total", "Modelling ADMISSION as an entity: one patient, many admissions; every admission has a patient (total). Modelling it as a relationship with attributes is also accepted if justified."),
    attr("h-a1", "Name", "DOCTOR", "name (first name, middle initial and last name)", "composite", "It splits into Fname, Minit and Lname."),
    attr("h-a2", "Phone", "DOCTOR", "phone numbers (a doctor may have more than one)", "multivalued", "Several values for one doctor: a double oval, {Phone}."),
    attr("h-a3", "Floors", "DEPARTMENT", "A department may be located on several floors.", "multivalued", "Several floors for one department."),
    attr("h-a4", "Years_of_service", "DOCTOR", "We also want to know each doctor's years of service.", "derived", "Computed from Date_employed and today's date: a dashed oval."),
    attr("h-a5", "Age", "PATIENT", "We also want to know each patient's age.", "derived", "Computed from the date of birth."),
    attr("h-a6", "Address", "PATIENT", "address (house number, street, town and region)", "composite", "Four components."),
    attr("h-a7", "Dept_name", "DEPARTMENT", "Each department has a unique department number, a unique name…", "key", "Both the number and the name are unique, so DEPARTMENT has two keys; both are underlined."),
    attr("h-a8", "Discharge_date", "ADMISSION", "the discharge date (blank while the patient is still on the ward)", "simple", "A simple, single-valued attribute that may be NULL. 'Blank' does not make it derived or multivalued."),
  ],
};

export const manufacturingAssignment: ERAssignment = {
  slug: "manufacturing",
  title: "ADANSI MANUFACTURING LTD",
  intro: "Model factories, production lines, staff, products, components, suppliers, batches, inspections and customer orders.",
  requirements: [
    "FACTORY: unique code, name, address (street, city, region), one or more phones. Each factory is managed by exactly one employee (record the start date).",
    "PRODUCTION LINE: line number unique only within its factory; name, maximum daily capacity, status (active, under maintenance, idle).",
    "EMPLOYEE: staff ID, name (first, middle initial, last), sex, birthdate, address, hire date, job title, salary; age computable. Works at exactly one factory; some are assigned to one line at that factory. Each has a direct supervisor (an employee). May hold several skill certifications.",
    "PRODUCT (code, name, category, price) is built from COMPONENTs (number, description, unit of measure, cost), many-to-many, recording the quantity of each component (bill of materials). Lines can produce certain products; a product may be produced on several lines.",
    "SUPPLIER (ID, company name, contact person, email, country) supplies components, many-to-many, with an agreed price and lead time in days.",
    "PRODUCTION BATCH: unique number, start/end date, quantity produced and rejected. Made on exactly one line and produces exactly one product. One employee is the shift supervisor; several employees work on a batch, recording hours.",
    "INSPECTION: number unique only within its batch; date, result, remarks. Carried out by one employee holding the quality-inspection certification.",
    "CUSTOMER (ID, name, billing address, one or more phones) places ORDERs (number, order date, required date). An order contains many products with quantity and agreed unit price; the order total is derived.",
    "DEPENDANT: name, sex, birthdate, relationship; cannot be identified without the employee.",
  ],
  items: [
    weak("m-w1", "PRODUCTION_LINE", ["FACTORY", "EMPLOYEE", "PRODUCT"], "FACTORY", ["Line_no", "Name", "Status"], "Line_no", "Line 1 at KSI and Line 1 at TEM are different lines.", "Weak, owned by FACTORY through an identifying relationship (e.g. HAS_LINE), with partial key Line_no."),
    weak("m-w2", "INSPECTION", ["PRODUCTION_BATCH", "EMPLOYEE", "PRODUCT"], "PRODUCTION_BATCH", ["Inspection_no", "Date", "Result"], "Inspection_no", "Each inspection is identified by a number unique only within its batch.", "Weak, owned by PRODUCTION_BATCH, partial key Inspection_no."),
    weak("m-w3", "DEPENDANT", ["EMPLOYEE", "FACTORY", "CUSTOMER"], "EMPLOYEE", ["Name", "Sex", "Relationship"], "Name", "A dependant cannot be identified without the employee.", "Weak, owned by EMPLOYEE, partial key Name, just like DEPENDENT in COMPANY."),
    rel("m-r1", "MANAGES", "EMPLOYEE", "FACTORY", "Each factory is managed by exactly one employee; record the start date.", "1:1", "partial", "total", "1:1 with Start_date on the relationship. Every factory has a manager (total); most employees aren't managers (partial).", { ratio: ["1:N"] }),
    rel("m-r2", "WORKS_AT", "EMPLOYEE", "FACTORY", "Each employee works at exactly one factory.", "N:1", "total", "partial", "N:1, total for EMPLOYEE. A brand-new factory might have no staff yet (an assumption), so FACTORY is partial; total is also defensible.", { pb: ["total"] }),
    rel("m-r3", "ASSIGNED_TO", "EMPLOYEE", "PRODUCTION_LINE", "Some employees are also assigned to one production line at that factory.", "N:1", "partial", "partial", "'Some employees' makes EMPLOYEE partial. Lines may or may not have assigned staff.", { pb: ["total"] }),
    rel("m-r4", "SUPERVISION", "supervisor", "supervisee", "We keep track of the direct supervisor of each employee, who is also an employee.", "1:N", "partial", "partial", "Recursive 1:N on EMPLOYEE. The top manager has no supervisor, so supervisee is partial (total if you assume everyone has one).", { pb: ["total"] }),
    rel("m-r5", "MADE_FROM", "PRODUCT", "COMPONENT", "A product is made from many components and a component may be used in many products; record the quantity needed.", "M:N", "total", "partial", "M:N with Quantity on the relationship: the bill of materials. Quantity depends on the product AND the component.", { pa: ["partial"], pb: ["total"] }),
    rel("m-r6", "SUPPLIES", "SUPPLIER", "COMPONENT", "A supplier may supply many components and a component may be supplied by many suppliers; keep the agreed price and lead time.", "M:N", "partial", "partial", "M:N with Agreed_price and Lead_time_days on the relationship: each price is for one supplier–component pair.", { pa: ["total"], pb: ["total"] }),
    rel("m-r7", "MADE_ON", "PRODUCTION_BATCH", "PRODUCTION_LINE", "Each batch is made on exactly one line.", "N:1", "total", "partial", "Many batches per line; every batch has a line (total)."),
    rel("m-r8", "WORKS_ON", "EMPLOYEE", "PRODUCTION_BATCH", "Several employees may work on a batch; record the hours each worked.", "M:N", "partial", "total", "M:N with Hours on the relationship. A batch needs workers (total); not every employee works on batches.", { pb: ["partial"] }),
    rel("m-r9", "CONTAINS", "ORDER", "PRODUCT", "An order may contain many products; record quantity ordered and agreed unit price.", "M:N", "total", "partial", "M:N with Quantity and Unit_price on the relationship. An order must contain at least one product (total)."),
    rel("m-r10", "PLACES", "CUSTOMER", "ORDER", "An order is placed by exactly one customer, though a customer may place many orders.", "1:N", "partial", "total", "One customer, many orders; every order has a customer (total)."),
    attr("m-a1", "Phone", "FACTORY", "one or more phone numbers", "multivalued", "A factory can have several phones: {Phone}."),
    attr("m-a2", "Address", "FACTORY", "an address (street, city, region)", "composite", "Three components."),
    attr("m-a3", "Age", "EMPLOYEE", "The employee's age should be computable from the birthdate.", "derived", "Derived from Birthdate."),
    attr("m-a4", "Certifications", "EMPLOYEE", "Each employee may hold several skill certifications.", "multivalued", "Several values per employee. (Making CERTIFICATION an entity is also reasonable, because inspections need it.)"),
    attr("m-a5", "Total_value", "ORDER", "The total value of an order is derived from these.", "derived", "Sum of quantity × unit price over the order's lines."),
    attr("m-a6", "Factory_code", "FACTORY", "Each factory has a unique factory code", "key", "Unique, so it is FACTORY's key."),
  ],
  assumptions: [
    "MANAGES is 1:1: an employee manages at most one factory.",
    "A factory may briefly have no employees (WORKS_AT partial on FACTORY).",
    "That an inspector holds the quality-inspection certification is a business rule, checked by the application, not drawn on the diagram.",
    "Billing address is treated as composite, like the factory address.",
  ],
};

export const ER_ASSIGNMENTS = [hospitalAssignment, manufacturingAssignment];

export function fieldCorrect(f: ERChoiceField, chosen: string | undefined): boolean {
  return chosen !== undefined && (chosen === f.answer || (f.accept ?? []).includes(chosen));
}
