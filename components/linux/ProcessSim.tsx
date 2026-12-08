"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import { useInView } from "@/components/anim/useInView";

type StateId = "new" | "ready" | "running" | "sleeping" | "stopped" | "zombie" | "gone";
type Proc = { pid: number; job: number; cmd: string; state: StateId; fg: boolean; cpu: number };

const NODES: Record<StateId, { x: number; y: number; label: string; code: string; text: string }> = {
  new: { x: 70, y: 60, label: "New", code: "", text: "Being created: the shell fork()s a copy of itself and exec()s the program." },
  ready: { x: 240, y: 60, label: "Ready", code: "R", text: "Runnable, waiting for the scheduler to give it a CPU." },
  running: { x: 430, y: 60, label: "Running", code: "R", text: "Executing on a CPU right now. ps shows R for both ready and running." },
  sleeping: { x: 335, y: 190, label: "Sleeping", code: "S", text: "Waiting for an event (input, a timer, the network). Most processes spend most of their time here." },
  stopped: { x: 110, y: 200, label: "Stopped", code: "T", text: "Paused by a signal (Ctrl+Z sends SIGTSTP, kill -STOP sends SIGSTOP) until SIGCONT (fg, bg or kill -CONT)." },
  zombie: { x: 560, y: 160, label: "Zombie", code: "Z", text: "Finished, but its parent has not yet collected its exit status with wait()." },
  gone: { x: 560, y: 260, label: "Reaped", code: "", text: "The parent collected the exit status; the PID is free again." },
};

const EDGES: { from: StateId; to: StateId; label: string; d: string }[] = [
  { from: "new", to: "ready", label: "admitted", d: "M110 60 L195 60" },
  { from: "ready", to: "running", label: "scheduled", d: "M285 52 L385 52" },
  { from: "running", to: "ready", label: "time slice over", d: "M385 70 L285 70" },
  { from: "running", to: "sleeping", label: "waits for I/O", d: "M420 85 Q400 160 375 178" },
  { from: "sleeping", to: "ready", label: "event happens", d: "M300 175 Q250 130 240 88" },
  { from: "running", to: "stopped", label: "SIGTSTP / SIGSTOP", d: "M400 85 Q260 230 150 205" },
  { from: "sleeping", to: "stopped", label: "", d: "M290 195 L155 200" },
  { from: "stopped", to: "ready", label: "SIGCONT", d: "M110 175 Q150 100 200 70" },
  { from: "running", to: "zombie", label: "exit / killed", d: "M470 70 Q545 85 555 135" },
  { from: "sleeping", to: "zombie", label: "", d: "M380 195 Q470 195 520 170" },
  { from: "stopped", to: "zombie", label: "SIGKILL", d: "M130 225 Q330 290 525 175" },
  { from: "zombie", to: "gone", label: "parent wait()s", d: "M560 185 L560 238" },
];

const PROGRAMS = [
  { cmd: "sleep 300", note: "waits on a timer", busy: false },
  { cmd: "ping 8.8.8.8", note: "waits on the network", busy: false },
  { cmd: "yes > /dev/null", note: "burns CPU", busy: true },
];

const STAT = (p: Proc) => (p.state === "running" || p.state === "ready" ? "R" : p.state === "sleeping" ? "S" : p.state === "stopped" ? "T" : "Z") + (p.fg ? "+" : "");

/**
 * Start programs in the foreground or background, press Ctrl+Z, and use jobs, fg, bg and
 * kill: the process table, the shell's messages and the state diagram all follow along.
 */
