import type { Metadata } from "next";
import Link from "next/link";
import ERChoiceQuiz from "@/components/database/ERChoiceQuiz";
import ERDiagram from "@/components/database/ERDiagram";
import Details from "@/components/ui/Details";
import { hospitalAssignment, manufacturingAssignment, type ERAssignment } from "@/lib/database/erAssignments";

export const metadata: Metadata = {
  title: "ER modelling assignments — Database Concepts and Technologies I",
  description: "The CSM 297 Hospital and Adansi Manufacturing ER assignments as checkable decisions, with a model ER diagram.",
};

function Requirements({ a }: { a: ERAssignment }) {
  return (
    <Details summary={`Read the ${a.title} requirements`}>
      <ul className="list-disc space-y-1.5 pl-5">
        {a.requirements.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
    </Details>
  );
}

const MANUFACTURING_SCHEMA = [
  "FACTORY(Factory_code, Name, Street, City, Region, Mgr_staff_id → EMPLOYEE, Mgr_start_date)",
  "FACTORY_PHONE(Factory_code → FACTORY, Phone)",
  "PRODUCTION_LINE(Factory_code → FACTORY, Line_no, Name, Max_daily_capacity, Status)",
  "EMPLOYEE(Staff_id, Fname, Minit, Lname, Sex, Birthdate, Address, Hire_date, Job_title, Salary, Factory_code → FACTORY, (Line_factory, Line_no) → PRODUCTION_LINE, Super_id → EMPLOYEE)",
  "EMPLOYEE_CERTIFICATION(Staff_id → EMPLOYEE, Certification)",
  "DEPENDANT(Staff_id → EMPLOYEE, Name, Sex, Birthdate, Relationship)",
  "PRODUCT(Product_code, Name, Category, Unit_price)",
  "COMPONENT(Component_no, Description, Unit_of_measure, Unit_cost)",
  "BILL_OF_MATERIALS(Product_code → PRODUCT, Component_no → COMPONENT, Quantity)",
  "CAN_PRODUCE((Factory_code, Line_no) → PRODUCTION_LINE, Product_code → PRODUCT)",
  "SUPPLIER(Supplier_id, Company_name, Contact_person, Email, Country)",
  "SUPPLIES(Supplier_id → SUPPLIER, Component_no → COMPONENT, Agreed_price, Lead_time_days)",
  "PRODUCTION_BATCH(Batch_no, Start_date, End_date, Qty_produced, Qty_rejected, (Factory_code, Line_no) → PRODUCTION_LINE, Product_code → PRODUCT, Supervisor_id → EMPLOYEE)",
  "WORKS_ON(Staff_id → EMPLOYEE, Batch_no → PRODUCTION_BATCH, Hours)",
  "INSPECTION(Batch_no → PRODUCTION_BATCH, Inspection_no, Date, Result, Remarks, Inspector_id → EMPLOYEE)",
  "CUSTOMER(Customer_id, Name, Billing_address)",
  "CUSTOMER_PHONE(Customer_id → CUSTOMER, Phone)",
  "ORDER(Order_no, Order_date, Required_date, Customer_id → CUSTOMER)",
  "ORDER_LINE(Order_no → ORDER, Product_code → PRODUCT, Quantity, Unit_price)",
];

export default function ERAssignmentsPage() {
  return (
    <div className="flex flex-1 flex-col">
      <main id="main-content" className="mx-auto w-full max-w-[1100px] flex-1 space-y-10 px-4 py-8 sm:px-8">
        <div className="space-y-2">
          <Link href="/courses/database" className="text-sm font-medium text-accent hover:underline">
            ◀ Back to the course
          </Link>
          <h1 className="text-3xl font-semibold text-heading">ER modelling assignments</h1>
          <p className="max-w-3xl text-body">
            Both CSM 297 assignments, broken into the decisions the marking scheme looks for: weak entities, each relationship&apos;s cardinality
            ratio and participation, and each attribute&apos;s kind. Decide first, then check. Where the requirements allow more than one answer,
            each defensible one is accepted, and the explanation says why.
          </p>
          <nav className="flex flex-wrap gap-2 pt-1 text-sm" aria-label="Assignments">
            <a href="#hospital" className="rounded-full border border-card-border bg-card px-3 py-1 font-medium text-heading hover:border-accent">
              Hospital
            </a>
            <a href="#manufacturing" className="rounded-full border border-card-border bg-card px-3 py-1 font-medium text-heading hover:border-accent">
              Adansi Manufacturing
            </a>
          </nav>
        </div>

        <section id="hospital" aria-labelledby="hospital-heading" className="scroll-mt-24 space-y-4">
          <h2 id="hospital-heading" className="text-2xl font-semibold text-heading">
            1 · {hospitalAssignment.title}
          </h2>
          <p className="text-body">{hospitalAssignment.intro}</p>
          <Requirements a={hospitalAssignment} />
          <ERChoiceQuiz assignment={hospitalAssignment} />
          <h3 className="pt-2 text-lg font-semibold text-heading">The model ER diagram</h3>
          <p className="text-sm text-secondary">Draw your own first. Then build this one step by step and compare.</p>
          <ERDiagram name="hospital" />
        </section>

        <section id="manufacturing" aria-labelledby="manufacturing-heading" className="scroll-mt-24 space-y-4">
          <h2 id="manufacturing-heading" className="text-2xl font-semibold text-heading">
            2 · {manufacturingAssignment.title}
          </h2>
          <p className="text-body">{manufacturingAssignment.intro}</p>
          <Requirements a={manufacturingAssignment} />
          <ERChoiceQuiz assignment={manufacturingAssignment} />
          <Details summary="Assumptions used in the model answer (task 4)">
            <ul className="list-disc space-y-1.5 pl-5">
              {manufacturingAssignment.assumptions?.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </Details>
          <Details summary="Bonus: the relational schema (task 5)">
            <p>Primary keys come first in each relation; → marks a foreign key.</p>
            <ul className="space-y-1 font-mono text-[0.8rem]">
              {MANUFACTURING_SCHEMA.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          </Details>
        </section>
      </main>
    </div>
  );
}
