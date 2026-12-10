/**
 * Processes, job control, packages and resource reports for the practice shell (lib/linux/shell.ts).
 *
 * Nothing really runs: each "process" is a row in `state.procs`. `sleep` creates one, `&` puts it in
 * the background, Ctrl+Z / Ctrl+C (via `signalForeground`) and `kill` change or remove it, and
 * ps, top, jobs and pstree report on the rows. The numbers are fixed so lessons and tests can
 * describe the output exactly.
 */
import type { ShellState } from "./shell";

export type ProcStat = "R" | "S" | "T" | "Z" | "I";

export type Proc = {
  pid: number;
  ppid: number;
  user: string;
  /** The full command line, as ps -ef shows it. */
  cmd: string;
  stat: ProcStat;
  /** Extra STAT letters (s session leader, + foreground, < high priority, N low priority). */
  flags?: string;
  nice: number;
  cpu: number;
  mem: number;
  vsz: number;
  rss: number;
  tty: string;
  start: string;
  time: string;
  /** Shell job number, for processes started from this shell. */
  job?: number;
  /** Ignores SIGTERM (so the lesson can show the escalation to SIGKILL). */
  ignoresTerm?: boolean;
  /** The command line as typed, for the jobs listing. */
  line?: string;
};

export type SysResult = { out: string; err: string; code: number };
const ok = (out = ""): SysResult => ({ out, err: "", code: 0 });
const fail = (err: string, code = 1, out = ""): SysResult => ({ out, err, code });

export const SHELL_PID = 1203;
export const CORES = 2;

export function initialProcs(): Proc[] {
  const p = (pid: number, ppid: number, user: string, cmd: string, stat: ProcStat, extra: Partial<Proc> = {}): Proc => ({
    pid,
    ppid,
    user,
    cmd,
    stat,
    nice: 0,
    cpu: 0,
    mem: 0.1,
    vsz: 10_000,
    rss: 2_000,
    tty: "?",
    start: "07:00",
    time: "0:00",
    ...extra,
  });
  return [
    p(1, 0, "root", "/sbin/init splash", "S", { flags: "s", mem: 0.3, vsz: 167_740, rss: 12_996, time: "0:02" }),
    p(2, 0, "root", "[kthreadd]", "S", { vsz: 0, rss: 0, mem: 0 }),
    p(412, 1, "root", "/usr/lib/systemd/systemd-journald", "S", { flags: "s", mem: 0.4, vsz: 50_412, rss: 16_220 }),
    p(448, 1, "root", "/usr/lib/systemd/systemd-udevd", "S", { flags: "s", mem: 0.2, vsz: 25_980, rss: 7_120 }),
    p(640, 1, "root", "/usr/sbin/cron -f -P", "S", { flags: "s", vsz: 9_480, rss: 2_712 }),
    p(655, 1, "syslog", "/usr/sbin/rsyslogd -n -iNONE", "S", { flags: "sl", mem: 0.1, vsz: 222_404, rss: 5_660 }),
    p(812, 1, "root", "sshd: /usr/sbin/sshd -D [listener] 0 of 10-100 startups", "S", { flags: "s", mem: 0.2, vsz: 12_204, rss: 7_904 }),
    p(1180, 812, "root", "sshd: student [priv]", "S", { flags: "s", mem: 0.2, vsz: 15_412, rss: 9_220, start: "09:00" }),
    p(1188, 1180, "student", "sshd: student@pts/0", "S", { mem: 0.1, vsz: 15_412, rss: 6_120, start: "09:00" }),
    p(SHELL_PID, 1188, "student", "-bash", "S", { flags: "s", mem: 0.1, vsz: 11_004, rss: 5_256, tty: "pts/0", start: "09:00" }),
    p(1470, 1, "student", "python3 /opt/report-gen.py", "S", { mem: 0.6, vsz: 31_200, rss: 22_840, start: "09:05" }),
    p(1491, 1470, "student", "[python3] <defunct>", "Z", { mem: 0, vsz: 0, rss: 0, start: "09:05" }),
    p(1520, 1, "student", "stress-cpu --hog", "R", { cpu: 97.3, mem: 0.1, vsz: 3_180, rss: 1_024, start: "09:12", time: "28:41" }),
    p(1544, 1, "student", "backup-sync --watch /home/student", "S", { cpu: 0.3, mem: 0.4, vsz: 18_600, rss: 14_200, start: "09:14", ignoresTerm: true }),
  ];
}

/* ---------------------------------------------------------------- helpers */

const isRoot = (s: ShellState, asRoot?: boolean) => asRoot || s.users.find((u) => u.name === s.sessions[s.sessions.length - 1].user)?.uid === 0;
const me = (s: ShellState) => s.sessions[s.sessions.length - 1].user;
const comm = (p: Proc) => {
  if (p.cmd.startsWith("[")) return p.cmd.replace(/^\[|\].*$/g, "");
  if (p.cmd.startsWith("sshd")) return "sshd";
  const first = p.cmd.split(/\s+/)[0].replace(/^-/, "");
  if (first === "/sbin/init") return "systemd";
  return first.split("/").pop()!;
};
const statOf = (s: ShellState, p: Proc) => p.stat + (p.nice < 0 ? "<" : p.nice > 0 ? "N" : "") + (p.flags ?? "") + (s.fg === p.pid ? "+" : "");
const jobsOf = (s: ShellState) => s.procs.filter((p) => p.job !== undefined).sort((a, b) => a.job! - b.job!);
const pad = (v: string | number, n: number) => String(v).padStart(n);
const padR = (v: string | number, n: number) => String(v).padEnd(n);

/** The current (+) and previous (-) job: the most recently started or stopped. */
function jobMarks(s: ShellState): Map<number, "+" | "-"> {
  const order = [...jobsOf(s)].sort((a, b) => (b.stat === "T" ? 1 : 0) - (a.stat === "T" ? 1 : 0) || b.job! - a.job!);
  const m = new Map<number, "+" | "-">();
  if (order[0]) m.set(order[0].job!, "+");
  if (order[1]) m.set(order[1].job!, "-");
  return m;
}

