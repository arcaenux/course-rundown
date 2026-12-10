/**
 * A small, pure Ubuntu-style shell for the CSM 255 labs.
 *
 * It keeps a virtual filesystem (with owners, groups, permission bits, SUID / SGID / sticky),
 * user and group databases (written back into /etc/passwd, /etc/group, /etc/shadow), login
 * sessions (su, sudo -i, exit) and shell variables. A command line can use pipes, redirection,
 * &&, ||, ;, quotes, $VAR, $(...), ~ and the * ? [...] wildcards.
 *
 * Everything is pure: `run(state, line)` returns a new state and the output, and never touches
 * the real machine. Permission checks follow the real rules closely enough to teach them,
 * including the classic surprises: directory x is needed to enter, w+x on the parent to delete,
 * the sticky bit, SGID inheritance, umask, and new group membership only applying to new logins.
 */

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type FsNode = {
  type: "file" | "dir";
  /** Permission bits including the special bits (e.g. 0o4755). */
  mode: number;
  uid: number;
  gid: number;
  /** Minutes after the lab's start time; used for ls -l and ls -t. */
  mtime: number;
  content?: string;
  children?: Record<string, FsNode>;
};

import {
  CORES,
  PACKAGES,
  PREINSTALLED,
  SHELL_PID,
  cmdApt,
  cmdBg,
  cmdDf,
  cmdFg,
  cmdFree,
  cmdJobs,
  cmdKill,
  cmdKillall,
  cmdLsblk,
  cmdPgrep,
  cmdPs,
  cmdPstree,
  cmdRenice,
  cmdTop,
  cmdUptime,
  cowsay,
  foregroundSignal,
  initialProcs,
  packageFor,
  parseNice,
  startProcess,
  type Proc,
} from "./system";

export type User = { name: string; uid: number; gid: number; comment: string; home: string; shell: string };
export type Group = { name: string; gid: number; members: string[] };
export type Session = { user: string; groups: number[]; cwd: string; prevCwd: string };

export type ShellState = {
  root: FsNode;
  users: User[];
  groups: Group[];
  /** Login sessions; the last one is the active shell. su and sudo -i push, exit pops. */
  sessions: Session[];
  vars: Record<string, string>;
  umask: number;
  clock: number;
  lastStatus: number;
  history: string[];
  hostname: string;
  /** Running processes (see lib/linux/system.ts). */
  procs: Proc[];
  nextPid: number;
  /** PID of the job holding the terminal (sleep in the foreground), if any. */
  fg?: number;
  /** Installed packages that add commands (apt install). */
  packages: string[];
  aptUpdated?: boolean;
  /** Things lab checks look for that leave no other trace: "bang" (!! was used), "save:PATH" (nano saved a file). */
  events?: string[];
  /** Keyboard shortcuts used in the terminal (Tab, Up, Ctrl+R…), recorded by the terminal for lab checks. */
  keys?: string[];
  /** Set by nano for the terminal to open its editor; run() moves it into the result. */
  editRequest?: EditRequest;
};

/** What the terminal needs to open nano on a file. */
export type EditRequest = { path: string; display: string; content: string; asRoot: boolean; note?: string };

export type Seg = { t: string; c?: "dir" | "exe" | "err" | "dim" | "ok" | "sticky" | "suid" };
export type OutLine = Seg[];

export type RunResult = {
  state: ShellState;
  lines: OutLine[];
  /** The command reads from the keyboard (e.g. `cat > notes.txt`): ask for input, then run again with `stdin`. */
  needsInput?: boolean;
  clear?: boolean;
  /** A job now holds the terminal (e.g. `sleep 60`): show it until Ctrl+C, Ctrl+Z or it finishes. */
  foreground?: { pid: number; cmd: string; seconds: number };
  /** nano was started: open the editor. */
  edit?: EditRequest;
};

type CmdResult = { out: string; err: string; code: number; rich?: OutLine[] };
type Ctx = { state: ShellState; stdin: string | null; asRoot?: boolean; bg?: boolean; nice?: number };

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

const R = 4,
  W = 2,
  X = 1;

export const S_ISUID = 0o4000,
  S_ISGID = 0o2000,
  S_ISVTX = 0o1000;

const clone = <T,>(v: T): T => structuredClone(v);
const ok = (out = ""): CmdResult => ({ out, err: "", code: 0 });
const fail = (err: string, code = 1, out = ""): CmdResult => ({ out, err, code });

function session(s: ShellState): Session {
  return s.sessions[s.sessions.length - 1];
}
export function currentUser(s: ShellState): User {
  return s.users.find((u) => u.name === session(s).user)!;
}
function userByName(s: ShellState, name: string) {
  return s.users.find((u) => u.name === name);
}
function userById(s: ShellState, uid: number) {
  return s.users.find((u) => u.uid === uid);
}
function groupByName(s: ShellState, name: string) {
  return s.groups.find((g) => g.name === name);
}
function groupById(s: ShellState, gid: number) {
  return s.groups.find((g) => g.gid === gid);
}
const uname = (s: ShellState, uid: number) => userById(s, uid)?.name ?? String(uid);
const gname = (s: ShellState, gid: number) => groupById(s, gid)?.name ?? String(gid);

/** Group ids a user has according to the databases (primary + supplementary). */
export function dbGroups(s: ShellState, user: User): number[] {
  const ids = [user.gid, ...s.groups.filter((g) => g.members.includes(user.name)).map((g) => g.gid)];
  return [...new Set(ids)];
}

/* ------------------------------------------------------------------ */
/* Permission bits                                                     */
/* ------------------------------------------------------------------ */

/** "rwxr-sr-t" style string for the nine permission characters. */
export function permString(mode: number): string {
  const tri = (bits: number, special: boolean, ch: string) => {
    const r = bits & R ? "r" : "-";
    const w = bits & W ? "w" : "-";
    const x = bits & X ? (special ? ch : "x") : special ? ch.toUpperCase() : "-";
    return r + w + x;
  };
  return (
    tri((mode >> 6) & 7, !!(mode & S_ISUID), "s") + tri((mode >> 3) & 7, !!(mode & S_ISGID), "s") + tri(mode & 7, !!(mode & S_ISVTX), "t")
  );
}

export function modeString(node: Pick<FsNode, "type" | "mode">): string {
  return (node.type === "dir" ? "d" : "-") + permString(node.mode);
}

export function octal(mode: number, width = 3): string {
  return (mode & 0o7777).toString(8).padStart(width, "0");
}

/** Can the active session read / write / execute this node? Root may do anything except run a file with no x bit. */
function can(s: ShellState, node: FsNode, perm: number, asRoot = false): boolean {
  const u = asRoot ? userByName(s, "root")! : currentUser(s);
  if (u.uid === 0) {
    if (perm === X && node.type === "file") return (node.mode & 0o111) !== 0;
    return true;
  }
  const groups = asRoot ? [0] : session(s).groups;
  let bits: number;
  if (node.uid === u.uid) bits = (node.mode >> 6) & 7;
  else if (groups.includes(node.gid)) bits = (node.mode >> 3) & 7;
  else bits = node.mode & 7;
  return (bits & perm) !== 0;
}

function effUid(ctx: Ctx) {
  return ctx.asRoot ? 0 : currentUser(ctx.state).uid;
}

/* ------------------------------------------------------------------ */
/* Paths                                                               */
/* ------------------------------------------------------------------ */

export function splitPath(cwd: string, path: string): string[] {
  const parts = (path.startsWith("/") ? path : `${cwd}/${path}`).split("/");
  const out: string[] = [];
  for (const p of parts) {
    if (!p || p === ".") continue;
    if (p === "..") out.pop();
    else out.push(p);
  }
  return out;
}
const joinPath = (parts: string[]) => "/" + parts.join("/");

type Resolved = { node?: FsNode; parent?: FsNode; name: string; parts: string[]; error?: "ENOENT" | "EACCES" | "ENOTDIR" };

function resolve(ctx: Ctx, path: string): Resolved {
  const s = ctx.state;
  const parts = splitPath(session(s).cwd, path);
  let node: FsNode = s.root;
  let parent: FsNode | undefined;
  for (let i = 0; i < parts.length; i++) {
    if (node.type !== "dir") return { name: parts[i], parts, error: "ENOTDIR" };
    if (!can(s, node, X, ctx.asRoot)) return { name: parts[i], parts, error: "EACCES" };
    const next: FsNode | undefined = node.children![parts[i]];
    if (!next) return { parent: i === parts.length - 1 ? node : undefined, name: parts[i], parts, error: "ENOENT" };
    parent = node;
    node = next;
  }
  return { node, parent, name: parts[parts.length - 1] ?? "/", parts };
}

/** Like `resolve` but read-only and permission-free: for the UI and the lab checks. */
export function lookup(s: ShellState, path: string): FsNode | undefined {
  let node: FsNode | undefined = s.root;
  for (const p of splitPath("/", path)) {
    if (!node || node.type !== "dir") return undefined;
    node = node.children![p];
  }
  return node;
}

const ERR_TEXT = { ENOENT: "No such file or directory", EACCES: "Permission denied", ENOTDIR: "Not a directory" } as const;

function displayPath(s: ShellState, abs: string): string {
  const home = currentUser(s).home;
  if (abs === home) return "~";
  if (abs.startsWith(home + "/")) return "~" + abs.slice(home.length);
  return abs;
}

/* ------------------------------------------------------------------ */
/* Creating nodes                                                      */
/* ------------------------------------------------------------------ */

function newNode(ctx: Ctx, parent: FsNode, type: "file" | "dir", content = ""): FsNode {
  const s = ctx.state;
  const u = ctx.asRoot ? userByName(s, "root")! : currentUser(s);
  const base = type === "dir" ? 0o777 : 0o666;
  let mode = base & ~s.umask;
  let gid = ctx.asRoot ? 0 : u.gid;
  // SGID on the parent directory: new items inherit its group, and new directories keep SGID.
  if (parent.mode & S_ISGID) {
    gid = parent.gid;
    if (type === "dir") mode |= S_ISGID;
  }
  s.clock += 1;
  return type === "dir"
    ? { type, mode, uid: u.uid, gid, mtime: s.clock, children: {} }
    : { type, mode, uid: u.uid, gid, mtime: s.clock, content };
}

/** Write (or create) a file for redirection or a command. Returns an error string or null. */
function writeFile(ctx: Ctx, path: string, text: string, append: boolean): string | null {
  if (path === "/dev/null") return null;
  const r = resolve(ctx, path);
  if (r.error === "EACCES" || r.error === "ENOTDIR") return `${path}: ${ERR_TEXT[r.error]}`;
  if (r.node) {
    if (r.node.type === "dir") return `${path}: Is a directory`;
    if (!can(ctx.state, r.node, W, ctx.asRoot)) return `${path}: Permission denied`;
    r.node.content = append ? (r.node.content ?? "") + text : text;
    ctx.state.clock += 1;
    r.node.mtime = ctx.state.clock;
    return null;
  }
  if (!r.parent) return `${path}: No such file or directory`;
  if (!can(ctx.state, r.parent, W, ctx.asRoot) || !can(ctx.state, r.parent, X, ctx.asRoot)) return `${path}: Permission denied`;
  r.parent.children![r.name] = newNode(ctx, r.parent, "file", text);
  return null;
}

/** May the session delete or rename `name` inside `dir`? (w+x on the directory, and the sticky-bit rule.) */
function mayUnlink(ctx: Ctx, dir: FsNode, node: FsNode): boolean {
  const s = ctx.state;
  if (!can(s, dir, W, ctx.asRoot) || !can(s, dir, X, ctx.asRoot)) return false;
  if (dir.mode & S_ISVTX) {
    const uid = effUid(ctx);
    return uid === 0 || uid === node.uid || uid === dir.uid;
  }
  return true;
}

/* ------------------------------------------------------------------ */
/* Account files                                                       */
/* ------------------------------------------------------------------ */

function syncAccountFiles(s: ShellState) {
  const etc = s.root.children!.etc;
  const set = (name: string, content: string) => {
    const f = etc.children![name];
    if (f) f.content = content;
  };
  set("passwd", s.users.map((u) => `${u.name}:x:${u.uid}:${u.gid}:${u.comment}:${u.home}:${u.shell}`).join("\n") + "\n");
  set("group", s.groups.map((g) => `${g.name}:x:${g.gid}:${g.members.join(",")}`).join("\n") + "\n");
  set(
    "shadow",
    s.users
      .map((u) =>
        u.uid === 0 || u.uid >= 1000
          ? `${u.name}:$y$j9T$${u.name.slice(0, 3)}Q2kz9…:20430:0:99999:7:::`
          : `${u.name}:*:20430:0:99999:7:::`
      )
      .join("\n") + "\n"
  );
  set("gshadow", s.groups.map((g) => `${g.name}:!::${g.members.join(",")}`).join("\n") + "\n");
}

/* ------------------------------------------------------------------ */
/* The initial machine                                                 */
/* ------------------------------------------------------------------ */

const BINARIES = [
  "bash", "ls", "cat", "cp", "mv", "rm", "mkdir", "rmdir", "touch", "echo", "pwd", "grep", "find", "sort", "uniq", "head", "tail",
  "wc", "less", "man", "info", "chmod", "chown", "chgrp", "id", "whoami", "groups", "getent", "sudo", "su", "useradd", "adduser",
  "usermod", "userdel", "deluser", "groupadd", "groupdel", "gpasswd", "passwd", "date", "uname", "hostname", "who", "users", "tree",
  "stat", "env", "printenv", "which", "umask", "lsb_release", "clear", "history", "sed", "cut", "tr",
  "sleep", "ps", "pstree", "top", "kill", "killall", "pkill", "pgrep", "free", "uptime", "nproc", "nice", "renice",
  "apt", "apt-get", "df", "du", "lsblk", "nano", "more", "rmdir",
];

const OS_RELEASE = `PRETTY_NAME="Ubuntu 24.04.1 LTS"
NAME="Ubuntu"
VERSION_ID="24.04"
VERSION="24.04.1 LTS (Noble Numbat)"
VERSION_CODENAME=noble
ID=ubuntu
ID_LIKE=debian
HOME_URL="https://www.ubuntu.com/"
`;

const STUDENTS_CSV = `id,name,programme,score
1001,Ama Mensah,Computer Science,78
1002,Kofi Boateng,Computer Science,64
1003,Esi Owusu,Mathematics,91
1004,Yaw Asante,Computer Science,55
1005,Akosua Darko,Statistics,83
1006,Kwame Ofori,Mathematics,47
1007,Abena Sarpong,Computer Science,88
`;

const ACCESS_LOG = `10.0.0.5 GET /index.html 200
10.0.0.7 GET /login 200
10.0.0.5 POST /login 401
10.0.0.9 GET /admin 403
10.0.0.5 POST /login 200
10.0.0.7 GET /courses 200
10.0.0.9 GET /admin 403
10.0.0.12 GET /index.html 200
10.0.0.9 GET /etc/passwd 404
10.0.0.7 GET /logout 200
`;

const FRUITS = `mango
banana
pawpaw
banana
orange
apple
mango
pineapple
`;

const NUMBERS = `42
7
100
15
7
3
`;

type Spec = { m: number; u?: number; g?: number; c?: string; k?: Record<string, Spec> };

function build(spec: Spec, t = 0): FsNode {
  if (spec.k) {
    const children: Record<string, FsNode> = {};
    for (const [n, c] of Object.entries(spec.k)) children[n] = build(c, t);
    return { type: "dir", mode: spec.m, uid: spec.u ?? 0, gid: spec.g ?? 0, mtime: t, children };
  }
  return { type: "file", mode: spec.m, uid: spec.u ?? 0, gid: spec.g ?? 0, mtime: t, content: spec.c ?? "" };
}

