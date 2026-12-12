"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import MatrixView from "./MatrixView";
import type { Step } from "@/lib/linearAlgebra/types";

/** One animated frame of a worked solution. */
export default function SolutionStepView({ step, index, total }: { step: Step; index: number; total: number }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      key={index}
      initial={reduced ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduced ? undefined : { opacity: 0, y: -6 }}
      transition={{ duration: reduced ? 0 : 0.28, ease: "easeOut" }}
      className="space-y-3 rounded-[var(--radius-md)] border border-card-border bg-card p-4"
    >
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-accent-contrast">
          {index + 1}
        </span>
        <h4 className="text-sm font-semibold text-heading">{step.title}</h4>
        <span className="ml-auto font-mono text-[11px] text-secondary">
          {index + 1} / {total}
        </span>
      </div>
      {step.detail && <p className="text-sm leading-relaxed text-body">{step.detail}</p>}
      {step.equation && (
        <p className="overflow-x-auto rounded-[var(--radius-sm)] bg-muted px-3 py-2 font-mono text-sm text-heading">{step.equation}</p>
      )}
      <div className="flex flex-wrap items-start gap-4">
        {step.main && <MatrixView rows={step.main} highlightRows={step.highlightRows} />}
        {step.matrices?.map((m, i) => (
          <MatrixView key={i} rows={m.rows} label={m.label} highlightRows={m.highlightRows} highlightCols={m.highlightCols} compact />
        ))}
      </div>
      {step.note && <p className="text-sm font-medium text-accent">{step.note}</p>}
    </motion.div>
  );
}

/** Shared animated list, used when "show all" is selected. */
export function SolutionStepList({ steps }: { steps: Step[] }) {
  return (
    <div className="space-y-2">
      {steps.map((step, i) => (
        <AnimatePresence key={i} initial={false}>
          <SolutionStepView step={step} index={i} total={steps.length} />
        </AnimatePresence>
      ))}
    </div>
  );
}