export default function ProcessSim() {
  const root = useRef<HTMLElement>(null);
  const inView = useInView(root);
  const [procs, setProcs] = useState<Proc[]>([]);
  const [log, setLog] = useState<string[]>(["$ # start a program, then try Ctrl+Z, jobs, bg, fg and kill"]);
  const [sel, setSel] = useState<number | null>(null);
  const [move, setMove] = useState<{ pid: number; path: StateId[]; n: number } | null>(null);
  const nextPid = useRef(2410);
  const moves = useRef(0);

  const say = (...l: string[]) => setLog((x) => [...x, ...l].slice(-14));
  const fgProc = procs.find((p) => p.fg && p.state !== "gone" && p.state !== "zombie");
  const live = procs.filter((p) => p.state !== "gone");

  const transition = (pid: number, path: StateId[], after?: Partial<Proc>) => {
    setProcs((ps) => ps.map((p) => (p.pid === pid ? { ...p, state: path[path.length - 1], ...after } : p)));
    setSel(pid);
    setMove({ pid, path, n: ++moves.current });
  };

  const start = (i: number, background: boolean) => {
    if (fgProc) return say(`(the terminal is busy with ${fgProc.cmd}: press Ctrl+Z or Ctrl+C first)`);
    const prog = PROGRAMS[i];
    const pid = nextPid.current++;
    const job = Math.max(0, ...live.map((p) => p.job)) + 1;
    const settled: StateId = prog.busy ? "running" : "sleeping";
    setProcs((ps) => [...ps, { pid, job, cmd: prog.cmd, state: "new", fg: !background, cpu: prog.busy ? 99 : 0 }]);
    say(`$ ${prog.cmd}${background ? " &" : ""}`, ...(background ? [`[${job}] ${pid}`] : prog.cmd.startsWith("ping") ? ["PING 8.8.8.8 56(84) bytes of data.", "64 bytes from 8.8.8.8: icmp_seq=1 ttl=117 time=21.4 ms"] : []));
    setTimeout(() => transition(pid, ["new", "ready", "running", ...(settled === "sleeping" ? (["sleeping"] as StateId[]) : [])]), 30);
  };

  const ctrlZ = () => {
    if (!fgProc) return say("(nothing is running in the foreground)");
    say("^Z", `[${fgProc.job}]+  Stopped                 ${fgProc.cmd}`);
    transition(fgProc.pid, [fgProc.state, "stopped"], { fg: false });
  };
  const ctrlC = () => {
    if (!fgProc) return say("^C");
    say("^C", ...(fgProc.cmd.startsWith("ping") ? ["--- 8.8.8.8 ping statistics ---", "4 packets transmitted, 4 received, 0% packet loss"] : []));
    transition(fgProc.pid, [fgProc.state, "zombie", "gone"], { fg: false });
  };
  const target = () => live.find((p) => p.pid === sel) ?? live[live.length - 1];
  const jobs = () => {
    say("$ jobs", ...live.filter((p) => !p.fg).map((p, i, arr) => `[${p.job}]${i === arr.length - 1 ? "+" : "-"}  ${p.state === "stopped" ? "Stopped" : "Running"}                 ${p.cmd}${p.state === "stopped" ? "" : " &"}`));
  };
  const ps = () => {
    say("$ ps", "    PID TTY      STAT   TIME CMD", "   2401 pts/0    Ss     0:00 bash", ...live.map((p) => `   ${p.pid} pts/0    ${STAT(p).padEnd(6)} 0:0${p.cpu ? 7 : 0} ${p.cmd.split(" >")[0]}`), `   ${nextPid.current + 50} pts/0    R+     0:00 ps`);
  };
  const bg = () => {
    const p = target();
    if (!p) return say("bash: bg: current: no such job");
    if (p.state !== "stopped") return say(`$ bg %${p.job}`, `bash: bg: job ${p.job} already in background`);
    say(`$ bg %${p.job}`, `[${p.job}]+ ${p.cmd} &`);
    transition(p.pid, ["stopped", "ready", "running", ...(p.cpu ? [] : (["sleeping"] as StateId[]))], { fg: false });
  };
  const fg = () => {
    const p = target();
    if (!p) return say("bash: fg: current: no such job");
    say(`$ fg %${p.job}`, p.cmd);
    transition(p.pid, p.state === "stopped" ? ["stopped", "ready", "running", ...(p.cpu ? [] : (["sleeping"] as StateId[]))] : [p.state], { fg: true });
  };
  const kill = (sig: "TERM" | "KILL" | "STOP" | "CONT") => {
    const p = target();
    if (!p) return say("kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ...");
    const cmd = sig === "TERM" ? `kill ${p.pid}` : `kill -${sig === "KILL" ? 9 : sig} ${p.pid}`;
    if (sig === "STOP") {
      say(`$ ${cmd}`, `[${p.job}]+  Stopped (signal)        ${p.cmd}`);
      return transition(p.pid, [p.state, "stopped"], { fg: false });
    }
    if (sig === "CONT") {
      say(`$ ${cmd}`);
      return transition(p.pid, p.state === "stopped" ? ["stopped", "ready", "running", ...(p.cpu ? [] : (["sleeping"] as StateId[]))] : [p.state]);
    }
    // A stopped process ignores SIGTERM until it is continued; SIGKILL cannot be ignored.
    if (sig === "TERM" && p.state === "stopped") {
      say(`$ ${cmd}`, "(SIGTERM waits: the process is stopped. It will die as soon as it gets SIGCONT, or use kill -9.)");
      return;
    }
    say(`$ ${cmd}`, `[${p.job}]+  ${sig === "KILL" ? "Killed" : "Terminated"}              ${p.cmd}`);
    transition(p.pid, [p.state, "zombie", "gone"], { fg: false });
  };

  useGSAP(
    () => {
      if (!inView || prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.from(q(".ps-node"), { autoAlpha: 0, scale: 0.6, transformOrigin: "50% 50%", duration: 0.45, stagger: 0.07, ease: "back.out(2)" });
      gsap.fromTo(q(".ps-edge"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.5, stagger: 0.05, delay: 0.3 });
    },
    { scope: root, dependencies: [inView] }
  );

  // Walk the token along the states a process passes through.
  useGSAP(
    () => {
      if (!move) return;
      const q = gsap.utils.selector(root);
      const tok = q(".ps-token");
      const tl = gsap.timeline();
      const reduce = prefersReducedMotion();
      move.path.forEach((s, i) => {
        const n = NODES[s];
        if (i === 0) tl.set(tok, { x: n.x, y: n.y, autoAlpha: 1 });
        else {
          const edge = q(`.ps-edge[data-from="${move.path[i - 1]}"][data-to="${s}"]`);
          if (edge.length && !reduce) tl.fromTo(edge, { stroke: "var(--accent)", strokeWidth: 3.5 }, { stroke: "var(--secondary)", strokeWidth: 1.5, duration: 0.9 }, ">-0.1");
          tl.to(tok, { x: n.x, y: n.y, duration: reduce ? 0 : 0.45, ease: "power2.inOut" }, "<");
        }
      });
      if (move.path[move.path.length - 1] === "gone") tl.to(tok, { autoAlpha: 0, duration: 0.4 });
      q(".ps-node").forEach((el) => {
        const on = el.getAttribute("data-id") === move.path[move.path.length - 1];
        tl.to(el.querySelector("rect"), { fill: on ? "var(--accent-bg)" : "var(--card)", duration: 0.3 }, "<");
      });
    },
    { scope: root, dependencies: [move?.n] }
  );

  const shownState = sel !== null ? procs.find((p) => p.pid === sel)?.state : undefined;
  const btn = "min-h-8 rounded-[var(--radius-sm)] border border-card-border bg-card px-2.5 font-mono text-xs text-body hover:border-accent hover:text-accent disabled:opacity-40";

  return (
    <figure ref={root} className="not-prose my-6 space-y-3 rounded-[var(--radius-md)] border border-card-border bg-muted p-4 sm:p-5" aria-label="Process states and job control simulator">
      <svg viewBox="0 0 640 300" className="h-auto w-full rounded-[var(--radius-sm)] bg-card" role="img" aria-label="Process state diagram: new, ready, running, sleeping, stopped, zombie, reaped">
        <defs>
          <marker id="ps-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
            <path d="M0 0 L10 5 L0 10z" fill="var(--secondary)" />
          </marker>
        </defs>
        {EDGES.map((e) => (
          <g key={`${e.from}-${e.to}`}>
            <path className="ps-edge" data-from={e.from} data-to={e.to} d={e.d} fill="none" stroke="var(--secondary)" strokeWidth={1.5} markerEnd="url(#ps-arrow)" />
          </g>
        ))}
        {EDGES.filter((e) => e.label).map((e) => {
          const nums = e.d.match(/-?\d+(\.\d+)?/g)!.map(Number);
          const x = (nums[0] + nums[nums.length - 2]) / 2;
          const y = (nums[1] + nums[nums.length - 1]) / 2;
          return (
            <text key={`l-${e.from}-${e.to}`} x={x} y={y - 6} textAnchor="middle" fontSize={10} fill="var(--secondary)" fontStyle="italic">
              {e.label}
            </text>
          );
        })}
        {(Object.keys(NODES) as StateId[]).map((id) => {
          const n = NODES[id];
          return (
            <g key={id} className="ps-node" data-id={id} transform={`translate(${n.x},${n.y})`}>
              <rect x={-42} y={-18} width={84} height={36} rx={18} fill="var(--card)" stroke="var(--heading)" strokeWidth={1.2} />
              <text y={n.code ? -1 : 4} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--heading)">
                {n.label}
              </text>
              {n.code && (
                <text y={12} textAnchor="middle" fontSize={10} fill="var(--secondary)" fontFamily="monospace">
                  STAT {n.code}
                </text>
              )}
            </g>
          );
        })}
        <circle className="ps-token" r={7} cx={0} cy={0} fill="var(--highlight)" stroke="var(--ink)" strokeWidth={1.5} style={{ opacity: 0 }} transform="translate(-30,-22)" />
      </svg>

      <p className="min-h-10 text-sm text-body" aria-live="polite">
        {shownState ? (
          <>
            <strong className="text-heading">{NODES[shownState].label}.</strong> {NODES[shownState].text}
          </>
        ) : (
          "Start a program below. The yellow token follows the selected process through its states."
        )}
      </p>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-secondary">Start a program</p>
          {PROGRAMS.map((p, i) => (
            <div key={p.cmd} className="flex flex-wrap items-center gap-1.5">
              <button type="button" className={btn} onClick={() => start(i, false)}>
                {p.cmd}
              </button>
              <button type="button" className={btn} onClick={() => start(i, true)}>
                {p.cmd} &amp;
              </button>
              <span className="text-xs text-secondary">{p.note}</span>
            </div>
          ))}
          <p className="pt-1 text-xs font-semibold uppercase tracking-wide text-secondary">Control it</p>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" className={btn} onClick={ctrlZ}>
              Ctrl+Z
            </button>
            <button type="button" className={btn} onClick={ctrlC}>
              Ctrl+C
            </button>
            <button type="button" className={btn} onClick={jobs}>
              jobs
            </button>
            <button type="button" className={btn} onClick={ps}>
              ps
            </button>
            <button type="button" className={btn} onClick={bg}>
              bg
            </button>
            <button type="button" className={btn} onClick={fg}>
              fg
            </button>
            <button type="button" className={btn} onClick={() => kill("TERM")}>
              kill PID
            </button>
            <button type="button" className={btn} onClick={() => kill("KILL")}>
              kill -9 PID
            </button>
            <button type="button" className={btn} onClick={() => kill("STOP")}>
              kill -STOP
            </button>
            <button type="button" className={btn} onClick={() => kill("CONT")}>
              kill -CONT
            </button>
          </div>
          {live.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead className="text-secondary">
                  <tr>
                    <th className="py-1 pr-2">PID</th>
                    <th className="pr-2">JOB</th>
                    <th className="pr-2">STAT</th>
                    <th className="pr-2">%CPU</th>
                    <th>CMD</th>
                  </tr>
                </thead>
                <tbody>
                  {live.map((p) => (
                    <tr key={p.pid} onClick={() => setSel(p.pid)} className={`cursor-pointer ${sel === p.pid ? "bg-accent-bg text-accent" : "text-body"}`}>
                      <td className="py-1 pr-2">{p.pid}</td>
                      <td className="pr-2">%{p.job}</td>
                      <td className="pr-2">{STAT(p)}</td>
                      <td className="pr-2">{p.state === "running" ? p.cpu || 1 : 0}</td>
                      <td>{p.cmd}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-1 text-xs text-secondary">Click a row to choose which process bg, fg and kill act on.</p>
            </div>
          )}
        </div>
        <pre className="max-h-72 min-h-48 overflow-auto rounded-[var(--radius-sm)] bg-[#16171f] p-3 font-mono text-xs leading-relaxed text-[#e4e6ee]" aria-live="polite">
          {log.join("\n")}
        </pre>
      </div>
    </figure>
  );
}