const dir = (k: Record<string, Spec> = {}, m = 0o755, u = 0, g = 0): Spec => ({ m, u, g, k });
const file = (c = "", m = 0o644, u = 0, g = 0): Spec => ({ m, u, g, c });

export type ShellOptions = {
  /** Who is logged in at the start. Default "student". */
  user?: string;
  /** Start directory. Default: that user's home. */
  cwd?: string;
  /** Commands run as root before the lab starts (their output is discarded). */
  setup?: string[];
  hostname?: string;
};

export function createShell(opts: ShellOptions = {}): ShellState {
  const usr = 1000;
  const bin: Record<string, Spec> = {};
  for (const b of BINARIES) bin[b] = file("\x7fELF executable", 0o755);
  bin.passwd = file("\x7fELF executable", 0o4755);
  bin.sudo = file("\x7fELF executable", 0o4755);
  bin.su = file("\x7fELF executable", 0o4755);
  bin.backup = file('#!/bin/bash\ntar -czf /tmp/home-backup.tar.gz "$HOME"\n', 0o755);

  const root = build(
    dir({
      bin: dir(),
      boot: dir({ "vmlinuz-6.8.0-49-generic": file("kernel image", 0o600), "initrd.img-6.8.0-49-generic": file("initial ramdisk", 0o600) }),
      dev: dir({ null: file("", 0o666), sda: file("", 0o660, 0, 6), tty: file("", 0o666) }),
      etc: dir({
        hostname: file("ubuntu-lab\n"),
        "os-release": file(OS_RELEASE),
        passwd: file(""),
        group: file(""),
        shadow: file("", 0o640, 0, 42),
        gshadow: file("", 0o640, 0, 42),
        hosts: file("127.0.0.1 localhost\n127.0.1.1 ubuntu-lab\n"),
        fstab: file("# <file system> <mount point> <type> <options> <dump> <pass>\nUUID=3f1c… / ext4 defaults 0 1\n/swap.img none swap sw 0 0\n"),
        sudoers: file("root ALL=(ALL:ALL) ALL\n%sudo ALL=(ALL:ALL) ALL\n", 0o440),
        "login.defs": file("UID_MIN 1000\nUID_MAX 60000\nUMASK 022\nUSERGROUPS_ENAB yes\n"),
        skel: dir({ ".bashrc": file("# ~/.bashrc\nalias ll='ls -alF'\n"), ".profile": file("# ~/.profile\n") }),
        ssh: dir({ sshd_config: file("Port 22\nPermitRootLogin prohibit-password\nPasswordAuthentication yes\n") }),
      }),
      home: dir({
        student: dir(
          {
            ".bashrc": file("# ~/.bashrc\nalias ll='ls -alF'\n", 0o644, usr, usr),
            ".profile": file("# ~/.profile\n", 0o644, usr, usr),
            Documents: dir({ "notes.txt": file("Ubuntu is a Linux-based operating system.\nThe kernel manages hardware resources.\nThe shell interprets commands.\n", 0o664, usr, usr) }, 0o755, usr, usr),
            Downloads: dir({}, 0o755, usr, usr),
            data: dir(
              {
                "students.csv": file(STUDENTS_CSV, 0o664, usr, usr),
                "fruits.txt": file(FRUITS, 0o664, usr, usr),
                "numbers.txt": file(NUMBERS, 0o664, usr, usr),
                "access.log": file(ACCESS_LOG, 0o664, usr, usr),
                "report1.txt": file("Week 1 report\n", 0o664, usr, usr),
                "report2.txt": file("Week 2 report\n", 0o664, usr, usr),
                "report10.txt": file("Week 10 report\n", 0o664, usr, usr),
                "notes.md": file("# Notes\n", 0o664, usr, usr),
                "chap01": file("Chapter 1\n", 0o664, usr, usr),
                "chap02": file("Chapter 2\n", 0o664, usr, usr),
                "chap04": file("Chapter 4\n", 0o664, usr, usr),
              },
              0o755,
              usr,
              usr
            ),
          },
          0o750,
          usr,
          usr
        ),
      }),
      media: dir(),
      mnt: dir(),
      opt: dir(),
      proc: dir({ version: file("Linux version 6.8.0-49-generic (buildd@lcy02) gcc 13.2.0\n", 0o444), cpuinfo: file("processor\t: 0\nmodel name\t: Virtual CPU\n", 0o444) }, 0o555),
      root: dir({ ".bashrc": file("# root's bashrc\n", 0o644), "secret.txt": file("root only\n", 0o600) }, 0o700),
      srv: dir(),
      sys: dir({}, 0o555),
      tmp: dir({}, 0o1777),
      usr: dir({ bin: dir(bin), lib: dir(), share: dir({ doc: dir() }), local: dir({ bin: dir() }) }),
      var: dir({
        log: dir(
          {
            syslog: file("Dec  8 09:00:01 ubuntu-lab systemd[1]: Started cron.service.\nDec  8 09:00:05 ubuntu-lab kernel: eth0: link up\n", 0o640, 104, 4),
            "auth.log": file("Dec  8 09:02:11 ubuntu-lab sudo: student : TTY=pts/0 ; PWD=/home/student ; USER=root ; COMMAND=/usr/bin/apt update\n", 0o640, 104, 4),
            "dpkg.log": file("2026-12-08 09:10:00 install tree:amd64 <none> 2.1.1-2\n", 0o644),
          },
          0o775,
          0,
          104
        ),
        cache: dir(),
        tmp: dir({}, 0o1777),
        www: dir({ html: dir({ "index.html": file("<h1>It works!</h1>\n") }) }),
      }),
    })
  );

  const users: User[] = [
    { name: "root", uid: 0, gid: 0, comment: "root", home: "/root", shell: "/bin/bash" },
    { name: "daemon", uid: 1, gid: 1, comment: "daemon", home: "/usr/sbin", shell: "/usr/sbin/nologin" },
    { name: "syslog", uid: 104, gid: 111, comment: "", home: "/nonexistent", shell: "/usr/sbin/nologin" },
    { name: "sshd", uid: 108, gid: 65534, comment: "", home: "/run/sshd", shell: "/usr/sbin/nologin" },
    { name: "student", uid: usr, gid: usr, comment: "Student User", home: "/home/student", shell: "/bin/bash" },
  ];
  const groups: Group[] = [
    { name: "root", gid: 0, members: [] },
    { name: "daemon", gid: 1, members: [] },
    { name: "adm", gid: 4, members: ["syslog", "student"] },
    { name: "disk", gid: 6, members: [] },
    { name: "cdrom", gid: 24, members: ["student"] },
    { name: "sudo", gid: 27, members: ["student"] },
    { name: "dip", gid: 30, members: ["student"] },
    { name: "shadow", gid: 42, members: [] },
    { name: "plugdev", gid: 46, members: ["student"] },
    { name: "users", gid: 100, members: ["student"] },
    { name: "syslog", gid: 111, members: [] },
    { name: "lpadmin", gid: 122, members: ["student"] },
    { name: "nogroup", gid: 65534, members: [] },
    { name: "student", gid: usr, members: [] },
  ];

  let s: ShellState = {
    root,
    users,
    groups,
    sessions: [],
    vars: {},
    umask: 0o022,
    clock: 0,
    lastStatus: 0,
    history: [],
    hostname: opts.hostname ?? "ubuntu-lab",
    procs: initialProcs(),
    nextPid: 1601,
    packages: [...PREINSTALLED],
  };
  syncAccountFiles(s);
  s.sessions.push({ user: "root", groups: [0], cwd: "/root", prevCwd: "/root" });
  for (const line of opts.setup ?? []) s = run(s, line).state;
  s.sessions = [];
  login(s, opts.user ?? "student", opts.cwd);
  s.history = [];
  s.lastStatus = 0;
  return s;
}

function login(s: ShellState, name: string, cwd?: string) {
  const u = userByName(s, name)!;
  const home = lookup(s, u.home) ? u.home : "/";
  s.sessions.push({ user: u.name, groups: dbGroups(s, u), cwd: cwd ?? home, prevCwd: cwd ?? home });
}

/* ------------------------------------------------------------------ */
/* Parsing                                                             */
/* ------------------------------------------------------------------ */

type Part = { text: string; q: "none" | "single" | "double" } | { subst: string; q: "none" | "double" };
type Word = Part[];
type Tok = { w: Word } | { op: string };

const OPS = ["&&", "||", "2>&1", "&>", "2>>", ">>", "2>", ">", "<", "|", ";"];

function tokenize(line: string): Tok[] | string {
  const toks: Tok[] = [];
  let i = 0;
  let cur: Word | null = null;
  const push = (p: Part) => {
    if (!cur) cur = [];
    cur.push(p);
  };
  const end = () => {
    if (cur) toks.push({ w: cur });
    cur = null;
  };
  const readSubst = (start: number): [string, number] | null => {
    // line[start] is '(' after '$'
    let depth = 0;
    for (let j = start; j < line.length; j++) {
      const c = line[j];
      if (c === "'") {
        const k = line.indexOf("'", j + 1);
        if (k < 0) return null;
        j = k;
      } else if (c === "(") depth++;
      else if (c === ")") {
        depth--;
        if (depth === 0) return [line.slice(start + 1, j), j + 1];
      }
    }
    return null;
  };
  while (i < line.length) {
    const c = line[i];
    if (c === " " || c === "\t") {
      end();
      i++;
      continue;
    }
    if (c === "#" && !cur) break;
    const op = OPS.find((o) => line.startsWith(o, i));
    if (op && !(op === "2>" || op === "2>>" || op === "2>&1") ? true : op && !cur) {
      if (op) {
        end();
        toks.push({ op });
        i += op.length;
        continue;
      }
    }
    if (c === "'") {
      const k = line.indexOf("'", i + 1);
      if (k < 0) return "unexpected EOF while looking for matching `''";
      push({ text: line.slice(i + 1, k), q: "single" });
      i = k + 1;
      continue;
    }
    if (c === '"') {
      i++;
      let buf = "";
      let closed = false;
      while (i < line.length) {
        const d = line[i];
        if (d === "\\" && i + 1 < line.length && '"\\$`'.includes(line[i + 1])) {
          buf += line[i + 1];
          i += 2;
        } else if (d === '"') {
          closed = true;
          i++;
          break;
        } else if (d === "$" && line[i + 1] === "(") {
          const r = readSubst(i + 1);
          if (!r) return "unexpected EOF while looking for matching `)'";
          if (buf) push({ text: buf, q: "double" });
          buf = "";
          push({ subst: r[0], q: "double" });
          i = r[1];
        } else {
          buf += d;
          i++;
        }
      }
      if (!closed) return 'unexpected EOF while looking for matching `"\'';
      push({ text: buf, q: "double" });
      continue;
    }
    if (c === "\\" && i + 1 < line.length) {
      push({ text: line[i + 1], q: "single" });
      i += 2;
      continue;
    }
    if (c === "$" && line[i + 1] === "(") {
      const r = readSubst(i + 1);
      if (!r) return "unexpected EOF while looking for matching `)'";
      push({ subst: r[0], q: "none" });
      i = r[1];
      continue;
    }
    if (c === "`") {
      const k = line.indexOf("`", i + 1);
      if (k < 0) return "unexpected EOF while looking for matching ``'";
      push({ subst: line.slice(i + 1, k), q: "none" });
      i = k + 1;
      continue;
    }
    // plain characters up to a space, quote or operator
    let j = i;
    while (j < line.length && !" \t'\"\\`".includes(line[j]) && !(line[j] === "$" && line[j + 1] === "(")) {
      if (["|", ";", "<", ">", "&"].includes(line[j])) break;
      j++;
    }
    if (j === i) {
      // a lone '&' (background) or similar
      if (line[i] === "&") {
        end();
        toks.push({ op: "&" });
        i++;
        continue;
      }
      push({ text: line[i], q: "none" });
      i++;
      continue;
    }
    // "2>" directly after a word boundary is an operator, handled above; inside a word it is text.
    push({ text: line.slice(i, j), q: "none" });
    i = j;
  }
  end();
  return toks;
}

/* ------------------------------------------------------------------ */
/* Expansion                                                           */
/* ------------------------------------------------------------------ */

function expandVars(ctx: Ctx, text: string): string {
  const s = ctx.state;
  return text.replace(/\$(\?|\$|\{[A-Za-z_][A-Za-z0-9_]*\}|[A-Za-z_][A-Za-z0-9_]*)/g, (_, name: string) => {
    if (name === "?") return String(s.lastStatus);
    if (name === "$") return String(SHELL_PID);
    const n = name.startsWith("{") ? name.slice(1, -1) : name;
    return getVar(s, n);
  });
}

function getVar(s: ShellState, n: string): string {
  const u = currentUser(s);
  const ses = session(s);
  const builtin: Record<string, string> = {
    HOME: u.home,
    USER: u.name,
    LOGNAME: u.name,
    PWD: ses.cwd,
    OLDPWD: ses.prevCwd,
    SHELL: u.shell,
    HOSTNAME: s.hostname,
    PATH: "/usr/local/bin:/usr/bin:/bin",
    UID: String(u.uid),
  };
  return s.vars[n] ?? builtin[n] ?? "";
}

function globToRegex(pat: string): RegExp {
  let re = "";
  for (let i = 0; i < pat.length; i++) {
    const c = pat[i];
    if (c === "*") re += "[^/]*";
    else if (c === "?") re += "[^/]";
    else if (c === "[") {
      const k = pat.indexOf("]", i + 1);
      if (k < 0) re += "\\[";
      else {
        let cls = pat.slice(i + 1, k);
        if (cls.startsWith("!")) cls = "^" + cls.slice(1);
        re += "[" + cls.replace(/\\/g, "\\\\") + "]";
        i = k;
      }
    } else re += c.replace(/[.+^${}()|\\]/g, "\\$&");
  }
  return new RegExp("^" + re + "$");
}

const hasGlob = (t: string) => /[*?[]/.test(t);

function glob(ctx: Ctx, pattern: string): string[] {
  const abs = pattern.startsWith("/");
  const comps = pattern.split("/").filter((p, i) => p !== "" || i === 0);
  let found: string[] = [abs ? "" : "."];
  for (const comp of comps.slice(abs ? 1 : 0)) {
    const next: string[] = [];
    for (const base of found) {
      const r = resolve(ctx, base === "" ? "/" : base);
      if (!r.node || r.node.type !== "dir") continue;
      if (!hasGlob(comp)) {
        if (comp === "." || comp === ".." || r.node.children![comp]) next.push(base === "." ? comp : `${base}/${comp}`);
        continue;
      }
      if (!can(ctx.state, r.node, R, ctx.asRoot)) continue;
      const re = globToRegex(comp);
      for (const name of Object.keys(r.node.children!).sort()) {
        if (name.startsWith(".") && !comp.startsWith(".")) continue;
        if (re.test(name)) next.push(base === "." ? name : `${base}/${name}`);
      }
    }
    found = next;
  }
  return found.sort();
}

/** Bash brace expansion on unquoted text: a{b,c}d → abd acd; x{1..3} → x1 x2 x3. */
export function braceExpand(text: string): string[] {
  let depth = 0;
  let open = -1;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "{") {
      if (depth === 0) open = i;
      depth++;
    } else if (c === "}" && depth > 0) {
      depth--;
      if (depth === 0) {
        const pre = text.slice(0, open);
        const body = text.slice(open + 1, i);
        const post = text.slice(i + 1);
        let items: string[] | null = null;
        const range = /^(-?\d+|[a-zA-Z])\.\.(-?\d+|[a-zA-Z])$/.exec(body);
        if (range) {
          const num = /\d/.test(range[1]) && /\d/.test(range[2]);
          const a = num ? Number(range[1]) : range[1].charCodeAt(0);
          const b = num ? Number(range[2]) : range[2].charCodeAt(0);
          if (num || (isNaN(Number(range[1])) && isNaN(Number(range[2])))) {
            items = [];
            const step = a <= b ? 1 : -1;
            for (let v = a; step > 0 ? v <= b : v >= b; v += step) items.push(num ? String(v) : String.fromCharCode(v));
          }
        } else {
          // split on top-level commas
          const parts: string[] = [];
          let d = 0;
          let last = 0;
          for (let k = 0; k < body.length; k++) {
            if (body[k] === "{") d++;
            else if (body[k] === "}") d--;
            else if (body[k] === "," && d === 0) {
              parts.push(body.slice(last, k));
              last = k + 1;
            }
          }
          parts.push(body.slice(last));
          if (parts.length > 1) items = parts;
        }
        if (!items) {
          // not a brace expression: keep it literally and look further on
          return braceExpand(post).map((r) => text.slice(0, i + 1) + r);
        }
        const tails = braceExpand(post);
        const out: string[] = [];
        for (const it of items) for (const e of braceExpand(pre + it)) for (const t of tails) out.push(e + t);
        return out;
      }
    }
  }
  return [text];
}