function jobLine(s: ShellState, p: Proc, state: string, withPid = false) {
  const mark = jobMarks(s).get(p.job!) ?? " ";
  return `[${p.job}]${mark}  ${withPid ? `${p.pid} ` : ""}${padR(state, 22)}  ${p.line ?? p.cmd}`;
}

function findJob(s: ShellState, spec?: string): Proc | undefined {
  const jobs = jobsOf(s);
  if (!spec || spec === "%" || spec === "%+" || spec === "%%") {
    const cur = [...jobMarks(s).entries()].find(([, v]) => v === "+");
    return cur ? jobs.find((j) => j.job === cur[0]) : undefined;
  }
  if (spec === "%-") {
    const prev = [...jobMarks(s).entries()].find(([, v]) => v === "-");
    return prev ? jobs.find((j) => j.job === prev[0]) : undefined;
  }
  const n = Number(spec.replace(/^%/, ""));
  return jobs.find((j) => j.job === n);
}

/* ---------------------------------------------------------------- starting jobs */

/** Starts a long-running command (sleep). In the background it prints [n] PID; in the foreground it holds the terminal. */
export function startProcess(s: ShellState, line: string, bg: boolean, nice = 0, asRoot = false): SysResult {
  const pid = s.nextPid++;
  const used = new Set(jobsOf(s).map((j) => j.job));
  let job = 1;
  while (used.has(job)) job++;
  s.procs.push({
    pid,
    ppid: SHELL_PID,
    user: asRoot ? "root" : me(s),
    cmd: line.replace(/\s*&\s*$/, "").replace(/^nice\s+(-n\s+-?\d+\s+|-\d+\s+)?/, "").replace(/^sudo\s+/, ""),
    stat: "S",
    nice,
    cpu: 0,
    mem: 0,
    vsz: 8_276,
    rss: 1_920,
    tty: "pts/0",
    start: "09:41",
    time: "0:00",
    job,
    line: line.replace(/\s*&\s*$/, "") + (bg ? " &" : ""),
  });
  if (bg) return ok(`[${job}] ${pid}\n`);
  s.fg = pid;
  return ok();
}

/** Ctrl+C (INT), Ctrl+Z (TSTP) or a natural finish (DONE) for the foreground job. */
export function foregroundSignal(s: ShellState, sig: "INT" | "TSTP" | "DONE"): string[] {
  const p = s.procs.find((x) => x.pid === s.fg);
  s.fg = undefined;
  if (!p) return [];
  if (sig === "TSTP") {
    p.stat = "T";
    p.line = (p.line ?? p.cmd).replace(/ &$/, "");
    return ["^Z", jobLine(s, p, "Stopped")];
  }
  s.procs = s.procs.filter((x) => x.pid !== p.pid);
  s.lastStatus = sig === "INT" ? 130 : 0;
  return sig === "INT" ? ["^C"] : [];
}

/* ---------------------------------------------------------------- job control */

export function cmdJobs(s: ShellState, args: string[]): SysResult {
  const l = args.includes("-l");
  const lines = jobsOf(s).map((p) => jobLine(s, p, p.stat === "T" ? "Stopped" : "Running", l));
  return ok(lines.length ? lines.join("\n") + "\n" : "");
}

export function cmdFg(s: ShellState, args: string[]): SysResult {
  const p = findJob(s, args[0]);
  if (!p) return fail(`bash: fg: ${args[0] ?? "current"}: no such job`);
  p.stat = "S";
  p.line = (p.line ?? p.cmd).replace(/ &$/, "");
  s.fg = p.pid;
  return ok(p.line + "\n");
}

export function cmdBg(s: ShellState, args: string[]): SysResult {
  const p = findJob(s, args[0]);
  if (!p) return fail(`bash: bg: ${args[0] ?? "current"}: no such job`);
  if (p.stat !== "T") return fail(`bash: bg: job ${p.job} already in background`);
  p.stat = "S";
  p.line = (p.line ?? p.cmd).replace(/ &$/, "") + " &";
  const mark = jobMarks(s).get(p.job!) ?? " ";
  return ok(`[${p.job}]${mark} ${p.line}\n`);
}

/* ---------------------------------------------------------------- signals */

const SIGNALS: [number, string][] = [
  [1, "HUP"], [2, "INT"], [3, "QUIT"], [9, "KILL"], [15, "TERM"], [18, "CONT"], [19, "STOP"], [20, "TSTP"],
];
const sigByName = (v: string): number | undefined => {
  const t = v.toUpperCase().replace(/^SIG/, "");
  if (/^\d+$/.test(t)) return SIGNALS.some(([n]) => n === Number(t)) ? Number(t) : undefined;
  return SIGNALS.find(([, n]) => n === t)?.[0];
};
const sigName = (n: number) => SIGNALS.find(([k]) => k === n)?.[1] ?? String(n);

const KILL_LIST = `
 1) SIGHUP	 2) SIGINT	 3) SIGQUIT	 4) SIGILL	 5) SIGTRAP
 6) SIGABRT	 7) SIGBUS	 8) SIGFPE	 9) SIGKILL	10) SIGUSR1
11) SIGSEGV	12) SIGUSR2	13) SIGPIPE	14) SIGALRM	15) SIGTERM
16) SIGSTKFLT	17) SIGCHLD	18) SIGCONT	19) SIGSTOP	20) SIGTSTP
21) SIGTTIN	22) SIGTTOU	23) SIGURG	24) SIGXCPU	25) SIGXFSZ
`.trimStart();

