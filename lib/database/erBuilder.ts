/**
 * The checking logic behind the "build it yourself" ER builder
 * (components/database/ERBuilder.tsx). A learner places the parts of a model diagram, chooses each
 * one's Chen shape, connects them and sets cardinality and participation; `evaluate` compares that
 * with the model answer and explains every difference. Pure functions, so they are unit-tested.
 */
import { ER_KIND_INFO, isAttribute, type ERDiagramData, type ERKind, type ERNode } from "./er";

export type Placed = { kind: ERKind | null; x: number; y: number };
/** An attribute's link to what it describes (from = attribute), or a relationship's link to an entity (from = relationship). */
export type Conn = { id: string; from: string; to: string; card?: "1" | "N" | "M"; total?: boolean };
export type BuildState = { placed: Record<string, Placed>; conns: Conn[] };

export type PhaseId = "entities" | "attributes" | "relationships" | "relattrs";
export const PHASES: { id: PhaseId; title: string; goal: string }[] = [
  { id: "entities", title: "1 · Entity types", goal: "Drag every entity type onto the canvas and decide: strong (it has a key of its own) or weak (identified through an owner)?" },
  { id: "attributes", title: "2 · Attributes", goal: "Place each attribute, choose its kind (key, partial key, multivalued, derived or plain) and connect it to the entity it describes. Connect the parts of a composite attribute to the composite." },
  { id: "relationships", title: "3 · Relationships", goal: "Place each relationship, connect it to the entity types it links, and set each line's cardinality (1, N or M) and participation (single line partial, double line total)." },
  { id: "relattrs", title: "4 · Relationship attributes", goal: "Some facts describe a pairing, not either entity alone. Connect these attributes to their relationship." },
];

export const KIND_CHOICES: Record<"entity" | "attribute" | "relationship", ERKind[]> = {
  entity: ["entity", "weak"],
  attribute: ["attr", "key", "partial", "multi", "derived"],
  relationship: ["rel", "idrel"],
};

export function categoryOf(kind: ERKind): "entity" | "attribute" | "relationship" {
  if (kind === "entity" || kind === "weak") return "entity";
  if (kind === "rel" || kind === "idrel") return "relationship";
  return "attribute";
}

/** The entity or relationship an attribute ultimately hangs from. */
export function rootOf(node: ERNode, byId: Map<string, ERNode>): ERNode {
  let n = node;
  while (n.parent && byId.get(n.parent)) n = byId.get(n.parent)!;
  return n;
}

export function phaseOf(node: ERNode, byId: Map<string, ERNode>): PhaseId {
  const c = categoryOf(node.kind);
  if (c === "entity") return "entities";
  if (c === "relationship") return "relationships";
  return categoryOf(rootOf(node, byId).kind) === "relationship" ? "relattrs" : "attributes";
}

export function phaseNodes(model: ERDiagramData, phase: PhaseId): ERNode[] {
  const byId = new Map(model.nodes.map((n) => [n.id, n]));
  return model.nodes.filter((n) => phaseOf(n, byId) === phase);
}

/** The phases that have something to do in this model. */
export function activePhases(model: ERDiagramData) {
  return PHASES.filter((p) => phaseNodes(model, p.id).length > 0);
}

const WHY: Record<ERKind, string> = {
  entity: "It has a key of its own, so it is a strong entity type: a single rectangle.",
  weak: "It cannot be identified on its own, only through its owner: a weak entity type, a double rectangle.",
  rel: "It links entity types: a relationship type, a diamond.",
  idrel: "It is what identifies a weak entity through its owner: an identifying relationship, a double diamond.",
  attr: "It is an ordinary single-valued attribute: a plain oval.",
  key: "Its value is unique for every entity: a key attribute, underlined.",
  partial: "It is unique only among the weak entities of one owner: a partial key, with a dashed underline.",
  multi: "One entity can have several values of it: a multivalued attribute, a double oval.",
  derived: "It can be calculated from other data instead of stored: a derived attribute, a dashed oval.",
};

const many = (c?: string) => c === "N" || c === "M" || c === "P";
const cardClass = (c?: string) => (c === undefined ? undefined : many(c) ? "many" : "one");

export type Verdict = { ok: boolean; problems: string[] };