function expandWord(ctx: Ctx, w: Word): string[] {
  if (w.length === 1 && !("subst" in w[0]) && w[0].q === "none" && /\{.*\}/.test(w[0].text)) {
    const words = braceExpand(w[0].text);
    if (words.length > 1 || words[0] !== w[0].text) {
      const p = w[0];
      return words.flatMap((t) => expandWordParts(ctx, [{ ...p, text: t }]));
    }
  }
  return expandWordParts(ctx, w);
}

function expandWordParts(ctx: Ctx, w: Word): string[] {
  // Builds one or more fields from a word's parts.
  let fields: string[] = [""];
  let globbable = false;
  let quotedAny = false;
  w.forEach((p, idx) => {
    if ("subst" in p) {
      const r = runLine(ctx, p.subst, true);
      const text = r.out.replace(/\n+$/, "");
      if (p.q === "double") fields[fields.length - 1] += text;
      else {
        const pieces = text.split(/\s+/).filter(Boolean);
        if (pieces.length) {
          fields[fields.length - 1] += pieces[0];
          for (const x of pieces.slice(1)) fields.push(x);
        }
      }
      return;
    }
    if (p.q === "single") {
      quotedAny = true;
      fields[fields.length - 1] += p.text;
      return;
    }
    if (p.q === "double") {
      quotedAny = true;
      fields[fields.length - 1] += expandVars(ctx, p.text);
      return;
    }
    let t = p.text;
    if (idx === 0 && (t === "~" || t.startsWith("~/"))) t = currentUser(ctx.state).home + t.slice(1);
    else if (idx === 0 && /^~[a-z_][a-z0-9_-]*(\/|$)/.test(t)) {
      const name = t.slice(1).split("/")[0];
      const u = userByName(ctx.state, name);
      if (u) t = u.home + t.slice(1 + name.length);
    }
    if (hasGlob(t)) globbable = true;
    if (t.includes("$")) {
      const ex = expandVars(ctx, t);
      const pieces = ex.split(/\s+/);
      fields[fields.length - 1] += pieces[0];
      for (const x of pieces.slice(1)) fields.push(x);
    } else fields[fields.length - 1] += t;
  });
  if (globbable && fields.length === 1) {
    const matches = glob(ctx, fields[0]);
    if (matches.length) return matches;
  }
  if (!quotedAny) fields = fields.filter((f) => f !== "");
  return fields;
}

/* ------------------------------------------------------------------ */
/* Running a command line                                              */
/* ------------------------------------------------------------------ */

type Redir = { op: string; target: Word };
type Simple = { words: Word[]; redirs: Redir[] };
type Pipeline = { cmds: Simple[]; next?: "&&" | "||" | ";"; bg?: boolean };

function parse(toks: Tok[]): Pipeline[] | string {
  const lines: Pipeline[] = [];
  let pipe: Pipeline = { cmds: [] };
  let cmd: Simple = { words: [], redirs: [] };
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if ("w" in t) {
      cmd.words.push(t.w);
      continue;
    }
    if (t.op === "|" || t.op === "&&" || t.op === "||" || t.op === ";" || t.op === "&") {
      if (!cmd.words.length) return `syntax error near unexpected token \`${t.op}'`;
      pipe.cmds.push(cmd);
      cmd = { words: [], redirs: [] };
      if (t.op !== "|") {
        pipe.next = t.op === "&" ? ";" : (t.op as Pipeline["next"]);
        if (t.op === "&") pipe.bg = true;
        lines.push(pipe);
        pipe = { cmds: [] };
      }
      continue;
    }
    if (t.op === "2>&1") {
      cmd.redirs.push({ op: "2>&1", target: [] });
      continue;
    }
    const target = toks[i + 1];
    if (!target || !("w" in target)) return "syntax error near unexpected token `newline'";
    cmd.redirs.push({ op: t.op, target: target.w });
    i++;
  }
  if (cmd.words.length) pipe.cmds.push(cmd);
  else if (pipe.cmds.length) return "syntax error: unexpected end of file";
  if (pipe.cmds.length) lines.push(pipe);
  return lines;
}

const READS_STDIN = new Set(["cat", "sort", "uniq", "grep", "wc", "head", "tail", "tr", "cut"]);

/** Does this line need keyboard input (e.g. `cat > notes.txt`)? */
function wantsKeyboard(toks: Tok[]): boolean {
  const words = toks.filter((t): t is { w: Word } => "w" in t);
  if (toks.some((t) => "op" in t && ["|", "<", "&&", "||", ";"].includes(t.op))) return false;
  const first = words[0]?.w;
  if (!first || first.length !== 1 || !("text" in first[0])) return false;
  const name = first[0].text;
  if (!READS_STDIN.has(name)) return false;
  // operands: words that are not options and not redirection targets
  const ops = toks;
  let operands = 0;
  for (let i = 1; i < ops.length; i++) {
    const t = ops[i];
    if ("op" in t) {
      i++;
      continue;
    }
    const txt = t.w.map((p) => ("text" in p ? p.text : "")).join("");
    if (txt.startsWith("-")) continue;
    operands++;
  }
  if (name === "grep") return operands <= 1;
  return operands === 0;
}

export function run(state: ShellState, line: string, opts: { stdin?: string } = {}): RunResult {
  const s = clone(state);
  let trimmed = line.trim();
  if (!trimmed) return { state: s, lines: [] };
  // History expansion: !! is the previous command (bash prints the expanded line).
  let echoed: OutLine | null = null;
  if (trimmed.includes("!!") && opts.stdin === undefined) {
    const prev = s.history[s.history.length - 1];
    if (!prev) return { state: s, lines: [[{ t: "bash: !!: event not found", c: "err" }]] };
    trimmed = trimmed.replace(/!!/g, prev);
    echoed = [{ t: trimmed }];
    s.events = [...(s.events ?? []), "bang"];
  }
  s.history.push(trimmed);
  const toks = tokenize(trimmed);
  if (typeof toks === "string") {
    s.lastStatus = 2;
    return { state: s, lines: [[{ t: `bash: ${toks}`, c: "err" }]] };
  }
  if (opts.stdin === undefined && wantsKeyboard(toks)) {
    s.history.pop();
    return { state, lines: [], needsInput: true };
  }
  if (/^clear\s*$/.test(trimmed)) return { state: s, lines: [], clear: true };
  const ctx: Ctx = { state: s, stdin: opts.stdin ?? null };
  const before = s.fg;
  const r = runLine(ctx, trimmed, false, echoed ? undefined : toks);
  const lines: OutLine[] = [];
  if (echoed) lines.push(echoed);
  if (r.rich) lines.push(...r.rich);
  const res: RunResult = { state: ctx.state, lines };
  if (ctx.state.editRequest) {
    res.edit = ctx.state.editRequest;
    delete ctx.state.editRequest;
  }
  const fg = ctx.state.fg;
  if (fg && fg !== before) {
    const p = ctx.state.procs.find((x) => x.pid === fg)!;
    const m = /sleep\s+(\d+(?:\.\d+)?)([smhd]?)/.exec(p.cmd);
    const secs = m ? Number(m[1]) * ({ s: 1, m: 60, h: 3600, d: 86400 } as Record<string, number>)[m[2] || "s"] : 0;
    res.foreground = { pid: fg, cmd: p.line ?? p.cmd, seconds: secs };
  }
  return res;
}

/** Ctrl+C (INT) or Ctrl+Z (TSTP) for the job holding the terminal, or DONE when it finishes by itself. */
export function signalForeground(state: ShellState, sig: "INT" | "TSTP" | "DONE"): RunResult {
  const s = clone(state);
  const lines = foregroundSignal(s, sig).map((t): OutLine => [{ t }]);
  return { state: s, lines };
}

/** nano's Write Out: saves `content` to `path` with the editing user's permissions. */
export function saveFile(state: ShellState, path: string, content: string, asRoot: boolean): { state: ShellState; error: string | null } {
  const s = clone(state);
  const e = writeFile({ state: s, stdin: null, asRoot }, path, content, false);
  if (e) return { state, error: e };
  s.events = [...(s.events ?? []), `save:${path}`];
  return { state: s, error: null };
}

/** Runs a full command line. When `capture` is true (for $(...)), stdout is returned instead of printed. */
function runLine(ctx: Ctx, line: string, capture: boolean, pre?: Tok[]): CmdResult & { rich?: OutLine[] } {
  const toks = pre ?? tokenize(line);
  if (typeof toks === "string") return { out: "", err: `bash: ${toks}`, code: 2, rich: [[{ t: `bash: ${toks}`, c: "err" }]] };
  const parsed = parse(toks);
  if (typeof parsed === "string") {
    ctx.state.lastStatus = 2;
    return { out: "", err: `bash: ${parsed}`, code: 2, rich: [[{ t: `bash: ${parsed}`, c: "err" }]] };
  }
  const rich: OutLine[] = [];
  let out = "";
  let status = 0;
  let skip = false;
  let prevNext: Pipeline["next"] = undefined;
  for (const p of parsed) {
    if (prevNext === "&&" && status !== 0) skip = true;
    else if (prevNext === "||" && status === 0) skip = true;
    else skip = false;
    prevNext = p.next;
    if (skip) continue;
    const first = p.cmds[0]?.words[0]?.map((x) => ("text" in x ? x.text : "")).join("") ?? "";
    const generic = !!p.bg && !["sleep", "nice", "sudo"].includes(first);
    let jobNo = 0;
    if (generic) {
      const used = new Set(ctx.state.procs.filter((x) => x.job !== undefined).map((x) => x.job));
      jobNo = 1;
      while (used.has(jobNo)) jobNo++;
      rich.push([{ t: `[${jobNo}] ${ctx.state.nextPid++}` }]);
    }
    ctx.bg = !!p.bg && !generic;
    const r = runPipeline(ctx, p, capture);
    ctx.bg = false;
    if (generic) {
      const text = p.cmds.map((c) => c.words.map((w) => w.map((x) => ("text" in x ? x.text : `$(${x.subst})`)).join("")).join(" ")).join(" | ");
      r.rich = [...(r.rich ?? []), [{ t: `[${jobNo}]+  ${(r.code === 0 ? "Done" : `Exit ${r.code}`).padEnd(22)}  ${text}` }]];
    }
    status = r.code;
    ctx.state.lastStatus = status;
    out += r.out;
    if (r.rich) rich.push(...r.rich);
    if (ctx.state.sessions.length === 0) break;
  }
  return { out, err: "", code: status, rich };
}

function textLines(text: string, c?: Seg["c"]): OutLine[] {
  if (!text) return [];
  const t = text.endsWith("\n") ? text.slice(0, -1) : text;
  return t.split("\n").map((l) => [{ t: l, c }]);
}

function runPipeline(ctx: Ctx, p: Pipeline, capture: boolean): CmdResult & { rich?: OutLine[] } {
  let input: string | null = ctx.stdin;
  const rich: OutLine[] = [];
  let last: CmdResult = ok();
  p.cmds.forEach((cmd, idx) => {
    const isLast = idx === p.cmds.length - 1;
    const argv = cmd.words.flatMap((w) => expandWord(ctx, w));
    // redirections
    let outFile: { path: string; append: boolean } | null = null;
    let errFile: { path: string; append: boolean } | null = null;
    let errToOut = false;
    let stdin = idx === 0 ? input : input;
    for (const r of cmd.redirs) {
      if (r.op === "2>&1") {
        errToOut = true;
        continue;
      }
      const target = expandWord(ctx, r.target)[0] ?? "";
      if (r.op === ">" || r.op === ">>") outFile = { path: target, append: r.op === ">>" };
      else if (r.op === "2>" || r.op === "2>>") errFile = { path: target, append: r.op === "2>>" };
      else if (r.op === "&>") {
        outFile = { path: target, append: false };
        errToOut = true;
      } else if (r.op === "<") {
        const rr = resolve(ctx, target);
        if (!rr.node) {
          last = fail(`bash: ${target}: ${ERR_TEXT[rr.error ?? "ENOENT"]}`);
          rich.push([{ t: last.err, c: "err" }]);
          return;
        }
        if (!can(ctx.state, rr.node, R, ctx.asRoot)) {
          last = fail(`bash: ${target}: Permission denied`);
          rich.push([{ t: last.err, c: "err" }]);
          return;
        }
        stdin = rr.node.content ?? "";
      }
    }
    // Truncate the output file before the command runs, as the shell does.
    if (outFile && !outFile.append) {
      const e = writeFile(ctx, outFile.path, "", false);
      if (e) {
        last = fail(`bash: ${e}`);
        rich.push([{ t: last.err, c: "err" }]);
        input = "";
        return;
      }
    }
    const res = argv.length ? exec(ctx, argv, stdin, isLast && !outFile && !capture) : ok();
    let stdout = res.out;
    let stderr = res.err;
    if (errToOut && stderr) {
      stdout += stderr.endsWith("\n") ? stderr : stderr + "\n";
      stderr = "";
    }
    if (outFile) {
      const e = writeFile(ctx, outFile.path, stdout, true);
      if (e) stderr += (stderr ? "\n" : "") + `bash: ${e}`;
      stdout = "";
    }
    if (errFile && stderr) {
      writeFile(ctx, errFile.path, stderr.endsWith("\n") ? stderr : stderr + "\n", errFile.append);
      stderr = "";
    }
    if (stderr) rich.push(...textLines(stderr, "err"));
    if (isLast) {
      if (!capture && !outFile) {
        if (res.rich && !errToOut) rich.push(...res.rich);
        else rich.push(...textLines(stdout));
      }
      last = { ...res, out: capture ? stdout : "" };
    }
    input = stdout;
  });
  return { ...last, rich };
}

/* ------------------------------------------------------------------ */
/* Commands                                                            */
/* ------------------------------------------------------------------ */

type Flags = { flags: Set<string>; args: string[]; values: Record<string, string> };