/** Delivers a signal to one process. Returns a line to print (job status) or an error. */
function deliver(s: ShellState, p: Proc, sig: number, asRoot: boolean, label: string): { line?: string; err?: string } {
  if (!isRoot(s, asRoot) && p.user !== me(s)) return { err: `bash: kill: (${label}) - Operation not permitted` };
  if (p.pid === 1) return {}; // init ignores signals it has no handler for, even from root
  if (p.stat === "Z") return {}; // a zombie has already exited; only its parent can remove it
  const name = sigName(sig);
  if (name === "STOP" || name === "TSTP") {
    p.stat = "T";
    if (s.fg === p.pid) s.fg = undefined;
    return p.job !== undefined ? { line: jobLine(s, p, "Stopped") } : {};
  }
  if (name === "CONT") {
    if (p.stat === "T") p.stat = p.cpu > 50 ? "R" : "S";
    return {};
  }
  if (name === "TERM" && p.ignoresTerm) return {};
  // HUP, INT, QUIT, TERM and KILL end the process.
  const word = name === "KILL" ? "Killed" : name === "INT" ? "Interrupt" : name === "HUP" ? "Hangup" : "Terminated";
  const line = p.job !== undefined ? jobLine(s, p, word) : undefined;
  s.procs = s.procs.filter((x) => x.pid !== p.pid);
  if (s.fg === p.pid) s.fg = undefined;
  // Children are adopted by systemd (PID 1), which reaps any zombies among them at once.
  s.procs = s.procs.filter((x) => !(x.ppid === p.pid && x.stat === "Z"));
  for (const c of s.procs) if (c.ppid === p.pid) c.ppid = 1;
  return { line };
}

export function cmdKill(s: ShellState, argv: string[], asRoot = false): SysResult {
  if (!argv.length) return fail("kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]", 2);
  if (argv[0] === "-l" || argv[0] === "-L") {
    if (argv[1]) {
      const n = /^\d+$/.test(argv[1]) ? sigName(Number(argv[1])) : String(sigByName(argv[1]) ?? "");
      return n ? ok(n + "\n") : fail(`bash: kill: ${argv[1]}: invalid signal specification`);
    }
    return ok(KILL_LIST);
  }
  let sig = 15;
  let i = 0;
  if (argv[0] === "-s" || argv[0] === "-n") {
    const n = sigByName(argv[1] ?? "");
    if (n === undefined) return fail(`bash: kill: ${argv[1]}: invalid signal specification`);
    sig = n;
    i = 2;
  } else if (argv[0].startsWith("-")) {
    const n = sigByName(argv[0].slice(1));
    if (n === undefined) return fail(`bash: kill: ${argv[0].slice(1)}: invalid signal specification`);
    sig = n;
    i = 1;
  }
  const out: string[] = [];
  const errs: string[] = [];
  for (const t of argv.slice(i)) {
    const p = t.startsWith("%") ? findJob(s, t) : s.procs.find((x) => x.pid === Number(t));
    if (!p) {
      errs.push(t.startsWith("%") ? `bash: kill: ${t}: no such job` : /^\d+$/.test(t) ? `bash: kill: (${t}) - No such process` : `bash: kill: ${t}: arguments must be process or job IDs`);
      continue;
    }
    const r = deliver(s, p, sig, asRoot, t);
    if (r.err) errs.push(r.err);
    if (r.line) out.push(r.line);
  }
  return { out: out.length ? out.join("\n") + "\n" : "", err: errs.join("\n"), code: errs.length ? 1 : 0 };
}

export function cmdKillall(s: ShellState, argv: string[], asRoot = false, name = "killall"): SysResult {
  let sig = 15;
  const rest: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-s" || a === "--signal") sig = sigByName(argv[++i] ?? "") ?? 15;
    else if (/^-\w+$/.test(a) && sigByName(a.slice(1)) !== undefined) sig = sigByName(a.slice(1))!;
    else rest.push(a);
  }
  if (!rest.length) return fail(`${name}: no process selection criteria`, 2);
  const out: string[] = [];
  const errs: string[] = [];
  let any = false;
  for (const target of rest) {
    const hits = s.procs.filter((p) => (name === "pkill" ? comm(p).includes(target) || p.cmd.includes(target) : comm(p) === target));
    if (!hits.length && name === "killall") errs.push(`${target}: no process found`);
    for (const p of hits) {
      const r = deliver(s, p, sig, asRoot, String(p.pid));
      if (r.err && name === "killall") errs.push(`${target}(${p.pid}): Operation not permitted`);
      if (!r.err) any = true;
      if (r.line) out.push(r.line);
    }
  }
  return { out: out.length ? out.join("\n") + "\n" : "", err: errs.join("\n"), code: any ? 0 : 1 };
}

export function cmdPgrep(s: ShellState, argv: string[]): SysResult {
  let user: string | undefined;
  let list = false;
  let full = false;
  const pats: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-u") user = argv[++i];
    else if (a === "-l") list = true;
    else if (a === "-a") full = true;
    else if (a === "-f") full = true;
    else if (a.startsWith("-") && /^-[laf]+$/.test(a)) {
      if (a.includes("l")) list = true;
      if (a.includes("a") || a.includes("f")) full = true;
    } else pats.push(a);
  }
  if (!pats.length && !user) return fail("pgrep: no matching criteria specified\nTry `pgrep --help' for more information.", 2);
  let re: RegExp;
  try {
    re = new RegExp(pats[0] ?? ".");
  } catch {
    return fail(`pgrep: invalid regular expression`, 2);
  }
  const hits = s.procs.filter((p) => (!user || p.user === user) && re.test(full ? p.cmd : comm(p)));
  const lines = hits.map((p) => (full ? `${p.pid} ${p.cmd}` : list ? `${p.pid} ${comm(p)}` : String(p.pid)));
  return { out: lines.length ? lines.join("\n") + "\n" : "", err: "", code: hits.length ? 0 : 1 };
}

/* ---------------------------------------------------------------- ps, pstree, top */

