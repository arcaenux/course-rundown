/** Joins the practice room's missions, drills and shortcuts into one coverage map of the CSM 255 concepts. */
import { DRILLS } from "./drills";
import { CONCEPTS, MISSIONS } from "./practiceRoom";
import { SHORTCUTS } from "./shortcuts";

export type Source = { kind: "mission"; missionId: string; label: string } | { kind: "drill"; topic: string; label: string } | { kind: "shortcut"; area: string; label: string };

export type RoomProgress = {
  /** Ticks per mission, in task order. */
  missions: Record<string, boolean[]>;
  /** Drill ids answered correctly at least once. */
  drills: Record<string, boolean>;
  /** Shortcuts (area:combo) answered correctly at least once. */
  keys: Record<string, boolean>;
};

export const EMPTY_PROGRESS: RoomProgress = { missions: {}, drills: {}, keys: {} };

export const shortcutKey = (s: { area: string; combo: string }) => `${s.area}:${s.combo}`;

/** Where each concept can be practised. */
export const SOURCES: Map<string, Source[]> = (() => {
  const map = new Map<string, Source[]>(CONCEPTS.map((c) => [c.id, []]));
  const add = (id: string, src: Source) => {
    const list = map.get(id);
    if (list && !list.some((x) => x.label === src.label)) list.push(src);
  };
  for (const m of MISSIONS) for (const t of m.tasks) for (const c of t.concepts ?? []) add(c, { kind: "mission", missionId: m.id, label: m.title });
  for (const d of DRILLS) for (const c of d.concepts) add(c, { kind: "drill", topic: d.topic, label: "Exam drills" });
  for (const s of SHORTCUTS) add(s.concept, { kind: "shortcut", area: s.area, label: "Shortcut trainer" });
  return map;
})();

/** The concepts practised successfully so far. */
export function coveredConcepts(p: RoomProgress): Set<string> {
  const done = new Set<string>();
  for (const m of MISSIONS) m.tasks.forEach((t, i) => p.missions[m.id]?.[i] && t.concepts?.forEach((c) => done.add(c)));
  for (const d of DRILLS) if (p.drills[d.id]) d.concepts.forEach((c) => done.add(c));
  for (const s of SHORTCUTS) if (p.keys[shortcutKey(s)]) done.add(s.concept);
  return done;
}
