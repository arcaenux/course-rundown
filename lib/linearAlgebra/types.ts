export type Cell = string | number;

export type StepMatrix = {
  label?: string;
  rows: Cell[][];
  highlightRows?: number[];
  highlightCols?: number[];
};

/** One frame in a revealable worked solution. */
export type Step = {
  title: string;
  detail?: string;
  equation?: string;
  /** The main matrix for this step (usually the augmented matrix). */
  main?: Cell[][];
  highlightRows?: number[];
  /** Extra matrices, e.g. L and U together. */
  matrices?: StepMatrix[];
  note?: string;
};

export type MethodResult = {
  steps: Step[];
  answer: string;
  /** Optional structured value used by specialised labs. */
  data?: unknown;
};