type Col = { key: string; head: string; w: number; left?: boolean; get: (p: Proc) => string };
const COLS: Record<string, Col> = {
  pid: { key: "pid", head: "PID", w: 7, get: (p) => String(p.pid) },
  ppid: { key: "ppid", head: "PPID", w: 7, get: (p) => String(p.ppid) },
  user: { key: "user", head: "USER", w: 8, left: true, get: (p) => p.user },
  uid: { key: "uid", head: "UID", w: 5, get: (p) => p.user },
  stat: { key: "stat", head: "STAT", w: 4, left: true, get: () => "" },
  s: { key: "s", head: "S", w: 1, left: true, get: (p) => p.stat },
  "%cpu": { key: "%cpu", head: "%CPU", w: 4, get: (p) => p.cpu.toFixed(1) },
  pcpu: { key: "pcpu", head: "%CPU", w: 4, get: (p) => p.cpu.toFixed(1) },
  "%mem": { key: "%mem", head: "%MEM", w: 4, get: (p) => p.mem.toFixed(1) },
  pmem: { key: "pmem", head: "%MEM", w: 4, get: (p) => p.mem.toFixed(1) },
  ni: { key: "ni", head: "NI", w: 3, get: (p) => String(p.nice) },
  nice: { key: "nice", head: "NI", w: 3, get: (p) => String(p.nice) },
  tty: { key: "tty", head: "TT", w: 8, left: true, get: (p) => p.tty },
  time: { key: "time", head: "TIME", w: 8, get: (p) => `00:${p.time.padStart(5, "0")}` },
  comm: { key: "comm", head: "COMMAND", w: 15, left: true, get: (p) => comm(p) },
  cmd: { key: "cmd", head: "CMD", w: 0, left: true, get: (p) => p.cmd },
  args: { key: "args", head: "COMMAND", w: 0, left: true, get: (p) => p.cmd },
  command: { key: "command", head: "COMMAND", w: 0, left: true, get: (p) => p.cmd },
  vsz: { key: "vsz", head: "VSZ", w: 6, get: (p) => String(p.vsz) },
  rss: { key: "rss", head: "RSS", w: 5, get: (p) => String(p.rss) },
};

function sortProcs(list: Proc[], spec?: string) {
  if (!spec) return list;
  const desc = spec.startsWith("-");
  const key = spec.replace(/^[-+]/, "");
  const val = (p: Proc): number | string =>
    key === "%cpu" || key === "pcpu" ? p.cpu : key === "%mem" || key === "pmem" ? p.mem : key === "pid" ? p.pid : key === "rss" ? p.rss : key === "ni" ? p.nice : comm(p);
  return [...list].sort((a, b) => {
    const x = val(a),
      y = val(b);
    const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
    return desc ? -c : c;
  });
}

/** Orders processes as a tree (for --forest) and returns the indent for each. */
function forest(list: Proc[]): { p: Proc; depth: number }[] {
  const out: { p: Proc; depth: number }[] = [];
  const pids = new Set(list.map((p) => p.pid));
  const walk = (parent: number, depth: number) => {
    for (const p of list.filter((x) => x.ppid === parent).sort((a, b) => a.pid - b.pid)) {
      out.push({ p, depth });
      walk(p.pid, depth + 1);
    }
  };
  for (const r of list.filter((p) => !pids.has(p.ppid)).sort((a, b) => a.pid - b.pid)) {
    out.push({ p: r, depth: 0 });
    walk(r.pid, 1);
  }
  return out;
}
const tree = (cmd: string, depth: number) => (depth ? "    ".repeat(depth - 1) + " \\_ " + cmd : cmd);

