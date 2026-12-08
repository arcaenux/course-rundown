import type { Metadata } from "next";
import Link from "next/link";
import EconsPassRoom from "@/components/econs/EconsPassRoom";
import CodeBlock from "@/components/CodeBlock";
import Details from "@/components/ui/Details";
import Mermaid from "@/components/mdx/Mermaid";
import { JAVA_PAST_PAPER_OMITTED, JAVA_PAST_TOPICS, javaPastPaper, javaWrittenQuestions } from "@/lib/java/pastPaper";

export const metadata: Metadata = {
  title: "Past questions — Object-Oriented Programming with Java",
  description:
    "A CSM 281 end-of-semester paper: the multiple-choice questions as a quiz with explanations, and the Section B programs with full, tested answers.",
};

const CLASS_DIAGRAM = `classDiagram
  class Customer {
    -int idNumber
    -double balanceOwed
    +Customer(int id, double bal)
    +display() void
  }
  class PreferredCustomer {
    ~double discountRate
    +PreferredCustomer(int id, double bal, double rate)
    +display() void
  }
  class TestCustomers {
    +main(String[] args)$
  }
  Customer <|-- PreferredCustomer
  TestCustomers ..> Customer : creates
  TestCustomers ..> PreferredCustomer : creates`;

function Output({ text }: { text: string }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-semibold uppercase tracking-wide text-secondary">Output</p>
      <pre className="overflow-x-auto rounded-[var(--radius-md)] border border-card-border bg-code-bg p-4 font-mono text-sm text-code-text">
        {text}
      </pre>
    </div>
  );
}

export default function JavaPastQuestionsPage() {
  return (
    <div className="flex flex-1 flex-col">
      <main id="main-content" className="mx-auto w-full max-w-[900px] flex-1 space-y-8 px-4 py-8 sm:px-8">
        <div className="space-y-2">
          <Link href="/courses/java" className="text-sm font-medium text-accent hover:underline">
            ◀ Back to the course
          </Link>
          <h1 className="text-3xl font-semibold text-heading">Java past questions</h1>
          <p className="max-w-2xl text-body">
            One CSM 281 end-of-semester paper (F. Twum, 2018/19): {javaPastPaper.length} multiple-choice and true/false questions
            from Section A, then the {javaWrittenQuestions.length} Section B programs with worked answers. There was no answer key;
            every answer was worked out independently, and every program here was compiled and run.
          </p>
        </div>

        <section aria-labelledby="mcq-heading" className="space-y-4">
          <h2 id="mcq-heading" className="text-xl font-semibold text-heading">
            Section A: multiple choice
          </h2>
          <EconsPassRoom bank={javaPastPaper} sections={JAVA_PAST_TOPICS} />
        </section>

        <section aria-labelledby="written-heading" className="space-y-4">
          <h2 id="written-heading" className="text-xl font-semibold text-heading">
            Section B: programs
          </h2>
          <p className="text-sm text-secondary">Try each one on paper first, then open the worked answer.</p>
          <ol className="space-y-4">
            {javaWrittenQuestions.map((w) => (
              <li key={w.id} className="space-y-3 rounded-[var(--radius-lg)] border border-card-border bg-card p-5">
                <h3 className="text-base font-semibold text-heading">
                  {w.title} <span className="font-normal text-secondary">({w.marks})</span>
                </h3>
                {w.question.map((line, i) => (
                  <p key={i} className="text-body">
                    {line}
                  </p>
                ))}
                {w.code && <CodeBlock code={w.code} language="java" />}
                <Details summary="Show the worked answer">
                  {w.parts.map((part, j) => (
                    <div key={j} className="space-y-2">
                      {part.heading && <h4 className="font-semibold text-heading">{part.heading}</h4>}
                      {part.text?.map((t, k) => (
                        <p key={k}>{t}</p>
                      ))}
                      {part.code && <CodeBlock code={part.code} language="java" />}
                      {part.output && <Output text={part.output} />}
                    </div>
                  ))}
                  {w.id === "java-b2" && (
                    <Mermaid
                      caption="Class diagram for Customer, PreferredCustomer and TestCustomers"
                      description="Customer has private fields idNumber and balanceOwed, a constructor and display(). PreferredCustomer has the field discountRate, a constructor and display(); a hollow-headed arrow goes from it to Customer for inheritance. Dashed arrows go from TestCustomers, which has the static main method, to both classes."
                      chart={CLASS_DIAGRAM}
                    />
                  )}
                </Details>
              </li>
            ))}
          </ol>
        </section>

        <details className="rounded-[var(--radius-lg)] border border-card-border bg-card p-5 text-sm">
          <summary className="cursor-pointer font-medium text-heading">What from the paper isn&apos;t here</summary>
          <ul className="mt-3 space-y-2 text-body">
            {JAVA_PAST_PAPER_OMITTED.map((o) => (
              <li key={o.what}>
                <span className="font-semibold text-heading">{o.what}.</span> {o.reason}
              </li>
            ))}
          </ul>
        </details>
      </main>
    </div>
  );
}