/** Splits "-la" into l and a; options listed in `withValue` take the next argument. */
function flags(argv: string[], withValue: string[] = []): Flags {
  const f = new Set<string>();
  const values: Record<string, string> = {};
  const args: string[] = [];
  let only = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (only || a === "-" || !a.startsWith("-") || /^-\d+$/.test(a) === false && a.length === 1) {
      args.push(a);
      continue;
    }
    if (a === "--") {
      only = true;
      continue;
    }
    if (a.startsWith("--")) {
      f.add(a);
      continue;
    }
    if (/^-\d+$/.test(a)) {
      values.n = a.slice(1);
      continue;
    }
    const letters = a.slice(1);
    for (let k = 0; k < letters.length; k++) {
      const L = letters[k];
      if (withValue.includes(L)) {
        const rest = letters.slice(k + 1);
        values[L] = rest || argv[++i] || "";
        break;
      }
      f.add(L);
    }
  }
  return { flags: f, args, values };
}

function readFile(ctx: Ctx, cmd: string, path: string): { text?: string; err?: string } {
  const r = resolve(ctx, path);
  if (!r.node) return { err: `${cmd}: ${path}: ${ERR_TEXT[r.error ?? "ENOENT"]}` };
  if (r.node.type === "dir") return { err: `${cmd}: ${path}: Is a directory` };
  if (!can(ctx.state, r.node, R, ctx.asRoot)) return { err: `${cmd}: ${path}: Permission denied` };
  return { text: r.node.content ?? "" };
}

/** Text from files, or stdin when there are none. */
function gather(ctx: Ctx, cmd: string, files: string[], stdin: string | null): { text: string; err: string; code: number } {
  if (!files.length) return { text: stdin ?? "", err: "", code: 0 };
  let text = "";
  const errs: string[] = [];
  for (const f of files) {
    const r = readFile(ctx, cmd, f);
    if (r.err) errs.push(r.err);
    else text += r.text;
  }
  return { text, err: errs.join("\n"), code: errs.length ? 1 : 0 };
}

const toLines = (text: string) => (text === "" ? [] : (text.endsWith("\n") ? text.slice(0, -1) : text).split("\n"));
const fromLines = (lines: string[]) => (lines.length ? lines.join("\n") + "\n" : "");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function stamp(mtime: number): string {
  const d = new Date(Date.UTC(2026, 11, 8, 9, 0) + mtime * 60_000);
  return `${MONTHS[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, " ")} ${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

function size(node: FsNode) {
  return node.type === "dir" ? 4096 : new TextEncoder().encode(node.content ?? "").length;
}
function human(n: number) {
  if (n < 1024) return String(n);
  const k = n / 1024;
  return (k < 10 ? k.toFixed(1) : String(Math.round(k))) + "K";
}

function colour(node: FsNode): Seg["c"] {
  if (node.type === "dir") return node.mode & S_ISVTX && node.mode & 0o002 ? "sticky" : "dir";
  if (node.mode & S_ISUID) return "suid";
  if (node.mode & 0o111) return "exe";
  return undefined;
}

const LS_LONG: Record<string, string> = { "--all": "-a", "--almost-all": "-A", "--human-readable": "-h", "--directory": "-d", "--reverse": "-r" };

function cmdLs(ctx: Ctx, argv: string[], tty: boolean): CmdResult {
  const { flags: f, args } = flags(argv.map((a) => LS_LONG[a] ?? a));
  const long = f.has("l");
  const all = f.has("a") || f.has("A");
  const dirOnly = f.has("d");
  const targets = args.length ? args : ["."];
  const errs: string[] = [];
  const blocks: { title?: string; rows: { name: string; node: FsNode }[]; total: boolean }[] = [];
  const singles: { name: string; node: FsNode }[] = [];
  for (const t of targets) {
    const r = resolve(ctx, t);
    if (!r.node) {
      errs.push(`ls: cannot access '${t}': ${ERR_TEXT[r.error ?? "ENOENT"]}`);
      continue;
    }
    if (r.node.type === "file" || dirOnly) {
      singles.push({ name: t, node: r.node });
      continue;
    }
    if (!can(ctx.state, r.node, R, ctx.asRoot)) {
      errs.push(`ls: cannot open directory '${t}': Permission denied`);
      continue;
    }
    let rows = Object.entries(r.node.children!).map(([name, node]) => ({ name, node }));
    if (!all) rows = rows.filter((x) => !x.name.startsWith("."));
    else if (f.has("a")) rows = [{ name: ".", node: r.node }, { name: "..", node: r.parent ?? r.node }, ...rows];
    blocks.push({ title: targets.length > 1 ? t : undefined, rows, total: true });
  }
  const sortRows = (rows: { name: string; node: FsNode }[]) => {
    rows.sort((a, b) => (f.has("t") ? b.node.mtime - a.node.mtime || a.name.localeCompare(b.name) : a.name.replace(/^\./, "").localeCompare(b.name.replace(/^\./, ""))));
    if (f.has("r")) rows.reverse();
    return rows;
  };
  const rich: OutLine[] = [];
  let out = "";
  const fmt = (rows: { name: string; node: FsNode }[]) => {
    if (long) {
      for (const { name, node } of rows) {
        const links = node.type === "dir" ? 2 + Object.values(node.children!).filter((c) => c.type === "dir").length : 1;
        const sz = f.has("h") ? human(size(node)) : String(size(node));
        const head = `${modeString(node)} ${String(links).padStart(2)} ${uname(ctx.state, node.uid).padEnd(8)} ${gname(ctx.state, node.gid).padEnd(8)} ${sz.padStart(5)} ${stamp(node.mtime)} `;
        out += head + name + "\n";
        rich.push([{ t: head }, { t: name, c: colour(node) }]);
      }
    } else if (rows.length) {
      const line: Seg[] = [];
      rows.forEach(({ name, node }, i) => {
        if (i) line.push({ t: "  " });
        line.push({ t: name, c: colour(node) });
      });
      out += rows.map((r) => r.name).join("\n") + "\n";
      rich.push(line);
    }
  };
  if (singles.length) fmt(sortRows(singles));
  blocks.forEach((b, i) => {
    if (singles.length || i > 0) {
      out += "\n";
      rich.push([{ t: "" }]);
    }
    if (b.title) {
      out += `${b.title}:\n`;
      rich.push([{ t: `${b.title}:` }]);
    }
    if (long) {
      const total = b.rows.reduce((acc, r) => acc + Math.ceil(size(r.node) / 4096) * 4, 0);
      out += `total ${total}\n`;
      rich.push([{ t: `total ${total}` }]);
    }
    fmt(sortRows(b.rows));
  });
  return { out, err: errs.join("\n"), code: errs.length ? 2 : 0, rich: tty ? rich : undefined };
}

function cmdCd(ctx: Ctx, argv: string[]): CmdResult {
  const s = ctx.state;
  const ses = session(s);
  let target = argv[0] ?? currentUser(s).home;
  let print = false;
  if (target === "-") {
    target = ses.prevCwd;
    print = true;
  }
  const r = resolve(ctx, target);
  if (!r.node) return fail(`bash: cd: ${target}: ${ERR_TEXT[r.error ?? "ENOENT"]}`);
  if (r.node.type !== "dir") return fail(`bash: cd: ${target}: Not a directory`);
  if (!can(s, r.node, X, ctx.asRoot)) return fail(`bash: cd: ${target}: Permission denied`);
  ses.prevCwd = ses.cwd;
  ses.cwd = joinPath(r.parts);
  return ok(print ? ses.cwd + "\n" : "");
}

function cmdMkdir(ctx: Ctx, argv: string[]): CmdResult {
  const { flags: f, args, values } = flags(argv, ["m"]);
  if (!args.length) return fail("mkdir: missing operand");
  const errs: string[] = [];
  for (const a of args) {
    const parts = splitPath(session(ctx.state).cwd, a);
    let node = ctx.state.root;
    for (let i = 0; i < parts.length; i++) {
      const last = i === parts.length - 1;
      if (!can(ctx.state, node, X, ctx.asRoot)) {
        errs.push(`mkdir: cannot create directory ‘${a}’: Permission denied`);
        break;
      }
      const child = node.children![parts[i]];
      if (child) {
        if (last && !f.has("p")) errs.push(`mkdir: cannot create directory ‘${a}’: File exists`);
        if (child.type !== "dir") {
          if (!last) errs.push(`mkdir: cannot create directory ‘${a}’: Not a directory`);
          break;
        }
        node = child;
        continue;
      }
      if (!last && !f.has("p")) {
        errs.push(`mkdir: cannot create directory ‘${a}’: No such file or directory`);
        break;
      }
      if (!can(ctx.state, node, W, ctx.asRoot)) {
        errs.push(`mkdir: cannot create directory ‘${a}’: Permission denied`);
        break;
      }
      const d = newNode(ctx, node, "dir");
      if (last && values.m) d.mode = (d.mode & S_ISGID) | parseInt(values.m, 8);
      node.children![parts[i]] = d;
      node = d;
    }
  }
  return { out: "", err: errs.join("\n"), code: errs.length ? 1 : 0 };
}

function cmdTouch(ctx: Ctx, argv: string[]): CmdResult {
  const { args } = flags(argv);
  if (!args.length) return fail("touch: missing file operand");
  const errs: string[] = [];
  for (const a of args) {
    const r = resolve(ctx, a);
    if (r.node) {
      if (r.node.uid !== effUid(ctx) && !can(ctx.state, r.node, W, ctx.asRoot)) errs.push(`touch: cannot touch '${a}': Permission denied`);
      else r.node.mtime = ++ctx.state.clock;
      continue;
    }
    if (!r.parent) {
      errs.push(`touch: cannot touch '${a}': ${ERR_TEXT[r.error === "EACCES" ? "EACCES" : "ENOENT"]}`);
      continue;
    }
    if (!can(ctx.state, r.parent, W, ctx.asRoot)) {
      errs.push(`touch: cannot touch '${a}': Permission denied`);
      continue;
    }
    r.parent.children![r.name] = newNode(ctx, r.parent, "file");
  }
  return { out: "", err: errs.join("\n"), code: errs.length ? 1 : 0 };
}

function cmdRm(ctx: Ctx, argv: string[], rmdir = false): CmdResult {
  const { flags: f, args } = flags(argv);
  const name = rmdir ? "rmdir" : "rm";
  if (!args.length) return fail(`${name}: missing operand`);
  const recursive = f.has("r") || f.has("R");
  const errs: string[] = [];
  const asked: string[] = [];
  for (const a of args) {
    const r = resolve(ctx, a);
    if (!r.node) {
      if (!f.has("f")) errs.push(rmdir ? `rmdir: failed to remove '${a}': ${ERR_TEXT[r.error ?? "ENOENT"]}` : `rm: cannot remove '${a}': ${ERR_TEXT[r.error ?? "ENOENT"]}`);
      continue;
    }
    if (!r.parent) {
      errs.push(`${name}: it is dangerous to operate recursively on '/'`);
      continue;
    }
    if (rmdir) {
      if (r.node.type !== "dir") errs.push(`rmdir: failed to remove '${a}': Not a directory`);
      else if (Object.keys(r.node.children!).length) errs.push(`rmdir: failed to remove '${a}': Directory not empty`);
      else if (!mayUnlink(ctx, r.parent, r.node)) errs.push(`rmdir: failed to remove '${a}': Permission denied`);
      else delete r.parent.children![r.name];
      continue;
    }
    if (r.node.type === "dir" && !recursive) {
      errs.push(`rm: cannot remove '${a}': Is a directory`);
      continue;
    }
    if (!mayUnlink(ctx, r.parent, r.node)) {
      errs.push(`rm: cannot remove '${a}': ${r.parent.mode & S_ISVTX ? "Operation not permitted" : "Permission denied"}`);
      continue;
    }
    if (f.has("i") && !f.has("f")) {
      const kind = r.node.type === "dir" ? "directory" : r.node.content ? "regular file" : "regular empty file";
      asked.push(`rm: remove ${kind} '${a}'? y   (the practice shell answers y for you)`);
    }
    if (r.node.type === "dir") {
      // Contents must be removable too.
      const blocked = (d: FsNode): boolean =>
        (Object.keys(d.children!).length > 0 && (!can(ctx.state, d, W, ctx.asRoot) || !can(ctx.state, d, X, ctx.asRoot))) ||
        Object.values(d.children!).some((c) => c.type === "dir" && blocked(c));
      if (blocked(r.node)) {
        errs.push(`rm: cannot remove '${a}': Permission denied`);
        continue;
      }
    }
    delete r.parent.children![r.name];
  }
  return { out: fromLines(asked), err: errs.join("\n"), code: errs.length ? 1 : 0 };
}

function copyTree(ctx: Ctx, node: FsNode, parent: FsNode): FsNode {
  const n = newNode(ctx, parent, node.type, node.content);
  // cp without -p: the copy gets the source's permission bits minus the umask (and SGID inheritance for directories).
  n.mode = (node.mode & 0o777 & ~ctx.state.umask) | (n.mode & S_ISGID);
  if (node.children) for (const [k, c] of Object.entries(node.children)) n.children![k] = copyTree(ctx, c, n);
  return n;
}

function cmdCpMv(ctx: Ctx, argv: string[], move: boolean): CmdResult {
  const { flags: f, args } = flags(argv);
  const name = move ? "mv" : "cp";
  if (args.length < 2) return fail(args.length ? `${name}: missing destination file operand after '${args[0]}'` : `${name}: missing file operand`);
  const dest = args[args.length - 1];
  const sources = args.slice(0, -1);
  const d = resolve(ctx, dest);
  const destIsDir = d.node?.type === "dir";
  if (sources.length > 1 && !destIsDir) return fail(`${name}: target '${dest}' is not a directory`);
  const errs: string[] = [];
  const asked: string[] = [];
  for (const src of sources) {
    const r = resolve(ctx, src);
    if (!r.node) {
      errs.push(`${name}: cannot stat '${src}': ${ERR_TEXT[r.error ?? "ENOENT"]}`);
      continue;
    }
    if (!move && r.node.type === "dir" && !f.has("r") && !f.has("R") && !f.has("a")) {
      errs.push(`cp: -r not specified; omitting directory '${src}'`);
      continue;
    }
    if (!move && !can(ctx.state, r.node, R, ctx.asRoot)) {
      errs.push(`cp: cannot open '${src}' for reading: Permission denied`);
      continue;
    }
    let parent: FsNode | undefined;
    let base: string;
    if (destIsDir) {
      parent = d.node!;
      base = r.name;
    } else {
      parent = d.parent;
      base = d.name;
    }
    if (!parent) {
      errs.push(`${name}: cannot create regular file '${dest}': No such file or directory`);
      continue;
    }
    if (!can(ctx.state, parent, W, ctx.asRoot) || !can(ctx.state, parent, X, ctx.asRoot)) {
      errs.push(move ? `mv: cannot move '${src}' to '${dest}': Permission denied` : `cp: cannot create regular file '${dest}': Permission denied`);
      continue;
    }
    if (move) {
      if (!mayUnlink(ctx, r.parent!, r.node)) {
        errs.push(`mv: cannot move '${src}' to '${dest}': Permission denied`);
        continue;
      }
      delete r.parent!.children![r.name];
      parent.children![base] = r.node;
      r.node.mtime = ++ctx.state.clock;
    } else {
      const existing = parent.children![base];
      if (existing && existing.type === "file" && r.node.type === "file") {
        if (!can(ctx.state, existing, W, ctx.asRoot)) {
          errs.push(`cp: cannot create regular file '${dest}': Permission denied`);
          continue;
        }
        if (f.has("i")) asked.push(`cp: overwrite '${dest}'? y   (the practice shell answers y for you)`);
        existing.content = r.node.content;
        existing.mtime = ++ctx.state.clock;
      } else parent.children![base] = copyTree(ctx, r.node, parent);
    }
  }
  return { out: fromLines(asked), err: errs.join("\n"), code: errs.length ? 1 : 0 };
}

function cmdCat(ctx: Ctx, argv: string[], stdin: string | null, name = "cat"): CmdResult {
  const { flags: f, args } = flags(argv);
  const g = gather(ctx, name, args, stdin);
  let text = g.text;
  if (f.has("n")) text = fromLines(toLines(text).map((l, i) => `${String(i + 1).padStart(6)}\t${l}`));
  return { out: text, err: g.err, code: g.code };
}

function cmdEcho(argv: string[]): CmdResult {
  let newline = true;
  let interpret = false;
  const words = [...argv];
  while (words[0] && /^-[neE]+$/.test(words[0])) {
    const w = words.shift()!;
    if (w.includes("n")) newline = false;
    if (w.includes("e")) interpret = true;
  }
  let text = words.join(" ");
  if (interpret) text = text.replace(/\\n/g, "\n").replace(/\\t/g, "\t");
  return ok(text + (newline ? "\n" : ""));
}

function cmdHeadTail(ctx: Ctx, argv: string[], stdin: string | null, tail: boolean): CmdResult {
  const { args, values } = flags(argv, ["n"]);
  const name = tail ? "tail" : "head";
  let n = 10;
  let fromStart = false;
  if (values.n !== undefined) {
    if (tail && values.n.startsWith("+")) {
      fromStart = true;
      n = parseInt(values.n.slice(1), 10);
    } else n = parseInt(values.n, 10);
    if (Number.isNaN(n)) return fail(`${name}: invalid number of lines: ‘${values.n}’`);
  }
  const g = gather(ctx, name, args, stdin);
  const lines = toLines(g.text);
  const picked = tail ? (fromStart ? lines.slice(Math.max(0, n - 1)) : n === 0 ? [] : lines.slice(-n)) : lines.slice(0, n);
  return { out: fromLines(picked), err: g.err, code: g.code };
}

function cmdSort(ctx: Ctx, argv: string[], stdin: string | null): CmdResult {
  const { flags: f, args, values } = flags(argv, ["t", "k"]);
  const g = gather(ctx, "sort", args, stdin);
  let lines = toLines(g.text);
  const key = (l: string) => {
    if (!values.k) return l;
    const col = parseInt(values.k, 10) - 1;
    const parts = values.t ? l.split(values.t) : l.trim().split(/\s+/);
    return parts.slice(col).join(values.t ?? " ");
  };
  const num = (l: string) => parseFloat(key(l)) || 0;
  lines.sort((a, b) => (f.has("n") ? num(a) - num(b) || a.localeCompare(b) : key(a).localeCompare(key(b), "en", { sensitivity: "variant" })));
  if (f.has("r")) lines.reverse();
  if (f.has("u")) lines = lines.filter((l, i) => i === 0 || l !== lines[i - 1]);
  return { out: fromLines(lines), err: g.err, code: g.code };
}

function cmdUniq(ctx: Ctx, argv: string[], stdin: string | null): CmdResult {
  const { flags: f, args } = flags(argv);
  const g = gather(ctx, "uniq", args, stdin);
  const lines = toLines(g.text);
  const groups: { line: string; n: number }[] = [];
  for (const l of lines) {
    const last = groups[groups.length - 1];
    if (last && last.line === l) last.n++;
    else groups.push({ line: l, n: 1 });
  }
  let picked = groups;
  if (f.has("d")) picked = groups.filter((x) => x.n > 1);
  if (f.has("u")) picked = groups.filter((x) => x.n === 1);
  return { out: fromLines(picked.map((x) => (f.has("c") ? `${String(x.n).padStart(7)} ${x.line}` : x.line))), err: g.err, code: g.code };
}

function cmdWc(ctx: Ctx, argv: string[], stdin: string | null): CmdResult {
  const { flags: f, args } = flags(argv);
  const count = (t: string) => ({ l: (t.match(/\n/g) ?? []).length, w: t.split(/\s+/).filter(Boolean).length, c: new TextEncoder().encode(t).length });
  const any = f.has("l") || f.has("w") || f.has("c") || f.has("m");
  const fmt = (x: { l: number; w: number; c: number }, name?: string) => {
    const cols: number[] = [];
    if (!any || f.has("l")) cols.push(x.l);
    if (!any || f.has("w")) cols.push(x.w);
    if (!any || f.has("c") || f.has("m")) cols.push(x.c);
    const width = cols.length === 1 ? 0 : 7;
    return cols.map((n) => String(n).padStart(width)).join(" ") + (name ? ` ${name}` : "");
  };
  if (!args.length) return ok(fmt(count(stdin ?? "")) + "\n");
  const errs: string[] = [];
  const lines: string[] = [];
  const total = { l: 0, w: 0, c: 0 };
  for (const a of args) {
    const r = readFile(ctx, "wc", a);
    if (r.err) {
      errs.push(r.err);
      continue;
    }
    const x = count(r.text!);
    total.l += x.l;
    total.w += x.w;
    total.c += x.c;
    lines.push(fmt(x, a));
  }
  if (args.length > 1) lines.push(fmt(total, "total"));
  return { out: fromLines(lines), err: errs.join("\n"), code: errs.length ? 1 : 0 };
}

function cmdGrep(ctx: Ctx, argv: string[], stdin: string | null, tty: boolean): CmdResult {
  const { flags: f, args, values } = flags(argv, ["e"]);
  const pattern = values.e ?? args.shift();
  if (pattern === undefined) return fail("Usage: grep [OPTION]... PATTERNS [FILE]...", 2);
  let re: RegExp;
  try {
    const src = f.has("F") ? pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : f.has("E") ? pattern : pattern.replace(/\\\|/g, "|").replace(/\\([(){}+?])/g, "$1");
    re = new RegExp(f.has("w") ? `\\b(?:${src})\\b` : src, f.has("i") ? "i" : "");
  } catch {
    re = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), f.has("i") ? "i" : "");
  }
  const files: string[] = [];
  const errs: string[] = [];
  if (f.has("r") || f.has("R")) {
    const walk = (p: string) => {
      const r = resolve(ctx, p);
      if (!r.node) return;
      if (r.node.type === "file") files.push(p);
      else if (can(ctx.state, r.node, R, ctx.asRoot)) for (const k of Object.keys(r.node.children!).sort()) walk(p === "/" ? `/${k}` : `${p}/${k}`);
      else errs.push(`grep: ${p}: Permission denied`);
    };
    (args.length ? args : ["."]).forEach(walk);
  } else files.push(...args);
  const many = files.length > 1;
  const out: string[] = [];
  const rich: OutLine[] = [];
  let matched = 0;
  const scan = (text: string, label?: string) => {
    let count = 0;
    toLines(text).forEach((l, i) => {
      const hit = re.test(l) !== f.has("v");
      if (!hit) return;
      count++;
      if (f.has("c") || f.has("l")) return;
      const prefix = (label && many ? `${label}:` : "") + (f.has("n") ? `${i + 1}:` : "");
      out.push(prefix + l);
      const segs: Seg[] = [];
      if (prefix) segs.push({ t: prefix, c: "dim" });
      if (f.has("v")) segs.push({ t: l });
      else {
        const g = new RegExp(re.source, re.flags + "g");
        let last = 0;
        for (const m of l.matchAll(g)) {
          if (m.index! > last) segs.push({ t: l.slice(last, m.index) });
          if (m[0]) segs.push({ t: m[0], c: "err" });
          last = m.index! + m[0].length;
          if (!m[0]) break;
        }
        if (last < l.length) segs.push({ t: l.slice(last) });
      }
      rich.push(segs);
    });
    matched += count;
    if (f.has("c")) {
      const line = (label && many ? `${label}:` : "") + count;
      out.push(line);
      rich.push([{ t: line }]);
    }
    if (f.has("l") && count) {
      out.push(label ?? "(standard input)");
      rich.push([{ t: label ?? "(standard input)" }]);
    }
  };
  if (!files.length) scan(stdin ?? "");
  for (const file of files) {
    const r = readFile(ctx, "grep", file);
    if (r.err) errs.push(r.err);
    else scan(r.text!, file);
  }
  if (f.has("q")) return { out: "", err: "", code: matched ? 0 : errs.length ? 2 : 1 };
  return { out: fromLines(out), err: errs.join("\n"), code: errs.length ? 2 : matched ? 0 : 1, rich: tty ? rich : undefined };
}

function cmdFind(ctx: Ctx, argv: string[]): CmdResult {
  const paths: string[] = [];
  let i = 0;
  while (i < argv.length && !argv[i].startsWith("-")) paths.push(argv[i++]);
  if (!paths.length) paths.push(".");
  const tests: ((p: string, n: FsNode, name: string) => boolean)[] = [];
  while (i < argv.length) {
    const opt = argv[i++];
    const val = argv[i++];
    if (val === undefined) return fail(`find: missing argument to \`${opt}'`);
    if (opt === "-name" || opt === "-iname") {
      const re = globToRegex(opt === "-iname" ? val.toLowerCase() : val);
      tests.push((_, __, name) => re.test(opt === "-iname" ? name.toLowerCase() : name));
    } else if (opt === "-type") tests.push((_, n) => (val === "d" ? n.type === "dir" : n.type === "file"));
    else if (opt === "-user") tests.push((_, n) => uname(ctx.state, n.uid) === val);
    else if (opt === "-group") tests.push((_, n) => gname(ctx.state, n.gid) === val);
    else if (opt === "-perm") {
      const want = parseInt(val.replace(/^[-/]/, ""), 8);
      tests.push((_, n) => (val.startsWith("-") ? (n.mode & want) === want : val.startsWith("/") ? (n.mode & want) !== 0 : (n.mode & 0o7777) === want));
    } else if (opt === "-size") {
      const m = /^([+-]?)(\d+)([ckMG]?)$/.exec(val);
      if (!m) return fail(`find: invalid argument \`${val}' to \`-size'`);
      const unit = ({ c: 1, k: 1024, M: 1024 ** 2, G: 1024 ** 3 } as Record<string, number>)[m[3]] ?? 512;
      const want = Number(m[2]);
      tests.push((_, n) => {
        const units = Math.ceil(size(n) / unit);
        return m[1] === "+" ? units > want : m[1] === "-" ? units < want : units === want;
      });
    } else if (opt === "-mtime" || opt === "-mmin") {
      const m = /^([+-]?)(\d+)$/.exec(val);
      if (!m) return fail(`find: invalid argument \`${val}' to \`${opt}'`);
      const per = opt === "-mtime" ? 1440 : 1;
      const want = Number(m[2]);
      tests.push((_, n) => {
        const age = Math.floor((ctx.state.clock - n.mtime) / per);
        return m[1] === "+" ? age > want : m[1] === "-" ? age < want : age === want;
      });
    } else if (opt === "-maxdepth") {
      /* handled below */
    } else return fail(`find: unknown predicate \`${opt}'`);
  }
  const maxIdx = argv.indexOf("-maxdepth");
  const maxDepth = maxIdx >= 0 ? parseInt(argv[maxIdx + 1], 10) : Infinity;
  const out: string[] = [];
  const errs: string[] = [];
  const walk = (p: string, n: FsNode, name: string, depth: number) => {
    if (tests.every((t) => t(p, n, name))) out.push(p);
    if (n.type !== "dir" || depth >= maxDepth) return;
    if (!can(ctx.state, n, R, ctx.asRoot) || !can(ctx.state, n, X, ctx.asRoot)) {
      errs.push(`find: '${p}': Permission denied`);
      return;
    }
    for (const k of Object.keys(n.children!).sort()) walk(p === "/" ? `/${k}` : `${p}/${k}`, n.children![k], k, depth + 1);
  };
  for (const p of paths) {
    const r = resolve(ctx, p);
    if (!r.node) {
      errs.push(`find: '${p}': ${ERR_TEXT[r.error ?? "ENOENT"]}`);
      continue;
    }
    walk(p, r.node, r.name, 0);
  }
  return { out: fromLines(out), err: errs.join("\n"), code: errs.length ? 1 : 0 };
}