export function cmdPs(s: ShellState, argv: string[]): SysResult {
  const self: Proc = { pid: s.nextPid, ppid: SHELL_PID, user: me(s), cmd: `ps ${argv.join(" ")}`.trim(), stat: "R", nice: 0, cpu: 0, mem: 0, vsz: 11_712, rss: 4_480, tty: "pts/0", start: "09:41", time: "0:00" };
  const all = [...s.procs, self];
  const joined = argv.join(" ");
  let sort: string | undefined;
  let fmt: string[] | undefined;
  let pids: number[] | undefined;
  let users: string[] | undefined;
  let everyone = false;
  let bsd = false;
  let full = false;
  let tree_ = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--sort=")) sort = a.slice(7);
    else if (a === "--sort") sort = argv[++i];
    else if (a === "--forest") tree_ = true;
    else if (a === "-o" || a === "o") fmt = (argv[++i] ?? "").split(",");
    else if (a.startsWith("-o")) fmt = a.slice(2).split(",");
    else if (a === "-p" || a === "p" || a === "--pid") pids = (argv[++i] ?? "").split(",").map(Number);
    else if (a === "-u" || a === "U" || a === "--user") users = (argv[++i] ?? "").split(",");
    else if (/^-[A-Za-z]+$/.test(a)) {
      for (const c of a.slice(1)) {
        if (c === "e" || c === "A") everyone = true;
        else if (c === "f") full = true;
        else if (c === "o") fmt = (argv[++i] ?? "").split(",");
        else if (c === "p") pids = (argv[++i] ?? "").split(",").map(Number);
        else if (c === "u") users = (argv[++i] ?? "").split(",");
        else if (c === "H") tree_ = true;
        else if (c === "l" || c === "F" || c === "y") full = true;
        else return fail(`error: unsupported option (BSD syntax)\n\nUsage:\n ps [options]\n\n Try 'ps --help <simple|list|output|threads|misc|all>'`);
      }
    } else if (/^[auxfwe]+$/.test(a)) {
      bsd = true;
      if (a.includes("a") || a.includes("x")) everyone = true;
      if (a.includes("f")) tree_ = true;
    } else return fail(`error: garbage option\n\nUsage:\n ps [options]`);
  }
  let list = all;
  if (pids) list = all.filter((p) => pids!.includes(p.pid));
  else if (users) list = all.filter((p) => users!.includes(p.user));
  else if (!everyone) list = all.filter((p) => p.tty === "pts/0" && p.user === (self.user === "root" ? p.user : self.user));
  list = sortProcs(list, sort);
  const rows: { p: Proc; depth: number }[] = tree_ ? forest(list) : list.map((p) => ({ p, depth: 0 }));
  if (!rows.length) return { out: fmt ? fmt.map((k) => COLS[k]?.head ?? k.toUpperCase()).join(" ") + "\n" : "    PID TTY          TIME CMD\n", err: "", code: 1 };

  if (fmt) {
    const cols = fmt.map((k) => COLS[k.toLowerCase()]);
    const bad = fmt.find((k, i) => !cols[i]);
    if (bad) return fail(`error: unknown user-defined format specifier "${bad}"`);
    const cell = (c: Col, v: string, last: boolean) => (last && c.w === 0 ? v : c.left ? padR(v, Math.max(c.w, c.head.length)) : pad(v, Math.max(c.w, c.head.length)));
    const head = cols.map((c, i) => cell(c, c.head, i === cols.length - 1)).join(" ").trimEnd();
    const lines = rows.map(({ p, depth }) =>
      cols
        .map((c, i) => {
          let v = c.key === "stat" ? statOf(s, p) : c.get(p);
          if ((c.key === "comm" || c.key === "cmd" || c.key === "args" || c.key === "command") && tree_) v = tree(v, depth);
          return cell(c, v, i === cols.length - 1);
        })
        .join(" ")
        .trimEnd()
    );
    return ok([head, ...lines].join("\n") + "\n");
  }
  if (bsd && /u/.test(joined)) {
    const head = "USER         PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND";
    const lines = rows.map(
      ({ p, depth }) =>
        `${padR(p.user, 8)} ${pad(p.pid, 7)} ${pad(p.cpu.toFixed(1), 4)} ${pad(p.mem.toFixed(1), 4)} ${pad(p.vsz, 6)} ${pad(p.rss, 5)} ${padR(p.tty, 8)} ${padR(statOf(s, p), 4)} ${p.start}  ${pad(p.time, 5)} ${tree(p.cmd, depth)}`
    );
    return ok([head, ...lines].join("\n") + "\n");
  }
  if (full) {
    const head = "UID          PID    PPID  C STIME TTY          TIME CMD";
    const lines = rows.map(
      ({ p, depth }) => `${padR(p.user, 8)} ${pad(p.pid, 7)} ${pad(p.ppid, 7)} ${pad(Math.round(p.cpu), 2)} ${p.start} ${padR(p.tty, 8)} 00:${p.time.padStart(5, "0")} ${tree(p.cmd, depth)}`
    );
    return ok([head, ...lines].join("\n") + "\n");
  }
  const head = "    PID TTY          TIME CMD";
  const lines = rows.map(({ p, depth }) => `${pad(p.pid, 7)} ${padR(p.tty, 8)} 00:${p.time.padStart(5, "0")} ${tree(comm(p), depth)}`);
  return ok([head, ...lines].join("\n") + "\n");
}

export function cmdPstree(s: ShellState, argv: string[]): SysResult {
  const showPid = argv.some((a) => /^-\w*p/.test(a));
  const label = (p: Proc) => (comm(p) === "kthreadd" ? "kthreadd" : comm(p)) + (showPid ? `(${p.pid})` : "");
  const lines: string[] = [];
  const draw = (p: Proc, prefix: string) => {
    const kids = s.procs.filter((c) => c.ppid === p.pid && c.pid !== p.pid).sort((a, b) => a.pid - b.pid);
    const me_ = label(p);
    if (!kids.length) {
      lines[lines.length - 1] += me_;
      return;
    }
    const indent = prefix + " ".repeat(me_.length);
    kids.forEach((k, i) => {
      if (i === 0) lines[lines.length - 1] += me_ + (kids.length === 1 ? "───" : "─┬─");
      else {
        lines.push(indent + (i === kids.length - 1 ? " └─" : " ├─"));
      }
      const nextPrefix = indent + (kids.length === 1 ? "   " : i === kids.length - 1 ? "   " : " │ ");
      draw(k, nextPrefix);
    });
  };
  const start = argv.find((a) => /^\d+$/.test(a));
  const rootProc = s.procs.find((p) => p.pid === Number(start ?? 1));
  if (!rootProc) return fail("");
  lines.push("");
  draw(rootProc, "");
  return ok(lines.join("\n") + "\n");
}

function loadAvg(s: ShellState) {
  const running = s.procs.filter((p) => p.stat === "R").length;
  return running ? "1.02, 0.97, 0.88" : "0.08, 0.21, 0.35";
}

export function cmdUptime(s: ShellState, argv: string[]): SysResult {
  if (argv.includes("-p") || argv.includes("--pretty")) return ok("up 2 hours, 41 minutes\n");
  if (argv.includes("-s") || argv.includes("--since")) return ok("2026-12-08 07:00:00\n");
  const users = new Set(s.sessions.map((x) => x.user)).size;
  return ok(` 09:41:00 up  2:41,  ${users} user${users === 1 ? "" : "s"},  load average: ${loadAvg(s)}\n`);
}

export function cmdFree(argv: string[]): SysResult {
  const h = argv.some((a) => /^-\w*h/.test(a) || a === "--human");
  const m = argv.includes("-m") || argv.includes("--mebi");
  if (h)
    return ok(
      "               total        used        free      shared  buff/cache   available\nMem:           3.8Gi       912Mi       1.8Gi        24Mi       1.1Gi       2.7Gi\nSwap:          2.0Gi          0B       2.0Gi\n"
    );
  if (m)
    return ok(
      "               total        used        free      shared  buff/cache   available\nMem:            3916         912        1874          24        1129        2721\nSwap:           2047           0        2047\n"
    );
  return ok(
    "               total        used        free      shared  buff/cache   available\nMem:         4009984      933888     1919180       24576     1156916     2786476\nSwap:        2097148           0     2097148\n"
  );
}

