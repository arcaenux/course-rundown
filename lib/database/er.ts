/**
 * Data model for Chen-notation ER diagrams (Elmasri & Navathe style).
 * The diagrams themselves live in erDiagrams.ts; the renderer is
 * components/database/ERDiagram.tsx.
 */

export type ERKind =
  | "entity" // rectangle
  | "weak" // double rectangle
  | "rel" // diamond
  | "idrel" // double diamond (identifying relationship)
  | "attr" // oval
  | "key" // oval, underlined name
  | "partial" // oval, dashed underline (partial key of a weak entity)
  | "multi" // double oval
  | "derived"; // dashed oval

export type ERNode = {
  id: string;
  label: string;
  kind: ERKind;
  x: number;
  y: number;
  /** For attributes: the entity, relationship or composite attribute it belongs to. */
  parent?: string;
  /** Build step that reveals it. Attributes default to their parent's step. */
  step?: number;
  note?: string;
};

export type ERLink = {
  rel: string;
  ent: string;
  /** Cardinality written on the line: "1", "N", "M". */
  card?: string;
  /** Total participation: drawn as a double line. */
  total?: boolean;
  /** The requirements allow either participation here (an assumption decides it); the builder accepts both. */
  either?: boolean;
  /** Role name, used on recursive relationships. */
  role?: string;
  /** Which side of the line the role label sits on: 1 (default) or -1 for the other side. */
  roleSide?: 1 | -1;
  /** Where on the entity the line ends, relative to its centre (recursive relationships). */
  dx?: number;
  dy?: number;
  step?: number;
};

export type ERStep = { title: string; text: string };

export type ERDiagramData = {
  title: string;
  description: string;
  width: number;
  height: number;
  nodes: ERNode[];
  links: ERLink[];
  steps: ERStep[];
};

export const ER_KIND_INFO: Record<ERKind, { name: string; meaning: string }> = {
  entity: { name: "Entity type", meaning: "A rectangle is an entity type: a kind of thing with its own key, e.g. EMPLOYEE." },
  weak: {
    name: "Weak entity type",
    meaning: "A double rectangle is a weak entity type. It has no key of its own and is identified through its owner entity.",
  },
  rel: { name: "Relationship type", meaning: "A diamond is a relationship type that links entity types, e.g. WORKS_FOR." },
  idrel: {
    name: "Identifying relationship",
    meaning: "A double diamond is the identifying relationship that ties a weak entity to its owner.",
  },
  attr: { name: "Attribute", meaning: "An oval is an attribute, a property of an entity or relationship. Ovals joined to an oval make a composite attribute." },
  key: { name: "Key attribute", meaning: "An underlined name is a key attribute: its value is unique for every entity of the type." },
  partial: {
    name: "Partial key",
    meaning: "A dashed underline is a partial key. It is unique only among the weak entities that share the same owner.",
  },
  multi: { name: "Multivalued attribute", meaning: "A double oval is a multivalued attribute: one entity can have several values, e.g. {Locations}." },
  derived: { name: "Derived attribute", meaning: "A dashed oval is a derived attribute, calculated from other data (e.g. Age from Birth_date) rather than stored." },
};

export const ER_SIZES = {
  entity: (label: string) => ({ w: Math.max(112, label.length * 8.6 + 28), h: 44 }),
  rel: (label: string) => ({ w: Math.max(112, label.length * 8.4 + 46), h: 62 }),
  attr: (label: string) => ({ rx: Math.max(34, label.length * 3.75 + 15), ry: 16 }),
};

export function isAttribute(kind: ERKind): boolean {
  return kind === "attr" || kind === "key" || kind === "partial" || kind === "multi" || kind === "derived";
}

/** The step a node first appears at: its own, or its parent's for attributes. */
export function resolveStep(node: ERNode, byId: Map<string, ERNode>): number {
  if (node.step !== undefined) return node.step;
  if (node.parent) {
    const p = byId.get(node.parent);
    if (p) return resolveStep(p, byId);
  }
  return 0;
}

/** Every attribute hanging (directly or through composites) under `id`. */
export function descendants(id: string, nodes: ERNode[]): string[] {
  const out: string[] = [];
  const stack = [id];
  while (stack.length) {
    const cur = stack.pop()!;
    for (const n of nodes) if (n.parent === cur) {
      out.push(n.id);
      stack.push(n.id);
    }
  }
  return out;
}