/* ---------- permissions and ownership ---------- */

/** Applies a chmod mode (octal or symbolic) to an existing mode. Returns null if the mode is invalid. */
export function applyChmod(mode: number, spec: string, isDir: boolean): number | null {
  if (/^[0-7]{1,4}$/.test(spec)) {
    const v = parseInt(spec, 8);
    // GNU chmod keeps a directory's SUID/SGID bits when the octal mode has 3 or fewer digits.
    if (isDir && spec.length <= 3) return (mode & (S_ISUID | S_ISGID)) | v;
    return v;
  }
  let m = mode & 0o7777;
  for (const clause of spec.split(",")) {
    const match = /^([ugoa]*)([-+=])([rwxXst]*)$/.exec(clause);
    if (!match) return null;
    const who = match[1] || "a";
    const op = match[2];
    const perms = match[3];
    const classes = who.includes("a") ? ["u", "g", "o"] : who.split("");
    let bits = 0;
    for (const c of classes) {
      const shift = c === "u" ? 6 : c === "g" ? 3 : 0;
      for (const p of perms) {
        if (p === "r") bits |= R << shift;
        if (p === "w") bits |= W << shift;
        if (p === "x") bits |= X << shift;
        if (p === "X" && (isDir || m & 0o111)) bits |= X << shift;
        if (p === "s" && c === "u") bits |= S_ISUID;
        if (p === "s" && c === "g") bits |= S_ISGID;
      }
    }
    if (perms.includes("t")) bits |= S_ISVTX;
    if (op === "+") m |= bits;
    else if (op === "-") m &= ~bits;
    else {
      let clear = 0;
      for (const c of classes) {
        const shift = c === "u" ? 6 : c === "g" ? 3 : 0;
        clear |= 7 << shift;
        if (c === "u") clear |= S_ISUID;
        if (c === "g") clear |= S_ISGID;
        if (c === "o") clear |= S_ISVTX;
      }
      m = (m & ~clear) | bits;
    }
  }
  return m;
}

function eachTarget(ctx: Ctx, paths: string[], recursive: boolean, fn: (n: FsNode, path: string) => string | null): string[] {
  const errs: string[] = [];
  const visit = (n: FsNode, p: string) => {
    const e = fn(n, p);
    if (e) errs.push(e);
    if (recursive && n.type === "dir") for (const [k, c] of Object.entries(n.children!)) visit(c, `${p}/${k}`);
  };
  for (const p of paths) {
    const r = resolve(ctx, p);
    if (!r.node) {
      errs.push(`cannot access '${p}': ${ERR_TEXT[r.error ?? "ENOENT"]}`);
      continue;
    }
    visit(r.node, p);
  }
  return errs;
}

function cmdChmod(ctx: Ctx, argv: string[]): CmdResult {
  const recursive = argv.includes("-R");
  const rest = argv.filter((a) => a !== "-R");
  const [spec, ...paths] = rest;
  if (!spec || !paths.length) return fail(spec ? `chmod: missing operand after ‘${spec}’` : "chmod: missing operand");
  if (applyChmod(0, spec, false) === null) return fail(`chmod: invalid mode: ‘${spec}’`);
  const uid = effUid(ctx);
  const errs = eachTarget(ctx, paths, recursive, (n, p) => {
    if (uid !== 0 && uid !== n.uid) return `changing permissions of '${p}': Operation not permitted`;
    n.mode = applyChmod(n.mode, spec, n.type === "dir")!;
    return null;
  });
  return { out: "", err: errs.map((e) => `chmod: ${e}`).join("\n"), code: errs.length ? 1 : 0 };
}