export function cmdTop(s: ShellState, htop: boolean): SysResult {
  const by = (st: ProcStat) => s.procs.filter((p) => p.stat === st).length;
  const total = s.procs.length;
  const users = new Set(s.sessions.map((x) => x.user)).size;
  const cpu = Math.min(99, s.procs.reduce((a, p) => a + p.cpu, 0) / CORES).toFixed(1);
  const rows = sortProcs(s.procs, "-%cpu").slice(0, 14);
  if (htop) {
    const bar = (pct: number) => "|".repeat(Math.round(pct / 4)).padEnd(25) + `${pct.toFixed(1)}%`;
    const head = [
      `  0[${bar(Math.min(100, Number(cpu) * 2 - 2))}]   Tasks: ${total}; ${by("R")} running`,
      `  1[${bar(2.1)}]   Load average: ${loadAvg(s).replace(/,/g, "")}`,
      `  Mem[${"|".repeat(9).padEnd(25)}912M/3.82G]   Uptime: 02:41:00`,
      `  Swp[${"".padEnd(25)}   0K/2.00G]`,
      "",
      "    PID USER       PRI  NI  VIRT   RES S  CPU% MEM%   TIME+  Command",
    ];
    const lines = rows.map((p) => `${pad(p.pid, 7)} ${padR(p.user, 9)} ${pad(20 + p.nice, 4)} ${pad(p.nice, 3)} ${pad(Math.round(p.vsz / 1024) + "M", 5)} ${pad(Math.round(p.rss / 1024) + "M", 5)} ${p.stat} ${pad(p.cpu.toFixed(1), 5)} ${pad(p.mem.toFixed(1), 4)} ${pad(p.time + ".00", 8)}  ${p.cmd}`);
    return ok([...head, ...lines, "", "F1Help  F2Setup F3Search F4Filter F5Tree  F6SortBy F7Nice - F8Nice + F9Kill  F10Quit", "(A snapshot: a real htop keeps refreshing until you press q or F10.)"].join("\n") + "\n");
  }
  const head = [
    `top - 09:41:00 up  2:41,  ${users} user${users === 1 ? "" : "s"},  load average: ${loadAvg(s)}`,
    `Tasks: ${pad(total, 3)} total, ${pad(by("R"), 3)} running, ${pad(by("S") + by("I"), 3)} sleeping, ${pad(by("T"), 3)} stopped, ${pad(by("Z"), 3)} zombie`,
    `%Cpu(s): ${pad(cpu, 4)} us,  1.2 sy,  0.0 ni, ${pad((100 - Number(cpu) - 1.5).toFixed(1), 4)} id,  0.2 wa,  0.0 hi,  0.1 si,  0.0 st`,
    "MiB Mem :   3916.0 total,   1874.2 free,    912.6 used,   1129.2 buff/cache",
    "MiB Swap:   2048.0 total,   2048.0 free,      0.0 used.   2721.5 avail Mem",
    "",
    "    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND",
  ];
  const lines = rows.map(
    (p) => `${pad(p.pid, 7)} ${padR(p.user, 8)} ${pad(20 + p.nice, 3)} ${pad(p.nice, 3)} ${pad(p.vsz, 7)} ${pad(p.rss, 6)} ${pad(Math.round(p.rss / 3), 6)} ${p.stat} ${pad(p.cpu.toFixed(1), 5)} ${pad(p.mem.toFixed(1), 5)} ${pad(p.time + ".00", 9)} ${comm(p)}`
  );
  return ok([...head, ...lines, "", "(A snapshot: a real top keeps refreshing. Keys there: q quit, P sort by CPU, M sort by memory, k kill, r renice.)"].join("\n") + "\n");
}

/* ---------------------------------------------------------------- priority */

export function parseNice(argv: string[]): { nice: number; rest: string[] } | { error: string } {
  if (argv[0] === "-n") {
    const v = Number(argv[1]);
    if (!/^-?\d+$/.test(argv[1] ?? "")) return { error: `nice: invalid adjustment '${argv[1] ?? ""}'` };
    return { nice: Math.max(-20, Math.min(19, v)), rest: argv.slice(2) };
  }
  if (/^-\d+$/.test(argv[0] ?? "")) return { nice: Math.min(19, Number(argv[0].slice(1))), rest: argv.slice(1) };
  if (/^--\d+$/.test(argv[0] ?? "")) return { nice: -Number(argv[0].slice(2)), rest: argv.slice(1) };
  return { nice: 10, rest: argv };
}

export function cmdRenice(s: ShellState, argv: string[], asRoot = false): SysResult {
  let value: number | undefined;
  const pids: number[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "-n") value = Number(argv[++i]);
    else if (a === "-p") continue;
    else if (/^[-+]?\d+$/.test(a)) {
      if (value === undefined) value = Number(a);
      else pids.push(Number(a));
    }
  }
  if (value === undefined || !pids.length) return fail("renice: bad value\nTry 'renice --help' for more information.");
  const out: string[] = [];
  const errs: string[] = [];
  for (const pid of pids) {
    const p = s.procs.find((x) => x.pid === pid);
    if (!p) {
      errs.push(`renice: failed to get priority for ${pid} (process ID): No such process`);
      continue;
    }
    const root = isRoot(s, asRoot);
    if (!root && p.user !== me(s)) {
      errs.push(`renice: failed to set priority for ${pid} (process ID): Operation not permitted`);
      continue;
    }
    const v = Math.max(-20, Math.min(19, value));
    if (!root && v < p.nice) {
      errs.push(`renice: failed to set priority for ${pid} (process ID): Permission denied`);
      continue;
    }
    out.push(`${pid} (process ID) old priority ${p.nice}, new priority ${v}`);
    p.nice = v;
  }
  return { out: out.length ? out.join("\n") + "\n" : "", err: errs.join("\n"), code: errs.length ? 1 : 0 };
}

