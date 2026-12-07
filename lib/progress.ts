"use client";

// Lesson progress, stored only in this browser (there are no user accounts).
// One versioned key keeps everything together so it can be migrated later.
import { useCallback, useSyncExternalStore } from "react";

const KEY = "course-rundown:progress:v1";
const EVENT = "course-rundown:progress";

export type ProgressState = {
  completed: Record<string, number>; // lessonId → completion time (ms)
  lastVisited: Record<string, string>; // courseSlug → lessonId
  lastLesson?: string; // the lesson opened most recently, in any course
};

const empty: ProgressState = { completed: {}, lastVisited: {} };

let cachedRaw: string | null = null;
let cachedState: ProgressState = empty;

function read(): ProgressState {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return empty;
  }
  if (raw === cachedRaw) return cachedState;
  cachedRaw = raw;
  try {
    const parsed = raw ? (JSON.parse(raw) as Partial<ProgressState>) : {};
    cachedState = { completed: parsed.completed ?? {}, lastVisited: parsed.lastVisited ?? {}, lastLesson: parsed.lastLesson };
  } catch {
    cachedState = empty;
  }
  return cachedState;
}

function write(next: ProgressState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage full or disabled: progress just isn't saved.
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback); // other tabs
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function useProgress() {
  const state = useSyncExternalStore(subscribe, read, () => empty);

  const setCompleted = useCallback((lessonId: string, done: boolean) => {
    const current = read();
    const completed = { ...current.completed };
    if (done) completed[lessonId] = Date.now();
    else delete completed[lessonId];
    write({ ...current, completed });
  }, []);

  const markVisited = useCallback((courseSlug: string, lessonId: string) => {
    const current = read();
    if (current.lastVisited[courseSlug] === lessonId && current.lastLesson === lessonId) return;
    write({ ...current, lastVisited: { ...current.lastVisited, [courseSlug]: lessonId }, lastLesson: lessonId });
  }, []);

  return { state, setCompleted, markVisited };
}