function cmdChown(ctx: Ctx, argv: string[], chgrp = false): CmdResult {
  const recursive = argv.includes("-R");
  const rest = argv.filter((a) => a !== "-R");
  const name = chgrp ? "chgrp" : "chown";
  const [spec, ...paths] = rest;
  if (!spec || !paths.length) return fail(`${name}: missing operand`);
  let uid: number | undefined;
  let gid: number | undefined;
  if (chgrp) {
    const g = groupByName(ctx.state, spec);
    if (!g) return fail(`chgrp: invalid group: ‘${spec}’`);
    gid = g.gid;
  } else {
    const [u, g] = spec.split(":");
    if (u) {
      const uu = userByName(ctx.state, u);
      if (!uu) return fail(`chown: invalid user: ‘${spec}’`);
      uid = uu.uid;
    }
    if (g) {
      const gg = groupByName(ctx.state, g);
      if (!gg) return fail(`chown: invalid group: ‘${spec}’`);
      gid = gg.gid;
    } else if (spec.endsWith(":") && uid !== undefined) gid = userById(ctx.state, uid)!.gid;
  }
  const me = effUid(ctx);
  const myGroups = ctx.asRoot ? [0] : session(ctx.state).groups;
  const errs = eachTarget(ctx, paths, recursive, (n, p) => {
    if (me !== 0) {
      if (uid !== undefined && uid !== n.uid) return `changing ownership of '${p}': Operation not permitted`;
      if (n.uid !== me) return `changing ${chgrp ? "group" : "ownership"} of '${p}': Operation not permitted`;
      if (gid !== undefined && !myGroups.includes(gid)) return `changing group of '${p}': Operation not permitted`;
    }
    if (uid !== undefined) n.uid = uid;
    if (gid !== undefined) n.gid = gid;
    // Changing owner clears SUID/SGID on regular files, as the kernel does.
    if (n.type === "file" && uid !== undefined && me !== 0) n.mode &= ~(S_ISUID | S_ISGID);
    return null;
  });
  return { out: "", err: errs.map((e) => `${name}: ${e}`).join("\n"), code: errs.length ? 1 : 0 };
}

/* ---------- users and groups ---------- */

function needRoot(ctx: Ctx, cmd: string): CmdResult | null {
  if (effUid(ctx) === 0) return null;
  if (cmd === "adduser" || cmd === "deluser") return fail(`fatal: Only root may add a user or group to the system.`);
  return fail(`${cmd}: Permission denied.\n${cmd}: cannot lock /etc/${cmd.startsWith("group") ? "group" : "passwd"}; try again later.`);
}

function nextId(list: { uid?: number; gid?: number }[], key: "uid" | "gid") {
  let id = 1001;
  const used = new Set(list.map((x) => x[key]));
  while (used.has(id)) id++;
  return id;
}

function addUser(ctx: Ctx, name: string, opts: { home: boolean; shell?: string; group?: string; extra?: string[]; comment?: string }): string | null {
  const s = ctx.state;
  if (!/^[a-z_][a-z0-9_-]*$/.test(name)) return `invalid user name '${name}'`;
  if (userByName(s, name)) return `user '${name}' already exists`;
  const uid = nextId(s.users, "uid");
  let gid: number;
  if (opts.group) {
    const g = groupByName(s, opts.group);
    if (!g) return `group '${opts.group}' does not exist`;
    gid = g.gid;
  } else {
    if (groupByName(s, name)) return `group ${name} exists - if you want to add this user to that group, use -g.`;
    gid = uid;
    while (groupById(s, gid)) gid++;
    s.groups.push({ name, gid, members: [] });
  }
  for (const e of opts.extra ?? []) {
    const g = groupByName(s, e);
    if (!g) return `group '${e}' does not exist`;
  }
  for (const e of opts.extra ?? []) groupByName(s, e)!.members.push(name);
  const home = `/home/${name}`;
  s.users.push({ name, uid, gid, comment: opts.comment ?? "", home, shell: opts.shell ?? "/bin/sh" });
  if (opts.home) {
    const homeDir = s.root.children!.home;
    const skel = s.root.children!.etc.children!.skel;
    const d: FsNode = { type: "dir", mode: 0o750, uid, gid, mtime: ++s.clock, children: {} };
    for (const [k, c] of Object.entries(skel.children!)) d.children![k] = { ...clone(c), uid, gid };
    homeDir.children![name] = d;
  }
  syncAccountFiles(s);
  return null;
}

function cmdUseradd(ctx: Ctx, argv: string[]): CmdResult {
  const deny = needRoot(ctx, "useradd");
  if (deny) return deny;
  const { flags: f, args, values } = flags(argv, ["s", "g", "G", "c", "d"]);
  if (!args[0]) return fail("Usage: useradd [options] LOGIN", 2);
  const e = addUser(ctx, args[0], { home: f.has("m"), shell: values.s, group: values.g, extra: values.G?.split(",").filter(Boolean), comment: values.c });
  if (e && e.startsWith("invalid user name")) return fail(`useradd: ${e}: use --badname to ignore`, 3);
  return e ? fail(`useradd: ${e}`, 9) : ok();
}