/* ---------------------------------------------------------------- packages */

export const PACKAGES: Record<string, { version: string; bins: string[]; about: string; size: string }> = {
  tree: { version: "2.1.1-2", bins: ["tree"], about: "displays an indented directory tree, in color", size: "47.6 kB" },
  nano: { version: "7.2-2ubuntu0.1", bins: ["nano"], about: "small, friendly text editor inspired by Pico", size: "280 kB" },
  htop: { version: "3.3.0-4build1", bins: ["htop"], about: "interactive processes viewer", size: "171 kB" },
  curl: { version: "8.5.0-2ubuntu10.6", bins: ["curl"], about: "command line tool for transferring data with URL syntax", size: "226 kB" },
  git: { version: "1:2.43.0-1ubuntu7.1", bins: ["git"], about: "fast, scalable, distributed revision control system", size: "3,679 kB" },
  vim: { version: "2:9.1.0016-1ubuntu7.5", bins: ["vim"], about: "Vi IMproved - enhanced vi editor", size: "1,881 kB" },
  "net-tools": { version: "2.10-0.1ubuntu4", bins: ["ifconfig", "netstat"], about: "NET-3 networking toolkit", size: "204 kB" },
  "openssh-server": { version: "1:9.6p1-3ubuntu13.5", bins: ["sshd"], about: "secure shell (SSH) server, for secure access from remote machines", size: "510 kB" },
  cowsay: { version: "3.03+dfsg2-8", bins: ["cowsay"], about: "configurable talking cow", size: "18.6 kB" },
};
export const PREINSTALLED = ["tree", "nano"];

export function cmdApt(s: ShellState, argv: string[], asRoot = false, name = "apt"): SysResult {
  const [sub, ...rest] = argv.filter((a) => a !== "-y" && a !== "--yes");
  const pkgs = rest.filter((a) => !a.startsWith("-"));
  const root = isRoot(s, asRoot);
  const lockErr = (what: string) =>
    fail(
      what === "update"
        ? "E: Could not open lock file /var/lib/apt/lists/lock - open (13: Permission denied)\nE: Unable to lock directory /var/lib/apt/lists/\nW: Problem unlinking the file /var/cache/apt/pkgcache.bin - RemoveCaches (13: Permission denied)"
        : "E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock (/var/lib/dpkg/lock-frontend), are you root?",
      100
    );
  const warn = name === "apt" ? "\nWARNING: apt does not have a stable CLI interface. Use with caution in scripts.\n\n" : "";
  switch (sub) {
    case undefined:
      return fail(`${name} 2.7.14 (amd64)\nUsage: apt [options] command\n\nMost used commands:\n  list - list packages based on package names\n  search - search in package descriptions\n  show - show package details\n  install - install packages\n  remove - remove packages\n  update - update list of available packages\n  upgrade - upgrade the system by installing/upgrading packages`);
    case "update":
      if (!root) return lockErr("update");
      s.aptUpdated = true;
      return ok(
        "Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease\nGet:2 http://archive.ubuntu.com/ubuntu noble-updates InRelease [126 kB]\nGet:3 http://security.ubuntu.com/ubuntu noble-security InRelease [126 kB]\nFetched 252 kB in 1s (210 kB/s)\nReading package lists... Done\nBuilding dependency tree... Done\nReading state information... Done\n3 packages can be upgraded. Run 'apt list --upgradable' to see them.\n"
      );
    case "upgrade":
    case "full-upgrade":
      if (!root) return lockErr("install");
      return ok(
        "Reading package lists... Done\nBuilding dependency tree... Done\nReading state information... Done\nCalculating upgrade... Done\nThe following packages will be upgraded:\n  libssl3t64 openssl tzdata\n3 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.\nSetting up tzdata (2026a-0ubuntu0.24.04) ...\nSetting up openssl (3.0.13-0ubuntu3.5) ...\n"
      );
    case "install": {
      if (!root) return lockErr("install");
      if (!pkgs.length) return ok("Reading package lists... Done\nBuilding dependency tree... Done\nReading state information... Done\n0 upgraded, 0 newly installed, 0 to remove and 3 not upgraded.\n");
      const unknown = pkgs.find((p) => !PACKAGES[p]);
      if (unknown) return fail(`Reading package lists... Done\nBuilding dependency tree... Done\nReading state information... Done\nE: Unable to locate package ${unknown}`, 100);
      const lines = ["Reading package lists... Done", "Building dependency tree... Done", "Reading state information... Done"];
      const fresh = pkgs.filter((p) => !s.packages.includes(p));
      for (const p of pkgs.filter((x) => s.packages.includes(x))) lines.push(`${p} is already the newest version (${PACKAGES[p].version}).`);
      if (fresh.length) {
        lines.push("The following NEW packages will be installed:", "  " + fresh.join(" "));
        lines.push(`0 upgraded, ${fresh.length} newly installed, 0 to remove and 3 not upgraded.`);
        for (const p of fresh) {
          lines.push(`Get:1 http://archive.ubuntu.com/ubuntu noble/main amd64 ${p} amd64 ${PACKAGES[p].version} [${PACKAGES[p].size}]`);
          lines.push(`Selecting previously unselected package ${p}.`, `Unpacking ${p} (${PACKAGES[p].version}) ...`, `Setting up ${p} (${PACKAGES[p].version}) ...`);
          s.packages.push(p);
        }
        lines.push("Processing triggers for man-db (2.12.0-4build2) ...");
      } else lines.push("0 upgraded, 0 newly installed, 0 to remove and 3 not upgraded.");
      return ok(warn.trimStart() + lines.join("\n") + "\n");
    }
    case "remove":
    case "purge":
    case "autoremove": {
      if (!root) return lockErr("install");
      if (sub === "autoremove") return ok("Reading package lists... Done\nBuilding dependency tree... Done\nReading state information... Done\n0 upgraded, 0 newly installed, 0 to remove and 3 not upgraded.\n");
      const lines = ["Reading package lists... Done", "Building dependency tree... Done", "Reading state information... Done"];
      for (const p of pkgs) {
        if (!s.packages.includes(p)) {
          lines.push(PACKAGES[p] ? `Package '${p}' is not installed, so not removed` : `E: Unable to locate package ${p}`);
          continue;
        }
        lines.push(`Removing ${p} (${PACKAGES[p].version}) ...`);
        if (sub === "purge") lines.push(`Purging configuration files for ${p} (${PACKAGES[p].version}) ...`);
        s.packages = s.packages.filter((x) => x !== p);
      }
      return ok(lines.join("\n") + "\n");
    }
    case "list": {
      const installed = rest.includes("--installed");
      const upg = rest.includes("--upgradable");
      if (upg) return ok("Listing... Done\nlibssl3t64/noble-updates 3.0.13-0ubuntu3.5 amd64 [upgradable from: 3.0.13-0ubuntu3.4]\nopenssl/noble-updates 3.0.13-0ubuntu3.5 amd64 [upgradable from: 3.0.13-0ubuntu3.4]\ntzdata/noble-updates 2026a-0ubuntu0.24.04 all [upgradable from: 2025b-0ubuntu0.24.04]\n");
      const names = Object.keys(PACKAGES).filter((p) => (installed ? s.packages.includes(p) : true) && (!pkgs[0] || p.includes(pkgs[0].replace(/\*/g, ""))));
      return ok("Listing... Done\n" + names.map((p) => `${p}/noble ${PACKAGES[p].version} amd64${s.packages.includes(p) ? " [installed]" : ""}`).join("\n") + "\n");
    }
    case "search": {
      const t = (pkgs[0] ?? "").toLowerCase();
      const hits = Object.entries(PACKAGES).filter(([k, v]) => k.includes(t) || v.about.toLowerCase().includes(t));
      return ok("Sorting... Done\nFull Text Search... Done\n" + hits.map(([k, v]) => `${k}/noble ${v.version} amd64${s.packages.includes(k) ? " [installed]" : ""}\n  ${v.about}\n`).join("\n"));
    }
    case "show": {
      const p = PACKAGES[pkgs[0] ?? ""];
      if (!p) return fail(`N: Unable to locate package ${pkgs[0] ?? ""}\nE: No packages found`, 100);
      return ok(`Package: ${pkgs[0]}\nVersion: ${p.version}\nPriority: optional\nSection: utils\nOrigin: Ubuntu\nInstalled-Size: ${p.size}\nDescription: ${p.about}\n`);
    }
    default:
      return fail(`E: Invalid operation ${sub}`, 100);
  }
}