/** Compares the learner's diagram with the model, node by node. */
export function evaluate(model: ERDiagramData, state: BuildState): Map<string, Verdict> {
  const byId = new Map(model.nodes.map((n) => [n.id, n]));
  const out = new Map<string, Verdict>();
  const label = (id: string) => byId.get(id)?.label ?? id;

  for (const n of model.nodes) {
    const problems: string[] = [];
    const p = state.placed[n.id];
    if (!p) {
      out.set(n.id, { ok: false, problems: ["Not on the diagram yet."] });
      continue;
    }
    if (p.kind === null) problems.push("Choose what kind of shape it is.");
    else if (p.kind !== n.kind) {
      const name = ER_KIND_INFO[p.kind].name.toLowerCase();
      problems.push(`Not ${/^[aeiou]/.test(name) ? "an" : "a"} ${name}. ${WHY[n.kind]}`);
    }

    if (isAttribute(n.kind) && n.parent) {
      const c = state.conns.find((x) => x.from === n.id);
      const parent = byId.get(n.parent)!;
      if (!c) problems.push(isAttribute(parent.kind) ? `Connect it to the composite attribute it is part of.` : `Connect it to what it describes.`);
      else if (c.to !== n.parent) problems.push(`It doesn't describe ${label(c.to)}. Re-read the requirement it comes from.`);
    }

    if (categoryOf(n.kind) === "relationship") {
      const expected = model.links.filter((l) => l.rel === n.id);
      const mine = state.conns.filter((c) => c.from === n.id);
      const used = new Set<string>();
      const unmatched: typeof expected = [];
      // First pass: exact matches.
      for (const l of expected) {
        const hit = mine.find(
          (c) => !used.has(c.id) && c.to === l.ent && cardClass(c.card) === cardClass(l.card) && (l.either || !!c.total === !!l.total)
        );
        if (hit) used.add(hit.id);
        else unmatched.push(l);
      }
      // Second pass: right entity, wrong details.
      for (const l of unmatched) {
        const hit = mine.find((c) => !used.has(c.id) && c.to === l.ent);
        const side = label(l.ent) + (l.role ? ` (${l.role})` : "");
        if (!hit) {
          problems.push(`It should also connect to ${label(l.ent)}.`);
          continue;
        }
        used.add(hit.id);
        if (!hit.card) problems.push(`Set the cardinality on the ${side} line.`);
        else if (cardClass(hit.card) !== cardClass(l.card))
          problems.push(`On the ${side} line the cardinality should be ${many(l.card) ? "many (N or M)" : "1"}.`);
        if (!l.either && !!hit.total !== !!l.total)
          problems.push(
            `${label(l.ent)}'s participation is ${l.total ? "total: every one must take part, so draw a double line" : "partial: not every one takes part, so draw a single line"}.`
          );
      }
      for (const c of mine) if (!used.has(c.id)) problems.push(`It should not connect to ${label(c.to)}${mine.filter((m) => m.to === c.to).length > 1 ? " twice" : ""}.`);
    }
    out.set(n.id, { ok: problems.length === 0, problems });
  }
  return out;
}

/** Changes the state so that one node (and what it needs) matches the model: the "show me" button. */
export function solveNode(model: ERDiagramData, state: BuildState, id: string): BuildState {
  const byId = new Map(model.nodes.map((n) => [n.id, n]));
  const placed = { ...state.placed };
  let conns = [...state.conns];
  let seq = Date.now();
  const place = (nid: string) => {
    const n = byId.get(nid)!;
    placed[nid] = { kind: n.kind, x: placed[nid]?.x ?? n.x, y: placed[nid]?.y ?? n.y };
  };
  const n = byId.get(id);
  if (!n) return state;
  place(id);
  if (isAttribute(n.kind) && n.parent) {
    if (!placed[n.parent]) place(n.parent);
    conns = conns.filter((c) => c.from !== id);
    conns.push({ id: `c${seq++}`, from: id, to: n.parent });
  }
  if (categoryOf(n.kind) === "relationship") {
    conns = conns.filter((c) => c.from !== id);
    for (const l of model.links.filter((x) => x.rel === id)) {
      if (!placed[l.ent]) place(l.ent);
      conns.push({ id: `c${seq++}`, from: id, to: l.ent, card: (many(l.card) ? (l.card === "M" ? "M" : "N") : "1") as Conn["card"], total: !!l.total });
    }
  }
  return { placed, conns };
}

/** What happens when the learner connects shape `a` to shape `b`. */
export function connect(state: BuildState, a: string, b: string, newId: string): { state: BuildState; error?: string; conn?: Conn } {
  const ka = state.placed[a]?.kind,
    kb = state.placed[b]?.kind;
  if (a === b) return { state, error: "Drop the line on a different shape." };
  if (!ka || !kb) return { state, error: "Choose what each shape is before connecting them." };
  const ca = categoryOf(ka),
    cb = categoryOf(kb);
  if (ca === "entity" && cb === "entity") return { state, error: "Entity types are never joined directly: connect them through a relationship diamond." };
  if (ca === "relationship" && cb === "relationship") return { state, error: "Two relationships can't be joined: a relationship links entity types." };
  // An attribute hangs from exactly one owner; the dragged attribute is the part when both are attributes.
  if (ca === "attribute" || cb === "attribute") {
    const [child, parent] = ca === "attribute" ? [a, b] : [b, a];
    const conn: Conn = { id: newId, from: child, to: parent };
    return { state: { ...state, conns: [...state.conns.filter((c) => c.from !== child), conn] }, conn };
  }
  const [rel, ent] = ca === "relationship" ? [a, b] : [b, a];
  const existing = state.conns.filter((c) => c.from === rel && c.to === ent).length;
  if (existing >= 2) return { state, error: "These two are already connected twice (that's the most, for a recursive relationship)." };
  const conn: Conn = { id: newId, from: rel, to: ent };
  return { state: { ...state, conns: [...state.conns, conn] }, conn };
}

export function removeNode(state: BuildState, id: string): BuildState {
  const placed = { ...state.placed };
  delete placed[id];
  return { placed, conns: state.conns.filter((c) => c.from !== id && c.to !== id) };
}

export const EMPTY_BUILD: BuildState = { placed: {}, conns: [] };