function cmdAdduser(ctx: Ctx, argv: string[]): CmdResult {
  const deny = needRoot(ctx, "adduser");
  if (deny) return deny;
  const { args } = flags(argv);
  if (args.length === 2) {
    // adduser USER GROUP: add an existing user to a group
    const [u, g] = args;
    if (!userByName(ctx.state, u)) return fail(`fatal: The user \`${u}' does not exist.`);
    const grp = groupByName(ctx.state, g);
    if (!grp) return fail(`fatal: The group \`${g}' does not exist.`);
    if (!grp.members.includes(u)) grp.members.push(u);
    syncAccountFiles(ctx.state);
    return ok(`info: Adding user \`${u}' to group \`${g}' ...\n`);
  }
  const name = args[0];
  if (!name) return fail("fatal: Only one or two names allowed.");
  const e = addUser(ctx, name, { home: true, shell: "/bin/bash", extra: ["users"] });
  if (e && e.startsWith("invalid user name"))
    return fail(
      "fatal: Please enter a username matching the regular expression\nconfigured via the NAME_REGEX configuration variable.  Use the `--allow-bad-names' option to\nrelax this check or reconfigure NAME_REGEX in configuration.\n(Linux user names are lower case: try sudo adduser " + name.toLowerCase() + ")"
    );
  if (e) return fail(`fatal: ${e.replace(/^user '(.*)' already exists$/, "The user `$1' already exists.")}`);
  const u = userByName(ctx.state, name)!;
  return ok(
    [
      `info: Adding user \`${name}' ...`,
      `info: Selecting UID/GID from range 1000 to 59999 ...`,
      `info: Adding new group \`${name}' (${u.gid}) ...`,
      `info: Adding new user \`${name}' (${u.uid}) with group \`${name} (${u.gid})' ...`,
      `info: Creating home directory \`/home/${name}' ...`,
      `info: Copying files from \`/etc/skel' ...`,
      `New password: (typed, not shown)`,
      `Retype new password: (typed, not shown)`,
      `passwd: password updated successfully`,
      `Changing the user information for ${name}`,
      `Enter the new value, or press ENTER for the default`,
      `Is the information correct? [Y/n] y`,
      `info: Adding new user \`${name}' to supplemental / extra groups \`users' ...`,
      `info: Adding user \`${name}' to group \`users' ...`,
    ].join("\n") + "\n"
  );
}

function cmdUserdel(ctx: Ctx, argv: string[], deluser = false): CmdResult {
  const deny = needRoot(ctx, deluser ? "deluser" : "userdel");
  if (deny) return deny;
  const { flags: f, args } = flags(argv);
  if (deluser && args.length === 2) return cmdGpasswd(ctx, ["-d", args[0], args[1]]);
  const s = ctx.state;
  const u = userByName(s, args[0] ?? "");
  if (!u) return fail(deluser ? `fatal: The user \`${args[0]}' does not exist.` : `userdel: user '${args[0]}' does not exist`, 6);
  if (s.sessions.some((x) => x.user === u.name)) return fail(`userdel: user ${u.name} is currently used by process 2410`, 8);
  s.users = s.users.filter((x) => x !== u);
  for (const g of s.groups) g.members = g.members.filter((m) => m !== u.name);
  const own = groupById(s, u.gid);
  if (own && own.name === u.name && !s.users.some((x) => x.gid === own.gid)) s.groups = s.groups.filter((g) => g !== own);
  if (f.has("r") || argv.includes("--remove-home")) delete s.root.children!.home.children![u.name];
  syncAccountFiles(s);
  return ok(deluser ? `info: Removing crontab ...\ninfo: Removing user \`${u.name}' ...\n` : "");
}

function cmdGroupadd(ctx: Ctx, argv: string[]): CmdResult {
  const deny = needRoot(ctx, "groupadd");
  if (deny) return deny;
  const { args, values } = flags(argv, ["g"]);
  const name = args[0];
  if (!name) return fail("Usage: groupadd [options] GROUP", 2);
  if (groupByName(ctx.state, name)) return fail(`groupadd: group '${name}' already exists`, 9);
  const gid = values.g ? parseInt(values.g, 10) : nextId(ctx.state.groups, "gid");
  ctx.state.groups.push({ name, gid, members: [] });
  syncAccountFiles(ctx.state);
  return ok();
}

function cmdGroupdel(ctx: Ctx, argv: string[]): CmdResult {
  const deny = needRoot(ctx, "groupdel");
  if (deny) return deny;
  const g = groupByName(ctx.state, argv[0] ?? "");
  if (!g) return fail(`groupdel: group '${argv[0]}' does not exist`, 6);
  const primaryOf = ctx.state.users.find((u) => u.gid === g.gid);
  if (primaryOf) return fail(`groupdel: cannot remove the primary group of user '${primaryOf.name}'`, 8);
  ctx.state.groups = ctx.state.groups.filter((x) => x !== g);
  syncAccountFiles(ctx.state);
  return ok();
}

function cmdUsermod(ctx: Ctx, argv: string[]): CmdResult {
  const deny = needRoot(ctx, "usermod");
  if (deny) return deny;
  const { flags: f, args, values } = flags(argv, ["G", "g", "s", "c", "l"]);
  const u = userByName(ctx.state, args[0] ?? "");
  if (!u) return fail(`usermod: user '${args[0]}' does not exist`, 6);
  if (values.G !== undefined) {
    const names = values.G.split(",").filter(Boolean);
    for (const n of names) if (!groupByName(ctx.state, n)) return fail(`usermod: group '${n}' does not exist`, 6);
    if (!f.has("a")) for (const g of ctx.state.groups) g.members = g.members.filter((m) => m !== u.name);
    for (const n of names) {
      const g = groupByName(ctx.state, n)!;
      if (!g.members.includes(u.name)) g.members.push(u.name);
    }
  }
  if (values.g) {
    const g = groupByName(ctx.state, values.g);
    if (!g) return fail(`usermod: group '${values.g}' does not exist`, 6);
    u.gid = g.gid;
  }
  if (values.s) u.shell = values.s;
  if (values.c !== undefined) u.comment = values.c;
  syncAccountFiles(ctx.state);
  return ok();
}

function cmdGpasswd(ctx: Ctx, argv: string[]): CmdResult {
  const deny = needRoot(ctx, "gpasswd");
  if (deny) return deny;
  const { args, values } = flags(argv, ["a", "d"]);
  const userName = values.a ?? values.d;
  const g = groupByName(ctx.state, args[0] ?? "");
  if (!g) return fail(`gpasswd: group '${args[0]}' does not exist in /etc/group`, 3);
  if (!userName) return ok(`Changing the password for group ${g.name}\nNew Password: (typed, not shown)\nRe-enter new password: (typed, not shown)\n`);
  if (!userByName(ctx.state, userName)) return fail(`gpasswd: user '${userName}' does not exist`, 3);
  if (values.a) {
    if (!g.members.includes(userName)) g.members.push(userName);
    syncAccountFiles(ctx.state);
    return ok(`Adding user ${userName} to group ${g.name}\n`);
  }
  if (!g.members.includes(userName)) return fail(`gpasswd: user '${userName}' is not a member of '${g.name}'`, 3);
  g.members = g.members.filter((m) => m !== userName);
  syncAccountFiles(ctx.state);
  return ok(`Removing user ${userName} from group ${g.name}\n`);
}

function idLine(s: ShellState, u: User, groups: number[]) {
  const list = [u.gid, ...groups.filter((g) => g !== u.gid)].map((g) => `${g}(${gname(s, g)})`).join(",");
  return `uid=${u.uid}(${u.name}) gid=${u.gid}(${gname(s, u.gid)}) groups=${list}`;
}

function cmdId(ctx: Ctx, argv: string[]): CmdResult {
  const s = ctx.state;
  const { flags: f, args } = flags(argv);
  const u = args[0] ? userByName(s, args[0]) : ctx.asRoot ? userByName(s, "root") : currentUser(s);
  if (!u) return fail(`id: ‘${args[0]}’: no such user`);
  const groups = args[0] || ctx.asRoot ? dbGroups(s, u) : session(s).groups;
  if (f.has("u")) return ok(`${f.has("n") ? u.name : u.uid}\n`);
  if (f.has("g")) return ok(`${f.has("n") ? gname(s, u.gid) : u.gid}\n`);
  if (f.has("G")) return ok(groups.map((g) => (f.has("n") ? gname(s, g) : g)).join(" ") + "\n");
  return ok(idLine(s, u, groups) + "\n");
}

function cmdGroups(ctx: Ctx, argv: string[]): CmdResult {
  const s = ctx.state;
  if (!argv.length) {
    const u = ctx.asRoot ? userByName(s, "root")! : currentUser(s);
    const ids = ctx.asRoot ? [0] : session(s).groups;
    return ok([u.gid, ...ids.filter((g) => g !== u.gid)].map((g) => gname(s, g)).join(" ") + "\n");
  }
  const lines: string[] = [];
  const errs: string[] = [];
  for (const n of argv) {
    const u = userByName(s, n);
    if (!u) errs.push(`groups: ‘${n}’: no such user`);
    else lines.push(`${n} : ` + dbGroups(s, u).map((g) => gname(s, g)).join(" "));
  }
  return { out: fromLines(lines), err: errs.join("\n"), code: errs.length ? 1 : 0 };
}

function cmdGetent(ctx: Ctx, argv: string[]): CmdResult {
  const [db, key] = argv;
  const s = ctx.state;
  if (db === "passwd") {
    const rows = s.users.filter((u) => !key || u.name === key || String(u.uid) === key).map((u) => `${u.name}:x:${u.uid}:${u.gid}:${u.comment}:${u.home}:${u.shell}`);
    return rows.length ? ok(fromLines(rows)) : { out: "", err: "", code: 2 };
  }
  if (db === "group") {
    const rows = s.groups.filter((g) => !key || g.name === key || String(g.gid) === key).map((g) => `${g.name}:x:${g.gid}:${g.members.join(",")}`);
    return rows.length ? ok(fromLines(rows)) : { out: "", err: "", code: 2 };
  }
  if (db === "hosts") return ok("127.0.0.1       localhost\n127.0.1.1       ubuntu-lab\n");
  return fail(`Unknown database: ${db ?? ""}\nTry \`getent --help' or \`getent --usage' for more information.`, 1);
}

/* ---------- sessions ---------- */

function inSudo(s: ShellState) {
  const u = currentUser(s);
  return u.uid === 0 || session(s).groups.includes(groupByName(s, "sudo")!.gid);
}

function cmdSudo(ctx: Ctx, argv: string[], stdin: string | null, tty: boolean): CmdResult {
  const s = ctx.state;
  const u = currentUser(s);
  if (!inSudo(s)) return fail(`${u.name} is not in the sudoers file.\nThis incident has been reported to the administrator.`);
  if (argv[0] === "-l")
    return ok(
      `Matching Defaults entries for ${u.name} on ${s.hostname}:\n    env_reset, mail_badpass, secure_path=/usr/local/sbin\\:/usr/local/bin\\:/usr/sbin\\:/usr/bin\n\nUser ${u.name} may run the following commands on ${s.hostname}:\n    (ALL : ALL) ALL\n`
    );
  if (argv[0] === "-i" || (argv[0] === "su" && (argv[1] === "-" || !argv[1]))) {
    login(s, "root");
    return ok();
  }
  if (!argv.length) return fail("usage: sudo -h | -K | -k | -V\nusage: sudo [-u user] command", 1);
  const inner: Ctx = { state: s, stdin, asRoot: true, bg: ctx.bg, nice: ctx.nice };
  return exec(inner, argv, stdin, tty);
}

function cmdSu(ctx: Ctx, argv: string[]): CmdResult {
  const s = ctx.state;
  const args = argv.filter((a) => a !== "-" && a !== "-l" && a !== "--login");
  const name = args[0] ?? "root";
  const target = userByName(s, name);
  if (!target) return fail(`su: user ${name} does not exist or the user entry does not contain all the required fields`);
  if (target.shell.endsWith("nologin")) return fail("This account is currently not available.");
  const me = ctx.asRoot ? 0 : currentUser(s).uid;
  if (name === "root" && me !== 0) return fail("Password: \nsu: Authentication failure");
  login(s, name);
  return ok(me === 0 ? "" : "Password: (typed, not shown)\n");
}

function cmdExit(ctx: Ctx): CmdResult {
  const s = ctx.state;
  if (s.sessions.length > 1) {
    s.sessions.pop();
    return ok("logout\n");
  }
  return ok("This is your first login shell, so the lab keeps it open.\n");
}

function cmdUmask(ctx: Ctx, argv: string[]): CmdResult {
  if (!argv.length) return ok(octal(ctx.state.umask, 4) + "\n");
  if (argv[0] === "-S") {
    const m = ~ctx.state.umask & 0o777;
    const part = (sh: number) => permString((m >> sh) & 7).replace(/-/g, "");
    return ok(`u=${part(6)},g=${part(3)},o=${part(0)}\n`);
  }
  if (!/^[0-7]{1,4}$/.test(argv[0])) return fail(`bash: umask: ${argv[0]}: octal number out of range`);
  ctx.state.umask = parseInt(argv[0], 8);
  return ok();
}

/* ---------- misc ---------- */

const MAN: Record<string, string> = {
  ls: "ls - list directory contents\n  -l  long listing   -a  include hidden entries   -h  human-readable sizes\n  -d  list the directory itself   -t  sort by time   -r  reverse",
  cd: "cd - change the shell working directory\n  cd ~ (home)   cd .. (parent)   cd / (root)   cd - (previous directory)",
  pwd: "pwd - print name of current/working directory",
  mkdir: "mkdir - make directories\n  -p  make parent directories as needed   -m MODE  set the mode",
  cp: "cp - copy files and directories\n  -r  copy directories recursively",
  mv: "mv - move (rename) files",
  rm: "rm - remove files or directories\n  -r  remove directories and their contents   -f  ignore missing files",
  cat: "cat - concatenate files and print on the standard output\n  -n  number all output lines",
  less: "less - page through text one screen at a time (q quits, /word searches)",
  grep: "grep - print lines that match patterns\n  -i ignore case  -v invert  -n line numbers  -c count  -r recursive  -w whole words  -q quiet (exit status only)",
  find: "find - search for files in a directory hierarchy\n  -name PATTERN  -type f|d  -user NAME  -perm MODE  -maxdepth N",
  sort: "sort - sort lines of text files\n  -n numeric  -r reverse  -u unique  -t SEP -k FIELD",
  head: "head - output the first part of files\n  -n N  print the first N lines (default 10)",
  tail: "tail - output the last part of files\n  -n N  print the last N lines (default 10)",
  wc: "wc - print newline, word, and byte counts\n  -l lines  -w words  -c bytes",
  chmod: "chmod - change file mode bits\n  chmod 754 file   chmod u+x,g-w file   chmod -R 750 dir   chmod 2770 dir (SGID)",
  chown: "chown - change file owner and group\n  chown user file   chown user:group file   chown -R user:group dir",
  id: "id - print real and effective user and group IDs",
  sudo: "sudo - execute a command as another user (normally root)\n  -l  list your privileges   -i  start a root login shell",
  useradd: "useradd - create a new user (low level)\n  -m create home   -s SHELL   -g GROUP   -G GROUP1,GROUP2",
  adduser: "adduser - add a user to the system (friendly front end)\n  adduser USER   adduser USER GROUP",
  usermod: "usermod - modify a user account\n  -aG GROUP  append to supplementary groups (without -a, -G replaces them)",
  groupadd: "groupadd - create a new group",
  umask: "umask - set the file mode creation mask (e.g. 0022 removes group and others write)",
  man: "man - an interface to the system reference manuals\n  Sections: 1 user commands, 5 file formats, 8 system administration",
  info: "info - read Info documents (longer, linked documentation; try info coreutils)",
  coreutils: "coreutils - the GNU core utilities: ls, cp, mv, rm, mkdir, cat, head, tail, sort, uniq, wc, cut, tr, chmod, chown and more",
  touch: "touch - change file timestamps; creates the file if it does not exist",
  rmdir: "rmdir - remove empty directories",
  echo: "echo - display a line of text",
  uniq: "uniq - report or omit repeated lines (only adjacent ones; sort first)\n  -c  prefix lines by the number of occurrences",
  cut: "cut - remove sections from each line of files\n  -d DELIM  field delimiter   -f LIST  select fields   -c LIST  select characters",
  tr: "tr - translate or delete characters\n  tr a-z A-Z   tr -d CHARS",
  groups: "groups - print the groups a user is in",
  getent: "getent - get entries from administrative databases\n  getent passwd USER   getent group GROUP",
  userdel: "userdel - delete a user account\n  -r  remove the home directory and mail spool",
  deluser: "deluser - remove a user (friendly front end)\n  --remove-home  also delete the home directory",
  groupdel: "groupdel - delete a group",
  gpasswd: "gpasswd - administer /etc/group\n  -a USER  add a member   -d USER  remove a member",
  passwd: "passwd - change user password",
  su: "su - run a command with a substitute user and group ID\n  su - USER  start a login shell as USER",
  tree: "tree - list contents of directories in a tree-like format\n  -a  include hidden files   -d  directories only   -L N  max depth",
  whoami: "whoami - print effective user name",
  who: "who - show who is logged on",
  history: "history - display the command history (!! repeats the last command)",
  ps: "ps - report a snapshot of the current processes\n  ps aux (BSD: all processes, with %CPU %MEM STAT)   ps -ef (all, with PPID)\n  ps -eo pid,ppid,user,stat,%cpu,%mem,comm   ps -p PID   ps -ef --forest   --sort=-%cpu",
  pstree: "pstree - display a tree of processes\n  -p  show PIDs",
  pgrep: "pgrep - look up processes by name\n  -l  show names   -a  show full command lines   -u USER",
  top: "top - display Linux processes, refreshed live\n  Keys: q quit   P sort by CPU   M sort by memory   k kill   r renice",
  htop: "htop - interactive process viewer (install with sudo apt install htop)",
  kill: "kill - send a signal to a process\n  kill PID (SIGTERM, 15)   kill -9 PID / kill -KILL PID (SIGKILL)   kill -STOP PID   kill -CONT PID   kill %1   kill -l",
  killall: "killall - kill processes by name",
  jobs: "jobs - list this shell's jobs (a shell builtin; see also fg, bg)",
  sleep: "sleep - delay for a specified amount of time\n  sleep 30   sleep 2m",
  free: "free - display amount of free and used memory\n  -h  human-readable   -m  mebibytes",
  uptime: "uptime - tell how long the system has been running, with the 1, 5 and 15 minute load averages\n  -p  pretty format",
  nice: "nice - run a program with modified scheduling priority\n  nice -n 10 COMMAND (niceness -20 highest to 19 lowest; only root may go below 0)",
  renice: "renice - alter priority of running processes\n  renice -n 5 -p PID",
  apt: "apt - command-line interface for the package manager\n  update  refresh package lists   upgrade   install PKG   remove PKG   purge PKG   search WORD   show PKG   list --installed",
  nano: "nano - Nano's ANOther text editor\n  ^O write out (save)   ^X exit   ^K cut line   ^U paste   ^G help",
  df: "df - report file system space usage\n  -h  human-readable",
  du: "du - estimate file space usage\n  -s  summary only   -h  human-readable   -a  all files",
  lsblk: "lsblk - list block devices",
  uname: "uname - print system information\n  -a  all   -r  kernel release   -m  machine",
  lsb_release: "lsb_release - print distribution information\n  -a  all",
  date: "date - print or set the system date and time",
  chgrp: "chgrp - change group ownership\n  chgrp GROUP FILE   chgrp -R GROUP DIR",
};

/** Section 5 pages: file formats. */
const MAN5: Record<string, string> = {
  passwd: "passwd - the password file /etc/passwd\n  name:password:UID:GID:comment:home:shell (password is x: the hash is in /etc/shadow)",
  group: "group - the group file /etc/group\n  group_name:password:GID:user_list",
  shadow: "shadow - shadowed password file /etc/shadow\n  name:hash:last change:min:max:warn:inactive:expire:reserved",
  fstab: "fstab - static information about the filesystems\n  device  mount point  type  options  dump  pass",
};

function cmdMan(argv: string[]): CmdResult {
  const page = argv.filter((a) => !/^\d$/.test(a))[0];
  if (!page) return fail("What manual page do you want?\nFor example, try 'man man'.");
  const section = argv.find((a) => /^\d$/.test(a));
  if (section === "5") {
    const t5 = MAN5[page];
    if (!t5) return fail(`No manual entry for ${page} in section 5`, 16);
    return ok(`${page.toUpperCase()}(5)                 File Formats Manual                 ${page.toUpperCase()}(5)\n\nNAME\n  ${t5}\n`);
  }
  const text = MAN[page];
  if (!text) return fail(`No manual entry for ${page}`, 16);
  return ok(`${page.toUpperCase()}(1)                 User Commands                 ${page.toUpperCase()}(1)\n\nNAME\n  ${text}\n\n(This lab shows a short summary; the real page is longer. Press q to quit in a real terminal.)\n`);
}

function cmdTree(ctx: Ctx, argv: string[]): CmdResult {
  const { flags: f, args } = flags(argv, ["L"]);
  const start = args[0] ?? ".";
  const r = resolve(ctx, start);
  if (!r.node || r.node.type !== "dir") return fail(`${start} [error opening dir]`, 2);
  const lines: string[] = [start];
  const rich: OutLine[] = [[{ t: start, c: "dir" }]];
  let dirs = 0,
    files = 0;
  const walk = (n: FsNode, prefix: string, depth: number) => {
    if (!can(ctx.state, n, R, ctx.asRoot)) return;
    const entries = Object.entries(n.children!).filter(([k]) => f.has("a") || !k.startsWith(".")).sort(([a], [b]) => a.localeCompare(b));
    entries.forEach(([k, c], i) => {
      const lastOne = i === entries.length - 1;
      const branch = lastOne ? "└── " : "├── ";
      lines.push(prefix + branch + k);
      rich.push([{ t: prefix + branch, c: "dim" }, { t: k, c: colour(c) }]);
      if (c.type === "dir") {
        dirs++;
        if (depth + 1 < (f.has("L") ? 99 : 99)) walk(c, prefix + (lastOne ? "    " : "│   "), depth + 1);
      } else files++;
    });
  };
  walk(r.node, "", 0);
  const summary = `\n${dirs} director${dirs === 1 ? "y" : "ies"}, ${files} file${files === 1 ? "" : "s"}`;
  lines.push(summary);
  rich.push([{ t: "" }], [{ t: summary.trim() }]);
  return { out: fromLines(lines), err: "", code: 0, rich };
}

function cmdStat(ctx: Ctx, argv: string[]): CmdResult {
  const out: string[] = [];
  const errs: string[] = [];
  for (const p of argv) {
    const r = resolve(ctx, p);
    if (!r.node) {
      errs.push(`stat: cannot statx '${p}': ${ERR_TEXT[r.error ?? "ENOENT"]}`);
      continue;
    }
    const n = r.node;
    out.push(
      `  File: ${p}`,
      `  Size: ${size(n)}\tBlocks: ${Math.ceil(size(n) / 512) * 1}\tIO Block: 4096   ${n.type === "dir" ? "directory" : "regular file"}`,
      `Access: (${octal(n.mode, 4)}/${modeString(n)})  Uid: (${String(n.uid).padStart(5)}/${uname(ctx.state, n.uid).padStart(8)})   Gid: (${String(n.gid).padStart(5)}/${gname(ctx.state, n.gid).padStart(8)})`,
      `Modify: 2026-${stamp(n.mtime)}`
    );
  }
  return { out: fromLines(out), err: errs.join("\n"), code: errs.length ? 1 : 0 };
}

function cmdCut(ctx: Ctx, argv: string[], stdin: string | null): CmdResult {
  const { args, values } = flags(argv, ["d", "f", "c"]);
  const g = gather(ctx, "cut", args, stdin);
  const sel = (spec: string, n: number) => {
    const set = new Set<number>();
    for (const part of spec.split(",")) {
      const [a, b] = part.split("-");
      const lo = a ? parseInt(a, 10) : 1;
      const hi = part.includes("-") ? (b ? parseInt(b, 10) : n) : lo;
      for (let i = lo; i <= Math.min(hi, n); i++) set.add(i);
    }
    return [...set].sort((x, y) => x - y);
  };
  if (!values.f && !values.c) return fail("cut: you must specify a list of bytes, characters, or fields");
  const out = toLines(g.text).map((l) => {
    if (values.c) return sel(values.c, l.length).map((i) => l[i - 1]).join("");
    const d = values.d ?? "\t";
    const parts = l.split(d);
    if (parts.length === 1) return l;
    return sel(values.f!, parts.length).map((i) => parts[i - 1]).join(d);
  });
  return { out: fromLines(out), err: g.err, code: g.code };
}

function cmdTr(argv: string[], stdin: string | null): CmdResult {
  const del = argv[0] === "-d";
  const expand = (set: string) =>
    set
      .replace(/\[:upper:\]/g, "A-Z")
      .replace(/\[:lower:\]/g, "a-z")
      .replace(/\[:digit:\]/g, "0-9")
      .replace(/(.)-(.)/g, (_, a: string, b: string) => {
        let r = "";
        for (let c = a.charCodeAt(0); c <= b.charCodeAt(0); c++) r += String.fromCharCode(c);
        return r;
      });
  const text = stdin ?? "";
  if (del) {
    const set = expand(argv[1] ?? "");
    return ok([...text].filter((c) => !set.includes(c)).join(""));
  }
  const a = expand(argv[0] ?? ""),
    b = expand(argv[1] ?? "");
  return ok([...text].map((c) => (a.includes(c) ? b[Math.min(a.indexOf(c), b.length - 1)] ?? c : c)).join(""));
}

function notInstalled(cmd: string): CmdResult {
  const pkg = packageFor(cmd) ?? cmd;
  return fail(`Command '${cmd}' not found, but can be installed with:\n\nsudo apt install ${pkg}`, 127);
}

function cmdNano(ctx: Ctx, argv: string[]): CmdResult {
  const s = ctx.state;
  const file = argv.find((a) => !a.startsWith("-") && !a.startsWith("+"));
  if (!file) return fail("nano: give a file name to edit, for example: nano notes.txt");
  const target = file.startsWith("~") ? currentUser(s).home + file.slice(1) : file;
  const abs = joinPath(splitPath(session(s).cwd, target));
  const r = resolve(ctx, target);
  const asRoot = !!ctx.asRoot || currentUser(s).uid === 0;
  if (r.node?.type === "dir") return fail(`nano: ${file}: Is a directory`);
  let content = "";
  let note = "[ New File ]";
  if (r.error === "EACCES") note = `[ Error reading ${file}: Permission denied ]`;
  else if (r.node) {
    if (!can(s, r.node, R, ctx.asRoot)) note = `[ Error reading ${file}: Permission denied ]`;
    else {
      content = r.node.content ?? "";
      const n = toLines(content).length;
      note = `[ Read ${n} line${n === 1 ? "" : "s"} ]`;
    }
  } else if (!r.parent) note = `[ Directory '${target.split("/").slice(0, -1).join("/")}' does not exist ]`;
  s.editRequest = { path: abs, display: file, content, asRoot, note };
  return ok();
}

function cmdDu(ctx: Ctx, argv: string[]): CmdResult {
  const { flags: f, args } = flags(argv, ["d"]);
  const human = f.has("h");
  const summary = f.has("s");
  const all = f.has("a");
  const out: string[] = [];
  const errs: string[] = [];
  const fmt = (kb: number) => {
    if (!human) return String(kb);
    if (kb === 0) return "0";
    if (kb < 10) return kb.toFixed(1) + "K";
    if (kb < 1024) return kb + "K";
    return (kb / 1024).toFixed(1) + "M";
  };
  const walk = (node: FsNode, path: string, top: boolean): number => {
    if (node.type === "file") {
      const kb = Math.ceil(size(node) / 4096) * 4;
      if (all && !summary && !top) out.push(`${fmt(kb)}\t${path}`);
      return kb;
    }
    let kb = 4;
    if (!can(ctx.state, node, R, ctx.asRoot) || !can(ctx.state, node, X, ctx.asRoot)) errs.push(`du: cannot read directory '${path}': Permission denied`);
    else for (const k of Object.keys(node.children!).sort()) kb += walk(node.children![k], path === "/" ? `/${k}` : `${path}/${k}`, false);
    if (!summary || top) out.push(`${fmt(kb)}\t${path}`);
    return kb;
  };
  for (const t of args.length ? args : ["."]) {
    const r = resolve(ctx, t);
    if (!r.node) {
      errs.push(`du: cannot access '${t}': ${ERR_TEXT[r.error ?? "ENOENT"]}`);
      continue;
    }
    const kb = walk(r.node, t, true);
    if (r.node.type === "file" && !out.some((l) => l.endsWith(`\t${t}`))) out.push(`${fmt(kb)}\t${t}`);
  }
  return { out: fromLines(out), err: errs.join("\n"), code: errs.length ? 1 : 0 };
}

const SIMPLE: Record<string, (ctx: Ctx) => string> = {
  whoami: (ctx) => (ctx.asRoot ? "root" : currentUser(ctx.state).name),
  hostname: (ctx) => ctx.state.hostname,
  date: () => "Tue Dec  8 09:41:00 UTC 2026",
  who: (ctx) => {
    const names = [...new Set(ctx.state.sessions.map((x) => x.user))];
    return names.map((n, i) => `${n.padEnd(8)} pts/${i}        2026-12-08 09:00 (10.0.2.2)`).join("\n");
  },
  users: (ctx) => [...new Set(ctx.state.sessions.map((x) => x.user))].join(" "),
  lsb_release: () => "No LSB modules are available.\nDistributor ID:\tUbuntu\nDescription:\tUbuntu 24.04.1 LTS\nRelease:\t24.04\nCodename:\tnoble",
  true: () => "",
};

function cmdUname(argv: string[]): CmdResult {
  if (argv.includes("-a")) return ok("Linux ubuntu-lab 6.8.0-49-generic #49-Ubuntu SMP PREEMPT_DYNAMIC x86_64 x86_64 x86_64 GNU/Linux\n");
  if (argv.includes("-r")) return ok("6.8.0-49-generic\n");
  if (argv.includes("-m")) return ok("x86_64\n");
  return ok("Linux\n");
}

/** Runs one simple command (already expanded). */
function exec(ctx: Ctx, argv: string[], stdin: string | null, tty: boolean): CmdResult {
  const s = ctx.state;
  // VAR=value assignments
  if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(argv[0])) {
    const assigns = argv.filter((a) => /^[A-Za-z_][A-Za-z0-9_]*=/.test(a));
    if (assigns.length === argv.length) {
      for (const a of assigns) {
        const k = a.indexOf("=");
        s.vars[a.slice(0, k)] = a.slice(k + 1);
      }
      return ok();
    }
  }
  const [cmd, ...args] = argv;
  if (args.includes("--help") && MAN[cmd]) return ok(`Usage: ${cmd} [OPTION]... \n${MAN[cmd].split("\n").slice(1).join("\n") || MAN[cmd]}\n`);
  switch (cmd) {
    case "pwd":
      return ok(session(s).cwd + "\n");
    case "cd":
      return cmdCd(ctx, args);
    case "ls":
      return cmdLs(ctx, args, tty);
    case "mkdir":
      return cmdMkdir(ctx, args);
    case "touch":
      return cmdTouch(ctx, args);
    case "rm":
      return cmdRm(ctx, args);
    case "rmdir":
      return cmdRm(ctx, args, true);
    case "cp":
      return cmdCpMv(ctx, args, false);
    case "mv":
      return cmdCpMv(ctx, args, true);
    case "cat":
      return cmdCat(ctx, args, stdin);
    case "less":
    case "more":
      return cmdCat(ctx, args, stdin, cmd);
    case "echo":
      return cmdEcho(args);
    case "head":
      return cmdHeadTail(ctx, args, stdin, false);
    case "tail":
      return cmdHeadTail(ctx, args, stdin, true);
    case "sort":
      return cmdSort(ctx, args, stdin);
    case "uniq":
      return cmdUniq(ctx, args, stdin);
    case "wc":
      return cmdWc(ctx, args, stdin);
    case "grep":
      return cmdGrep(ctx, args, stdin, tty);
    case "find":
      return cmdFind(ctx, args);
    case "cut":
      return cmdCut(ctx, args, stdin);
    case "tr":
      return cmdTr(args, stdin);
    case "chmod":
      return cmdChmod(ctx, args);
    case "chown":
      return cmdChown(ctx, args);
    case "chgrp":
      return cmdChown(ctx, args, true);
    case "id":
      return cmdId(ctx, args);
    case "groups":
      return cmdGroups(ctx, args);
    case "getent":
      return cmdGetent(ctx, args);
    case "useradd":
      return cmdUseradd(ctx, args);
    case "adduser":
      return cmdAdduser(ctx, args);
    case "userdel":
      return cmdUserdel(ctx, args);
    case "deluser":
      return cmdUserdel(ctx, args, true);
    case "groupadd":
    case "addgroup":
      return cmdGroupadd(ctx, args);
    case "groupdel":
    case "delgroup":
      return cmdGroupdel(ctx, args);
    case "usermod":
      return cmdUsermod(ctx, args);
    case "gpasswd":
      return cmdGpasswd(ctx, args);
    case "passwd": {
      const target = args[0];
      if (target && target !== currentUser(s).name && effUid(ctx) !== 0) return fail(`passwd: You may not view or modify password information for ${target}.`);
      return ok(`${effUid(ctx) === 0 ? "" : `Changing password for ${currentUser(s).name}.\nCurrent password: (typed, not shown)\n`}New password: (typed, not shown)\nRetype new password: (typed, not shown)\npasswd: password updated successfully\n`);
    }
    case "sudo":
      return cmdSudo(ctx, args, stdin, tty);
    case "su":
      return cmdSu(ctx, args);
    case "exit":
    case "logout":
      return cmdExit(ctx);
    case "umask":
      return cmdUmask(ctx, args);
    case "man":
    case "info":
      return cmdMan(args);
    case "tree":
      if (!s.packages.includes("tree")) return notInstalled(cmd);
      return cmdTree(ctx, args);
    case "stat":
      return cmdStat(ctx, args);
    case "uname":
      return cmdUname(args);
    case "sleep": {
      const n = args[0];
      if (!n) return fail("sleep: missing operand\nTry 'sleep --help' for more information.");
      if (!/^\d+(\.\d+)?[smhd]?$/.test(n)) return fail(`sleep: invalid time interval '${n}'\nTry 'sleep --help' for more information.`);
      return startProcess(s, argv.join(" "), !!ctx.bg, ctx.nice ?? 0, !!ctx.asRoot);
    }
    case "jobs":
      return cmdJobs(s, args);
    case "fg":
      return cmdFg(s, args);
    case "bg":
      return cmdBg(s, args);
    case "kill":
      return cmdKill(s, args, !!ctx.asRoot);
    case "killall":
    case "pkill":
      return cmdKillall(s, args, !!ctx.asRoot, cmd);
    case "pgrep":
      return cmdPgrep(s, args);
    case "ps":
      return cmdPs(s, args);
    case "pstree":
      return cmdPstree(s, args);
    case "top":
      return cmdTop(s, false);
    case "htop":
      if (!s.packages.includes("htop")) return notInstalled(cmd);
      return cmdTop(s, true);
    case "free":
      return cmdFree(args);
    case "uptime":
      return cmdUptime(s, args);
    case "nproc":
      return ok(`${CORES}\n`);
    case "nice": {
      if (!args.length) return ok(`${ctx.nice ?? 0}\n`);
      const r = parseNice(args);
      if ("error" in r) return fail(r.error, 125);
      let n = r.nice;
      let warn = "";
      if (n < 0 && effUid(ctx) !== 0) {
        warn = "nice: cannot set niceness: Permission denied";
        n = 0;
      }
      if (!r.rest.length) return ok(`${n}\n`);
      const res = exec({ ...ctx, nice: n }, r.rest, stdin, tty);
      return { ...res, err: [warn, res.err].filter(Boolean).join("\n") };
    }
    case "renice":
      return cmdRenice(s, args, !!ctx.asRoot);
    case "apt":
    case "apt-get":
      return cmdApt(s, args, !!ctx.asRoot, cmd);
    case "df":
      return cmdDf(args);
    case "du":
      return cmdDu(ctx, args);
    case "lsblk":
      return cmdLsblk();
    case "nano":
      if (!s.packages.includes("nano")) return notInstalled(cmd);
      return cmdNano(ctx, args);
    case "cowsay":
      if (!s.packages.includes("cowsay")) return notInstalled(cmd);
      return ok(cowsay(args.join(" ")));
    case "export":
      for (const a of args) {
        const k = a.indexOf("=");
        if (k > 0) s.vars[a.slice(0, k)] = a.slice(k + 1);
      }
      return ok();
    case "unset":
      for (const a of args) delete s.vars[a];
      return ok();
    case "env":
    case "printenv": {
      const names = ["HOME", "USER", "LOGNAME", "PWD", "SHELL", "PATH"];
      if (args[0]) return ok(getVar(s, args[0]) ? getVar(s, args[0]) + "\n" : "");
      return ok(fromLines([...names.map((n) => `${n}=${getVar(s, n)}`), ...Object.entries(s.vars).map(([k, v]) => `${k}=${v}`)]));
    }
    case "type":
      if (args[0] && ["cd", "export", "exit", "jobs", "fg", "bg", "kill", "history", "umask", "echo", "pwd", "unset", "type"].includes(args[0])) return ok(`${args[0]} is a shell builtin\n`);
    // falls through
    case "which": {
      const installedBins = s.packages.flatMap((p) => PACKAGES[p]?.bins ?? []);
      const found = args.filter((a) => (BINARIES.includes(a) && (!packageFor(a) || installedBins.includes(a))) || installedBins.includes(a) || a === "passwd");
      const lines = found.map((a) => (cmd === "type" ? `${a} is /usr/bin/${a}` : `/usr/bin/${a}`));
      return { out: fromLines(lines), err: "", code: found.length === args.length ? 0 : 1 };
    }
    case "history":
      return ok(fromLines(s.history.map((h, i) => `${String(i + 1).padStart(5)}  ${h}`)));
    case "false":
      return { out: "", err: "", code: 1 };
    case "clear":
      return ok();
    default:
      if (SIMPLE[cmd]) return ok(SIMPLE[cmd](ctx) + (SIMPLE[cmd](ctx) ? "\n" : ""));
      if (cmd.startsWith("./") || cmd.startsWith("/")) {
        const r = resolve(ctx, cmd);
        if (!r.node) return fail(`bash: ${cmd}: ${ERR_TEXT[r.error ?? "ENOENT"]}`, 127);
        if (r.node.type === "dir") return fail(`bash: ${cmd}: Is a directory`, 126);
        if (!can(s, r.node, X, ctx.asRoot)) return fail(`bash: ${cmd}: Permission denied`, 126);
        if (!can(s, r.node, R, ctx.asRoot)) return fail(`bash: ${cmd}: Permission denied`, 126);
        // Run a script's lines (very small subset: one command per line, comments skipped).
        let out = "";
        for (const l of toLines(r.node.content ?? "")) {
          if (!l.trim() || l.trim().startsWith("#")) continue;
          out += runLine(ctx, l, true).out;
        }
        return ok(out);
      }
      if (packageFor(cmd)) return notInstalled(cmd);
      if (BINARIES.includes(cmd)) return fail(`${cmd}: not available in this practice shell (it works on a real Ubuntu machine)`, 127);
      return fail(`${cmd}: command not found`, 127);
  }
}