/** The program a command name belongs to, if it comes from an installable package. */
export function packageFor(cmd: string): string | undefined {
  return Object.entries(PACKAGES).find(([, v]) => v.bins.includes(cmd))?.[0];
}

export function cowsay(text: string): string {
  const t = text || "Moo";
  const line = "_".repeat(t.length + 2);
  return ` ${line}\n< ${t} >\n ${"-".repeat(t.length + 2)}\n        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||\n`;
}

/* ---------------------------------------------------------------- disks */

export function cmdDf(argv: string[]): SysResult {
  const h = argv.some((a) => /^-\w*h/.test(a));
  const target = argv.find((a) => !a.startsWith("-"));
  const rows = h
    ? [
        ["tmpfs", "392M", "1.6M", "390M", "1%", "/run"],
        ["/dev/sda2", "25G", "9.8G", "14G", "42%", "/"],
        ["tmpfs", "2.0G", "0", "2.0G", "0%", "/dev/shm"],
        ["/dev/sda1", "1.1G", "6.1M", "1.1G", "1%", "/boot/efi"],
        ["tmpfs", "392M", "124K", "392M", "1%", "/run/user/1000"],
      ]
    : [
        ["tmpfs", "400996", "1588", "399408", "1%", "/run"],
        ["/dev/sda2", "25626852", "10234412", "14063208", "43%", "/"],
        ["tmpfs", "2004988", "0", "2004988", "0%", "/dev/shm"],
        ["/dev/sda1", "1098632", "6220", "1092412", "1%", "/boot/efi"],
        ["tmpfs", "400996", "124", "400872", "1%", "/run/user/1000"],
      ];
  const shown = target ? rows.filter((r) => r[5] === (target.startsWith("/boot/efi") ? "/boot/efi" : "/")) : rows;
  const head = h ? "Filesystem      Size  Used Avail Use% Mounted on" : "Filesystem     1K-blocks     Used Available Use% Mounted on";
  const fmt = (r: string[]) => (h ? `${padR(r[0], 14)} ${pad(r[1], 5)} ${pad(r[2], 5)} ${pad(r[3], 5)} ${pad(r[4], 4)} ${r[5]}` : `${padR(r[0], 14)} ${pad(r[1], 9)} ${pad(r[2], 8)} ${pad(r[3], 9)} ${pad(r[4], 4)} ${r[5]}`);
  return ok([head, ...shown.map(fmt)].join("\n") + "\n");
}

export function cmdLsblk(): SysResult {
  return ok(
    "NAME   MAJ:MIN RM  SIZE RO TYPE MOUNTPOINTS\nloop0    7:0    0 74.3M  1 loop /snap/core22/1564\nsda      8:0    0   25G  0 disk \n├─sda1   8:1    0    1G  0 part /boot/efi\n└─sda2   8:2    0   24G  0 part /\nsr0     11:0    1 1024M  0 rom  \n"
  );
}
