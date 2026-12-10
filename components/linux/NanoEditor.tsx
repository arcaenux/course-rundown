"use client";

import { useEffect, useRef, useState } from "react";
import type { EditRequest } from "@/lib/linux/shell";

const KEYS: [string, string][] = [
  ["^G", "Help"],
  ["^O", "Write Out"],
  ["^K", "Cut"],
  ["^U", "Paste"],
  ["^X", "Exit"],
];

const HELP =
  "^O saves (Write Out), ^X exits, ^K cuts the current line, ^U pastes it back, ^G shows this help. In nano, ^ means Ctrl.";

/**
 * A small nano for the practice terminal. The keys work as in nano (Ctrl+O, Ctrl+X, Ctrl+K, Ctrl+U,
 * Ctrl+G), and the shortcut bar at the bottom can be clicked too, since some browsers keep a few
 * Ctrl keys for themselves.
 */
export default function NanoEditor({
  req,
  height,
  onSave,
  onExit,
}: {
  req: EditRequest;
  height: number;
  /** Writes the text; returns an error message, or null when it was saved. */
  onSave: (text: string) => string | null;
  onExit: () => void;
}) {
  const [text, setText] = useState(req.content);
  const [saved, setSaved] = useState(req.content);
  const [status, setStatus] = useState(req.note ?? "");
  const [confirm, setConfirm] = useState(false);
  const [clip, setClip] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  const modified = text !== saved;

  useEffect(() => {
    area.current?.focus();
  }, []);

  const write = (): boolean => {
    const out = text === "" || text.endsWith("\n") ? text : text + "\n";
    const err = onSave(out);
    if (err) {
      setStatus(`[ Error writing ${req.display}: ${err.split(": ").pop()} ]`);
      return false;
    }
    const n = out === "" ? 0 : out.split("\n").length - 1;
    setSaved(text);
    setStatus(`[ Wrote ${n} line${n === 1 ? "" : "s"} ]`);
    return true;
  };

  const exit = () => {
    if (modified) {
      setConfirm(true);
      setStatus("Save modified buffer?  Y Yes   N No   ^C Cancel");
      return;
    }
    onExit();
  };

  const cutLine = () => {
    const el = area.current;
    if (!el) return;
    const pos = el.selectionStart;
    const start = text.lastIndexOf("\n", pos - 1) + 1;
    let end = text.indexOf("\n", pos);
    end = end === -1 ? text.length : end + 1;
    setClip(text.slice(start, end));
    setText(text.slice(0, start) + text.slice(end));
    requestAnimationFrame(() => el.setSelectionRange(start, start));
  };

  const paste = () => {
    const el = area.current;
    if (!el || !clip) return;
    const pos = el.selectionStart;
    const lineStart = text.lastIndexOf("\n", pos - 1) + 1;
    setText(text.slice(0, lineStart) + clip + text.slice(lineStart));
    requestAnimationFrame(() => el.setSelectionRange(lineStart + clip.length, lineStart + clip.length));
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (confirm) {
      e.preventDefault();
      const k = e.key.toLowerCase();
      if (k === "y") {
        if (write()) onExit();
        else setConfirm(false);
      } else if (k === "n") onExit();
      else if ((e.ctrlKey && k === "c") || k === "escape") {
        setConfirm(false);
        setStatus("[ Cancelled ]");
      }
      return;
    }
    if (!e.ctrlKey) return;
    const k = e.key.toLowerCase();
    if (k === "o" || k === "s") {
      e.preventDefault();
      write();
    } else if (k === "x") {
      e.preventDefault();
      exit();
    } else if (k === "k") {
      e.preventDefault();
      cutLine();
    } else if (k === "u") {
      e.preventDefault();
      paste();
    } else if (k === "g") {
      e.preventDefault();
      setStatus(HELP);
    }
  };

  const press = (k: string) => {
    if (k === "^G") setStatus(HELP);
    else if (k === "^O") write();
    else if (k === "^K") cutLine();
    else if (k === "^U") paste();
    else if (k === "^X") exit();
    area.current?.focus();
  };

  return (
    <div className="flex flex-col bg-[#16171f] font-mono text-[0.8rem] text-[#e4e6ee]" style={{ height: height + 2 }} aria-label={`nano editing ${req.display}`} role="group">
      <div className="flex justify-between bg-[#d3d7cf] px-2 text-[#16171f]">
        <span>GNU nano 7.2</span>
        <span className="truncate px-2">{req.display}</span>
        <span>{modified ? "Modified" : " "}</span>
      </div>
      <label className="sr-only" htmlFor="nano-text">
        File contents
      </label>
      <textarea
        id="nano-text"
        ref={area}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={onKey}
        spellCheck={false}
        className="min-h-0 flex-1 resize-none bg-transparent px-2 py-1 leading-relaxed text-[#e4e6ee] caret-[#8ae234] outline-none"
      />
      <div className="min-h-[1.4em] px-2 text-center">
        {status && <span className="bg-[#d3d7cf] px-1 text-[#16171f]">{status}</span>}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-[#2b2d3a] px-2 py-1.5 text-xs">
        {confirm ? (
          <>
            <button type="button" className="hover:text-white" onClick={() => (write() ? onExit() : setConfirm(false))}>
              <span className="bg-[#d3d7cf] px-0.5 text-[#16171f]">Y</span> Yes
            </button>
            <button type="button" className="hover:text-white" onClick={onExit}>
              <span className="bg-[#d3d7cf] px-0.5 text-[#16171f]">N</span> No
            </button>
            <button type="button" className="hover:text-white" onClick={() => setConfirm(false)}>
              <span className="bg-[#d3d7cf] px-0.5 text-[#16171f]">^C</span> Cancel
            </button>
          </>
        ) : (
          KEYS.map(([k, label]) => (
            <button key={k} type="button" className="hover:text-white" onClick={() => press(k)}>
              <span className="bg-[#d3d7cf] px-0.5 text-[#16171f]">{k}</span> {label}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