/* ------------------------------------------------------------------ */
/* Helpers for the UI and the lab checks                               */
/* ------------------------------------------------------------------ */

export function prompt(s: ShellState): { user: string; host: string; path: string; symbol: "$" | "#" } {
  const u = currentUser(s);
  return { user: u.name, host: s.hostname, path: displayPath(s, session(s).cwd), symbol: u.uid === 0 ? "#" : "$" };
}

export function cwd(s: ShellState) {
  return session(s).cwd;
}

/** Completes the last word of a partial command line. Returns the candidates. */
export function complete(s: ShellState, line: string): string[] {
  const words = line.split(/\s+/);
  const last = words[words.length - 1] ?? "";
  if (words.length === 1) return [...BINARIES, "cd", "export", "exit"].filter((b) => b.startsWith(last)).sort();
  const slash = last.lastIndexOf("/");
  const dirPart = slash >= 0 ? last.slice(0, slash + 1) : "";
  const base = slash >= 0 ? last.slice(slash + 1) : last;
  const expanded = dirPart.startsWith("~") ? currentUser(s).home + dirPart.slice(1) : dirPart;
  const node = lookup(s, expanded.startsWith("/") ? expanded || "/" : `${session(s).cwd}/${expanded}`);
  if (!node || node.type !== "dir") return [];
  return Object.entries(node.children!)
    .filter(([k]) => k.startsWith(base) && (base.startsWith(".") || !k.startsWith(".")))
    .map(([k, n]) => dirPart + k + (n.type === "dir" ? "/" : ""))
    .sort();
}

export function userExists(s: ShellState, name: string) {
  return !!userByName(s, name);
}
export function groupExists(s: ShellState, name: string) {
  return !!groupByName(s, name);
}
export function isMember(s: ShellState, user: string, group: string) {
  const u = userByName(s, user);
  const g = groupByName(s, group);
  return !!u && !!g && dbGroups(s, u).includes(g.gid);
}
export function ownerOf(s: ShellState, path: string) {
  const n = lookup(s, path);
  return n ? { user: uname(s, n.uid), group: gname(s, n.gid) } : null;
}
