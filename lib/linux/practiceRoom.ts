/**
 * The CSM 255 practice room: a concept map of everything the course (slides, study guide and
 * reference guide) asks you to know, and terminal missions whose tasks check themselves.
 *
 * Every concept is practised somewhere: by a mission task, an exam drill (lib/linux/drills.ts) or
 * the shortcut trainer (lib/linux/shortcuts.ts). tests/unit/practiceRoom.test.ts enforces that.
 */
import { LABS, type Lab, type LabTask } from "./labs";
import { cwd, groupExists, isMember, lookup, octal, ownerOf, userExists, type FsNode, type ShellState } from "./shell";

/* ------------------------------------------------------------------ concepts */

export type ConceptGroup =
  | "open-source"
  | "architecture"
  | "syntax-help"
  | "filesystem"
  | "files"
  | "shell"
  | "text"
  | "system-info"
  | "users"
  | "permissions"
  | "processes"
  | "packages"
  | "shortcuts";

export const CONCEPT_GROUPS: { id: ConceptGroup; label: string }[] = [
  { id: "open-source", label: "Open source & the OSD" },
  { id: "architecture", label: "Kernel, shell & terminal" },
  { id: "syntax-help", label: "Command syntax & help" },
  { id: "filesystem", label: "Filesystem hierarchy" },
  { id: "files", label: "Navigation & files" },
  { id: "shell", label: "Wildcards, pipes & variables" },
  { id: "text", label: "Searching & text" },
  { id: "system-info", label: "System information" },
  { id: "users", label: "Users & groups" },
  { id: "permissions", label: "Permissions & ownership" },
  { id: "processes", label: "Processes & jobs" },
  { id: "packages", label: "Packages & disks" },
  { id: "shortcuts", label: "Keyboard shortcuts" },
];

type C = [id: string, label: string];
const group = (g: ConceptGroup, list: C[]) => list.map(([id, label]) => ({ id, label, group: g }));

export const CONCEPTS = [
  ...group("open-source", [
    ["os-software", "Software: a set of instructions"],
    ["os-source-code", "Source code vs executable"],
    ["os-compile", "Compiling and interpreting"],
    ["os-open", "What “open” means"],
    ["os-definition", "Definition of open-source software"],
    ["os-proprietary", "The proprietary model"],
    ["os-licence", "Licence rights, not just visible code"],
    ["os-osi", "The Open Source Initiative (OSI)"],
    ["os-benefits", "Benefits: quality, reliability, flexibility, cost, less lock-in"],
    ["osd-1", "OSD 1: Free redistribution"],
    ["osd-2", "OSD 2: Source code"],
    ["osd-3", "OSD 3: Derived works"],
    ["osd-4", "OSD 4: Integrity of the author's source code"],
    ["osd-5", "OSD 5: No discrimination against persons or groups"],
    ["osd-6", "OSD 6: No discrimination against fields of endeavour"],
    ["osd-7", "OSD 7: Distribution of licence"],
    ["osd-8", "OSD 8: Licence must not be specific to a product"],
    ["osd-9", "OSD 9: Licence must not restrict other software"],
    ["osd-10", "OSD 10: Licence must be technology-neutral"],
    ["os-free-software", "Free software and the four freedoms"],
    ["os-copyleft", "Copyleft vs permissive licences"],
    ["os-history", "GNU, Linux and their history"],
    ["os-distro", "Distributions and Ubuntu"],
  ]),
  ...group("architecture", [
    ["arch-layers", "The four layers (apps, user space, kernel, hardware)"],
    ["arch-kernel", "The kernel: core of the OS"],
    ["arch-kernel-jobs", "Kernel jobs: processes, memory, devices, files, network, security"],
    ["arch-user-space", "User space"],
    ["arch-syscall", "System calls"],
    ["arch-shell", "The shell (Bash) interprets commands"],
    ["arch-terminal", "The terminal is the interface"],
    ["arch-command-flow", "How a command runs, step by step"],
    ["arch-ubuntu", "Ubuntu desktop and server"],
  ]),
  ...group("syntax-help", [
    ["syn-structure", "command [options] [arguments]"],
    ["syn-brackets", "[ ] means optional: don't type them"],
    ["syn-combined", "Combining short options (-la)"],
    ["syn-long", "Long options (--all, --help)"],
    ["syn-case", "Names are case-sensitive"],
    ["help-man", "man pages"],
    ["help-man-keys", "Inside man: q, /word, arrows"],
    ["help-man-sections", "Manual sections 1, 5, 8"],
    ["help-info", "info documentation"],
    ["help-help", "--help usage summaries"],
    ["cmd-type", "type and which"],
    ["cmd-history", "history"],
    ["cmd-clear", "clear"],
  ]),
  ...group("filesystem", [
    ["dir-root", "/ the root directory"],
    ["dir-home", "/home: users' files"],
    ["dir-root-home", "/root: root's home"],
    ["dir-etc", "/etc: configuration"],
    ["dir-var", "/var and /var/log: changing data and logs"],
    ["dir-usr", "/usr and /usr/bin: programs and libraries"],
    ["dir-bin", "/bin and /sbin: commands"],
    ["dir-tmp", "/tmp: temporary files"],
    ["dir-dev", "/dev: devices"],
    ["dir-proc", "/proc and /sys: kernel information"],
    ["dir-boot", "/boot: kernel and boot loader"],
    ["dir-mnt", "/mnt and /media: mount points"],
    ["dir-opt", "/opt: optional software"],
    ["path-symbols", "/ ~ . .. path symbols"],
    ["path-absolute", "Absolute paths"],
    ["path-relative", "Relative paths"],
  ]),
  ...group("files", [
    ["cmd-pwd", "pwd"],
    ["cmd-ls", "ls"],
    ["ls-l", "ls -l (long listing)"],
    ["ls-a", "ls -a (hidden entries)"],
    ["ls-h", "ls -lh (human-readable sizes)"],
    ["ls-d", "ls -ld (the directory itself)"],
    ["ls-t-r", "ls -t and -r (time order, reversed)"],
    ["cmd-cd", "cd DIR"],
    ["cd-root", "cd /"],
    ["cd-home", "cd ~ (or plain cd)"],
    ["cd-parent", "cd .."],
    ["cd-dash", "cd - (previous directory)"],
    ["cmd-mkdir", "mkdir"],
    ["mkdir-p", "mkdir -p (create parents)"],
    ["cmd-touch", "touch"],
    ["cat-create", "cat > file (type, then Ctrl+D)"],
    ["cmd-cat", "cat (display)"],
    ["cat-concat", "cat a b > c (concatenate)"],
    ["cmd-less", "less (q quits)"],
    ["cmd-head", "head -n"],
    ["cmd-tail", "tail -n"],
    ["cmd-nano", "nano (edit, ^O save, ^X exit)"],
    ["cmd-cp", "cp (original stays)"],
    ["cp-r", "cp -r (directories)"],
    ["cp-i", "cp -i / rm -i (ask first)"],
    ["mv-rename", "mv to rename"],
    ["mv-move", "mv to move"],
    ["cmd-rm", "rm (no recycle bin)"],
    ["rm-r", "rm -r (directory and contents)"],
    ["cmd-rmdir", "rmdir (empty directories only)"],
    ["cmd-tree", "tree"],
    ["cmd-wc", "wc -l and -w"],
  ]),
  ...group("shell", [
    ["glob-star", "* wildcard"],
    ["glob-q", "? wildcard"],
    ["glob-class", "[124] and [1-3] classes"],
    ["glob-not", "[!x] negated class"],
    ["glob-brace", "{a,b} and {1..3} brace expansion"],
    ["redir-out", "> (overwrite)"],
    ["redir-append", ">> (append)"],
    ["redir-in", "< (input from a file)"],
    ["redir-err", "2> (errors to a file)"],
    ["redir-null", "2>/dev/null"],
    ["pipe", "| pipes"],
    ["seq-and", "&& (only on success)"],
    ["seq-or", "|| (only on failure)"],
    ["seq-semicolon", "; (always)"],
    ["exit-status", "$? exit status"],
    ["var-set", "VAR=value"],
    ["var-use", "$VAR"],
    ["var-export", "export"],
    ["var-env", "env, HOME, USER, PATH"],
    ["quotes", "Single vs double quotes"],
    ["cmd-subst", "$(command) substitution"],
    ["hist-bang", "!! (repeat last command)"],
  ]),
  ...group("text", [
    ["cmd-grep", "grep PATTERN FILE"],
    ["grep-i", "grep -i (ignore case)"],
    ["grep-v", "grep -v (invert)"],
    ["grep-c", "grep -c (count)"],
    ["grep-n", "grep -n (line numbers)"],
    ["grep-w", "grep -w (whole words)"],
    ["grep-r", "grep -r (recursive)"],
    ["cmd-find", "find PATH -name"],
    ["find-type", "find -type f / -type d"],
    ["find-time-size", "find -mtime / -size"],
    ["find-perm", "find -perm"],
    ["cmd-sort", "sort"],
    ["sort-n", "sort -n (numeric)"],
    ["sort-r", "sort -r (reverse)"],
    ["sort-u", "sort -u (unique)"],
    ["sort-k", "sort -t, -k (by field)"],
    ["cmd-uniq", "uniq (sort first!)"],
    ["uniq-c", "uniq -c (count)"],
    ["cmd-cut", "cut -d -f"],
    ["cmd-tr", "tr"],
  ]),
  ...group("system-info", [
    ["cmd-whoami", "whoami"],
    ["cmd-id", "id"],
    ["cmd-hostname", "hostname"],
    ["cmd-uname", "uname -a / -r"],
    ["cmd-lsb", "lsb_release -a and /etc/os-release"],
    ["cmd-date", "date"],
    ["cmd-who", "who and users"],
  ]),
  ...group("users", [
    ["user-root", "root: UID 0, the superuser"],
    ["user-regular", "Ordinary users: UID 1000 and up"],
    ["user-system", "System accounts (UID 1–999)"],
    ["user-lowercase", "User names are lower case"],
    ["grp-primary", "Primary group"],
    ["grp-secondary", "Secondary (supplementary) groups"],
    ["cmd-adduser", "adduser: home, group and password"],
    ["cmd-useradd", "useradd: low level, no home by default"],
    ["useradd-m-s", "useradd -m -s"],
    ["cmd-passwd", "passwd"],
    ["usermod-aG", "usermod -aG (append to a group)"],
    ["usermod-G-danger", "usermod -G without -a replaces groups"],
    ["usermod-s", "usermod -s (change shell)"],
    ["cmd-userdel", "userdel / deluser (-r, --remove-home)"],
    ["cmd-groupadd", "groupadd"],
    ["cmd-groupdel", "groupdel"],
    ["cmd-gpasswd", "gpasswd -a / -d"],
    ["cmd-groups", "groups and id USER"],
    ["getent", "getent passwd / group"],
    ["file-passwd", "/etc/passwd and its 7 fields"],
    ["file-shadow", "/etc/shadow (hashes, root only)"],
    ["file-group", "/etc/group"],
    ["file-gshadow", "/etc/gshadow"],
    ["cmd-su", "su - USER and exit"],
    ["cmd-sudo", "sudo COMMAND"],
    ["sudo-l-i", "sudo -l and sudo -i"],
    ["sudo-why", "Why sudo instead of root"],
    ["new-login", "New groups need a new login"],
  ]),
  ...group("permissions", [
    ["perm-ls", "Reading -rwxr-xr--"],
    ["perm-classes", "Owner, group, others (u g o a)"],
    ["perm-file", "r w x on a file"],
    ["perm-dir", "r w x on a directory"],
    ["perm-values", "r=4 w=2 x=1"],
    ["chmod-octal", "chmod 754 / 644 / 600 / 700 / 755"],
    ["chmod-plus-minus", "chmod u+x, g+w, o-r"],
    ["chmod-equals", "chmod u=rw,g=r,o="],
    ["chmod-R", "chmod -R"],
    ["cmd-chown", "chown USER file"],
    ["chown-group", "chown USER:GROUP file"],
    ["chown-R", "chown -R / chgrp -R"],
    ["cmd-chgrp", "chgrp"],
    ["exec-script", "Running ./script needs x"],
    ["special-suid", "SUID (4000, s in owner x)"],
    ["special-sgid", "SGID (2000, group inheritance)"],
    ["special-sticky", "Sticky bit (1000, /tmp)"],
    ["mode-2770", "2770 = drwxrws---"],
    ["cmd-umask", "umask (0022, 0002)"],
    ["least-privilege", "Least privilege"],
  ]),
  ...group("processes", [
    ["proc-def", "Program vs process"],
    ["proc-pid", "PID, PPID and $$"],
    ["proc-states", "States R S D T Z"],
    ["cmd-ps", "ps"],
    ["ps-aux", "ps aux"],
    ["ps-ef", "ps -ef"],
    ["ps-eo", "ps -eo pid,ppid,user,stat,%cpu,%mem,comm"],
    ["ps-p", "ps -p PID"],
    ["ps-tree", "pstree -p / ps -ef --forest"],
    ["ps-sort", "Sorting by CPU or memory"],
    ["cmd-pgrep", "pgrep"],
    ["cmd-top", "top and htop"],
    ["job-bg", "COMMAND & (background)"],
    ["cmd-jobs", "jobs"],
    ["job-ctrl-z", "Ctrl+Z (suspend)"],
    ["cmd-bg", "bg %N"],
    ["cmd-fg", "fg %N"],
    ["job-ctrl-c", "Ctrl+C (SIGINT)"],
    ["kill-term", "kill / kill -TERM (15)"],
    ["kill-kill", "kill -KILL / -9"],
    ["kill-stop-cont", "kill -STOP / -CONT"],
    ["kill-jobspec", "kill %N"],
    ["kill-l", "kill -l (list signals)"],
    ["kill-sequence", "Safe termination sequence"],
    ["cmd-killall", "killall / pkill"],
    ["zombie", "Zombies and their parents"],
    ["cmd-nice", "nice and renice"],
    ["cmd-free", "free -h"],
    ["cmd-uptime", "uptime and load average"],
  ]),
  ...group("packages", [
    ["apt-update", "sudo apt update"],
    ["apt-install", "sudo apt install"],
    ["apt-remove", "apt remove / purge"],
    ["apt-search", "apt search / show / list"],
    ["apt-upgrade", "sudo apt upgrade"],
    ["cmd-df", "df -h"],
    ["cmd-du", "du -sh"],
    ["cmd-lsblk", "lsblk"],
  ]),
  ...group("shortcuts", [
    ["key-tab", "Tab completion (and Tab Tab)"],
    ["key-history", "↑ / ↓ history"],
    ["key-ctrl-r", "Ctrl+R history search"],
    ["key-line-edit", "Ctrl+A / Ctrl+E / Ctrl+U / Ctrl+K"],
    ["key-ctrl-l", "Ctrl+L clear"],
    ["key-ctrl-d", "Ctrl+D end of input"],
    ["key-terminal-open", "Ctrl+Alt+T open a terminal"],
    ["key-copy-paste", "Ctrl+Shift+C / Ctrl+Shift+V in the terminal"],
    ["key-terminal-tabs", "Terminal tabs and windows"],
    ["key-desktop", "Desktop shortcuts (Super, Alt+Tab, Super+L…)"],
    ["key-windows", "Window shortcuts (maximise, tile, close)"],
    ["key-nano", "nano keys (^O, ^X, ^K, ^U, ^W, ^G)"],
    ["key-less", "less and man keys (q, /, n, space)"],
  ]),
];

export type Concept = (typeof CONCEPTS)[number];
export const CONCEPT_BY_ID = new Map(CONCEPTS.map((c) => [c.id, c]));

/* ------------------------------------------------------------------ check helpers */

type Cmd = { name: string; args: string[]; sudo: boolean; line: string };

/** Every simple command in the history, split at pipes and ; && || &, with sudo and nice removed. */
export function commands(s: ShellState): Cmd[] {
  const out: Cmd[] = [];
  for (const line of s.history) {
    for (const part of line.split(/\s*(?:\|\||&&|\||;|&(?!>))\s*/)) {
      const words = (part.match(/"[^"]*"|'[^']*'|\S+/g) ?? []).map((w) => w.replace(/^["']|["']$/g, ""));
      let sudo = false;
      while (words.length) {
        if (words[0] === "sudo") {
          sudo = true;
          words.shift();
        } else if (words[0] === "nice" && words[1] === "-n") words.splice(0, 3);
        else break;
      }
      if (words.length) out.push({ name: words[0], args: words.slice(1), sudo, line: part });
    }
  }
  return out;
}

const shortFlags = (c: Cmd) => new Set(c.args.filter((a) => /^-[A-Za-z0-9]+$/.test(a)).flatMap((a) => [...a.slice(1)]));

/** Was `name` run with all of these short option letters (in any grouping), and does `test` pass? */
export function used(s: ShellState, name: string | string[], letters = "", test?: (c: Cmd) => boolean): boolean {
  const names = Array.isArray(name) ? name : [name];
  return commands(s).some((c) => names.includes(c.name) && [...letters].every((l) => shortFlags(c).has(l)) && (!test || test(c)));
}
const ran = (s: ShellState, re: RegExp) => s.history.some((h) => re.test(h));
const arg = (re: RegExp) => (c: Cmd) => c.args.some((a) => re.test(a));
const exists = (s: ShellState, path: string, type?: "file" | "dir") => {
  const n = lookup(s, path);
  return !!n && (!type || n.type === type);
};
const modeIs = (s: ShellState, path: string, mode: string) => {
  const n = lookup(s, path);
  return !!n && octal(n.mode, mode.length) === mode;
};
const gone = (s: ShellState, pid: number) => !s.procs.some((p) => p.pid === pid);
const key = (s: ShellState, k: string) => (s.keys ?? []).includes(k);
const event = (s: ShellState, e: string) => (s.events ?? []).some((x) => x === e || x.startsWith(e));
const HOME = "/home/student";

/** Finds files or directories called `name` anywhere under the student's home. */
function findUnder(s: ShellState, name: string, start = HOME): string[] {
  const hits: string[] = [];
  const walk = (n: FsNode | undefined, path: string) => {
    if (!n || n.type !== "dir") return;
    for (const [k, c] of Object.entries(n.children ?? {})) {
      const p = `${path}/${k}`;
      if (k === name) hits.push(p);
      walk(c, p);
    }
  };
  walk(lookup(s, start), start);
  return hits;
}

const t = (text: string, hint: string, concepts: string[], check: LabTask["check"]): LabTask => ({ text, hint, concepts, check });

/* ------------------------------------------------------------------ missions */

export type Mission = Lab & { id: string; week: string; summary: string; tasks: LabTask[] };

export const MISSIONS: Mission[] = [
  {
    id: "system-check",
    week: "Week 1",
    title: "System check-in",
    summary: "Identify the machine, the release, the kernel and yourself.",
    intro: "Every admin task starts by checking where you are and who you are.",
    suggestions: ["whoami", "id", "hostname", "uname -a", "uname -r", "lsb_release -a", "cat /etc/os-release", "date", "who"],
    tasks: [
      t("Print your user name", "whoami", ["cmd-whoami"], (s) => used(s, "whoami")),
      t("Show your UID, primary group and every group you belong to", "id", ["cmd-id", "user-regular", "grp-primary", "grp-secondary"], (s) => used(s, "id")),
      t("Print the machine's host name", "hostname", ["cmd-hostname"], (s) => used(s, "hostname")),
      t("Show all system information in one line", "uname -a", ["cmd-uname"], (s) => used(s, "uname", "a")),
      t("Show only the kernel release", "uname -r", ["cmd-uname", "arch-kernel"], (s) => used(s, "uname", "r")),
      t("Show the Ubuntu release with lsb_release", "lsb_release -a", ["cmd-lsb", "os-distro"], (s) => used(s, "lsb_release")),
      t("Read the release file in /etc", "cat /etc/os-release", ["cmd-lsb", "dir-etc"], (s) => used(s, ["cat", "less"], "", arg(/os-release/))),
      t("Print the date and time", "date", ["cmd-date"], (s) => used(s, "date")),
      t("List who is logged in (who or users)", "who", ["cmd-who"], (s) => used(s, ["who", "users"])),
    ],
  },
  {
    id: "help",
    week: "Week 2",
    title: "Getting help",
    summary: "man, info, --help, long and combined options, type, which and history.",
    suggestions: ["man ls", "man 5 passwd", "info coreutils", "mkdir --help", "ls --all", "ls -la", "type cd", "which ls", "history", "clear"],
    tasks: [
      t("Open the manual page for ls", "man ls  (in a real terminal: q quits, /word searches)", ["help-man", "help-man-keys"], (s) => used(s, "man", "", arg(/^ls$/))),
      t("Open a section 5 page: the format of /etc/passwd", "man 5 passwd", ["help-man-sections", "file-passwd"], (s) => used(s, "man", "", (c) => c.args.includes("5"))),
      t("Read the Info documentation for coreutils", "info coreutils", ["help-info"], (s) => used(s, "info")),
      t("Show the short usage summary of mkdir", "mkdir --help", ["help-help", "syn-long"], (s) => used(s, "mkdir", "", arg(/^--help$/))),
      t("List hidden files with a long option", "ls --all", ["syn-long", "ls-a"], (s) => used(s, "ls", "", arg(/^--all$/))),
      t("Combine two short options in one word", "ls -la", ["syn-combined", "syn-structure"], (s) => used(s, "ls", "", arg(/^-[a-zA-Z]{2,}$/))),
      t("Ask the shell what cd is", "type cd  (it's a shell builtin)", ["cmd-type"], (s) => used(s, "type")),
      t("Find where the ls program lives", "which ls", ["cmd-type", "dir-usr"], (s) => used(s, "which")),
      t("Show your command history", "history", ["cmd-history"], (s) => used(s, "history")),
      t("Try LS in capitals and see it fail, then clear the screen", "LS, then clear (or Ctrl+L)", ["syn-case", "cmd-clear"], (s) => used(s, "LS") && (used(s, "clear") || key(s, "Ctrl+L"))),
    ],
  },
  {
    id: "navigation",
    week: "Week 2",
    title: "Find your way around",
    summary: "pwd, ls and its options, cd in every form, and the main directories.",
    suggestions: ["pwd", "ls", "ls -l", "ls -a", "ls -lh", "cd /", "ls /etc/ssh", "ls /var/log", "ls /usr/bin", "cd ..", "cd -", "cd ~", "tree"],
    tasks: [
      t("Print your working directory", "pwd", ["cmd-pwd"], (s) => used(s, "pwd")),
      t("List your home directory", "ls", ["cmd-ls"], (s) => used(s, "ls")),
      t("Show a long listing", "ls -l", ["ls-l", "perm-ls"], (s) => used(s, "ls", "l")),
      t("Show hidden entries too", "ls -a", ["ls-a"], (s) => used(s, "ls", "a")),
      t("Show sizes in human-readable form", "ls -lh", ["ls-h"], (s) => used(s, "ls", "lh")),
      t("Go to the root directory", "cd /", ["cd-root", "dir-root", "cmd-cd"], (s) => used(s, "cd", "", (c) => c.args[0] === "/")),
      t("List the SSH configuration directory", "ls /etc/ssh", ["dir-etc"], (s) => used(s, "ls", "", arg(/ssh/))),
      t("List the log files", "ls /var/log", ["dir-var"], (s) => used(s, "ls", "", arg(/var\/log|^log$/))),
      t("List the programs in /usr/bin", "ls /usr/bin", ["dir-usr", "dir-bin"], (s) => used(s, "ls", "", arg(/usr\/bin|^bin$/))),
      t("Go up one level with cd ..", "cd ..", ["cd-parent", "path-symbols"], (s) => used(s, "cd", "", (c) => c.args[0] === ".." || c.args[0] === "../")),
      t("Jump back to the previous directory", "cd -", ["cd-dash"], (s) => used(s, "cd", "", (c) => c.args[0] === "-")),
      t("Return home with cd ~ (or plain cd) and prove it", "cd ~ then pwd", ["cd-home", "dir-home", "path-symbols"], (s) => cwd(s) === HOME && used(s, "cd", "", (c) => !c.args.length || c.args[0] === "~")),
      t("Look at a directory itself, not its contents", "ls -ld /tmp", ["ls-d"], (s) => used(s, "ls", "ld")),
      t("Sort a listing by time, then reverse it", "ls -lt, then ls -ltr", ["ls-t-r"], (s) => used(s, "ls", "t") && used(s, "ls", "tr")),
      t("Draw your home directory as a tree", "tree ~", ["cmd-tree"], (s) => used(s, "tree")),
      t("Read notes.txt by its absolute path, then by a relative path", "cat /home/student/Documents/notes.txt, then cat Documents/notes.txt", ["path-absolute", "path-relative"], (s) =>
        used(s, "cat", "", arg(/^\/home\/student\/Documents\/notes\.txt$/)) && used(s, "cat", "", arg(/^(\.\/)?(Documents\/)?notes\.txt$/))
      ),
    ],
  },
  {
    id: "files",
    week: "Week 2",
    title: "Files and folders",
    summary: "mkdir, touch, cat >, nano, cp, mv, rm, rmdir and the options that matter.",
    suggestions: ["mkdir ubuntu-lab", "cd ubuntu-lab", "cat > notes.txt", "nano notes.txt", "mkdir backup", "cp notes.txt backup/", "mv notes.txt lesson-notes.txt", "rm -i temporary.txt"],
    tasks: [
      t("Create the directory ubuntu-lab", "mkdir ubuntu-lab", ["cmd-mkdir"], (s) => exists(s, `${HOME}/ubuntu-lab`, "dir")),
      t("Create projects/2026/notes in one command", "mkdir -p projects/2026/notes", ["mkdir-p"], (s) => used(s, "mkdir", "p") && findUnder(s, "notes").some((p) => p.endsWith("2026/notes"))),
      t("Create an empty file with touch", "touch empty.txt", ["cmd-touch"], (s) => used(s, "touch")),
      t("Type two lines into notes.txt with cat >, finishing with Ctrl+D", "cat > notes.txt, type, Enter, then Ctrl+D", ["cat-create", "key-ctrl-d", "redir-out"], (s) => ran(s, /^cat\s*>\s*\S+/) && key(s, "Ctrl+D")),
      t("Display notes.txt", "cat notes.txt", ["cmd-cat"], (s) => used(s, "cat", "", (c) => c.args.length === 1 && !c.args[0].startsWith("/etc"))),
      t("Page through a file with less", "less notes.txt  (q quits in a real terminal)", ["cmd-less", "key-less"], (s) => used(s, ["less", "more"])),
      t("Open a file in nano, change it and save with Ctrl+O, then exit with Ctrl+X", "nano notes.txt", ["cmd-nano", "key-nano"], (s) => event(s, "save:")),
      t("Show only the first line of a file", "head -n 1 notes.txt", ["cmd-head"], (s) => used(s, "head", "n")),
      t("Show only the last line of a file", "tail -n 1 notes.txt", ["cmd-tail"], (s) => used(s, "tail", "n")),
      t("Copy a file into a backup directory", "mkdir backup; cp notes.txt backup/", ["cmd-cp"], (s) => used(s, "cp", "", (c) => /backup\/?$/.test(c.args[c.args.length - 1] ?? ""))),
      t("Copy a whole directory", "cp -r ubuntu-lab ubuntu-lab-copy", ["cp-r"], (s) => used(s, "cp", "r")),
      t("Copy over an existing file, asking first", "cp -i notes.txt backup/notes.txt", ["cp-i"], (s) => used(s, ["cp", "rm", "mv"], "i")),
      t("Rename a file", "mv notes.txt lesson-notes.txt", ["mv-rename"], (s) => findUnder(s, "lesson-notes.txt").length > 0 || used(s, "mv", "", (c) => c.args.length === 2 && !c.args[1].includes("/"))),
      t("Move a file into another directory", "mv lesson-notes.txt backup/", ["mv-move"], (s) => used(s, "mv", "", (c) => (c.args[c.args.length - 1] ?? "").endsWith("/"))),
      t("Join two files into a third", "cat notes.txt empty.txt > both.txt", ["cat-concat"], (s) => ran(s, /cat\s+\S+\s+\S+.*>\s*\S+/)),
      t("Count the lines and words in a file", "wc -l both.txt, then wc -w both.txt", ["cmd-wc"], (s) => used(s, "wc", "l") && used(s, "wc", "w")),
      t("Delete a file", "rm empty.txt", ["cmd-rm"], (s) => used(s, "rm")),
      t("Remove an empty directory with rmdir", "mkdir old; rmdir old", ["cmd-rmdir"], (s) => used(s, "rmdir") && !findUnder(s, "old").length),
      t("Delete a directory and everything in it", "rm -r ubuntu-lab-copy", ["rm-r"], (s) => used(s, "rm", "r")),
    ],
  },
  {
    id: "redirection",
    week: "Week 3",
    title: "Wildcards, pipes and redirection",
    summary: "* ? [ ] { }, > >> < 2> /dev/null, pipes, && || ; and $?.",
    cwd: `${HOME}/data`,
    suggestions: ["ls", "ls *.txt", "ls report?.txt", "ls chap0[124]", "ls [!r]*", "echo week{1..3}", "ls > files.txt", "date >> files.txt", "sort < fruits.txt", "cat fruits.txt | sort"],
    tasks: [
      t("List every .txt file", "ls *.txt", ["glob-star"], (s) => used(s, "ls", "", arg(/\*/))),
      t("List report1.txt and report2.txt but not report10.txt", "ls report?.txt", ["glob-q"], (s) => used(s, "ls", "", arg(/\?/))),
      t("List chap01, chap02 and chap04 but not chap03", "ls chap0[124]", ["glob-class"], (s) => used(s, "ls", "", arg(/\[[^!]/))),
      t("List the names that do NOT start with r", "ls [!r]*", ["glob-not"], (s) => used(s, "ls", "", arg(/\[!/))),
      t("Generate names with brace expansion", "echo week{1..3}  or  mkdir -p project/{src,docs}", ["glob-brace"], (s) => ran(s, /\{[^}]*(,|\.\.)[^}]*\}/)),
      t("Save a listing into files.txt (overwrite)", "ls > files.txt", ["redir-out"], (s) => ran(s, /(^|[^>2&])>\s*[^>&\s]/)),
      t("Add the date to the end of files.txt", "date >> files.txt", ["redir-append"], (s) => ran(s, />>/)),
      t("Feed a file to sort with <", "sort < fruits.txt", ["redir-in"], (s) => ran(s, /<\s*\S/)),
      t("Send an error message into err.txt", "ls /nothing 2> err.txt", ["redir-err"], (s) => ran(s, /2>\s*(?!\/dev\/null)\S/)),
      t("Throw error messages away", "find / -name passwd 2>/dev/null", ["redir-null"], (s) => ran(s, /2>\s*\/dev\/null/)),
      t("Pipe one command into another", "cat fruits.txt | sort", ["pipe"], (s) => ran(s, /[^|]\|[^|]/)),
      t("Run a second command only if the first succeeds", "mkdir demo && cd demo", ["seq-and"], (s) => ran(s, /&&/)),
      t("Run a second command only if the first fails", 'cd /nowhere || echo "no such directory"', ["seq-or"], (s) => ran(s, /\|\|/)),
      t("Run two commands one after the other with ;", "date; whoami", ["seq-semicolon"], (s) => ran(s, /;/)),
      t("Show the exit status of a failed command", "ls /nothing; echo $?", ["exit-status"], (s) => ran(s, /\$\?/)),
    ],
  },
  {
    id: "text",
    week: "Week 3",
    title: "Text detective",
    summary: "grep and its options, find, sort, uniq, cut and tr on a student list and a web log.",
    cwd: `${HOME}/data`,
    suggestions: ["head -n 3 students.csv", "grep Mathematics students.csv", "grep -c 403 access.log", "sort -n numbers.txt", "sort fruits.txt | uniq -c", "cut -d, -f2 students.csv"],
    tasks: [
      t("Show the Mathematics students", "grep Mathematics students.csv", ["cmd-grep"], (s) => used(s, "grep")),
      t("Find 'computer science' whatever its case", 'grep -i "computer science" students.csv', ["grep-i"], (s) => used(s, "grep", "i")),
      t("Show the log lines that are NOT status 200", "grep -v 200 access.log", ["grep-v"], (s) => used(s, "grep", "v")),
      t("Count the refused (403) requests", "grep -c 403 access.log", ["grep-c"], (s) => used(s, "grep", "c")),
      t("Show line numbers for mango", "grep -n mango fruits.txt", ["grep-n"], (s) => used(s, "grep", "n")),
      t("Match GET as a whole word only", "grep -w GET access.log", ["grep-w"], (s) => used(s, "grep", "w")),
      t("Search every file below a directory", "grep -r Week .", ["grep-r"], (s) => used(s, "grep", "r") || used(s, "grep", "R")),
      t("Combine options: ignore case AND number the lines", 'grep -in "esi" students.csv', ["grep-i", "grep-n", "syn-combined"], (s) => used(s, "grep", "in")),
      t("Find every .txt file under your home", 'find ~ -name "*.txt"', ["cmd-find"], (s) => used(s, "find", "", arg(/^-i?name$/))),
      t("Find only directories", "find ~ -type d", ["find-type"], (s) => used(s, "find", "", (c) => c.args.includes("-type"))),
      t("Find files changed in the last day, or bigger than a size", "find ~ -mtime -1   or   find /var/log -size +1k", ["find-time-size"], (s) => used(s, "find", "", arg(/^-(mtime|mmin|size)$/))),
      t("Sort the fruit alphabetically", "sort fruits.txt", ["cmd-sort"], (s) => used(s, "sort")),
      t("Sort the numbers as numbers", "sort -n numbers.txt", ["sort-n"], (s) => used(s, "sort", "n")),
      t("Sort in reverse", "sort -r fruits.txt  (or sort -rn numbers.txt)", ["sort-r"], (s) => used(s, "sort", "r")),
      t("Sort and drop duplicates in one go", "sort -u fruits.txt", ["sort-u"], (s) => used(s, "sort", "u")),
      t("Sort the students by score (field 4)", "sort -t, -k4 -n students.csv", ["sort-k"], (s) => used(s, "sort", "", (c) => c.args.some((a) => /^-k|^-t/.test(a)))),
      t("Remove duplicates with uniq after sorting", "sort fruits.txt | uniq", ["cmd-uniq"], (s) => ran(s, /sort[^|]*\|\s*uniq/)),
      t("Count how many of each fruit there are", "sort fruits.txt | uniq -c", ["uniq-c"], (s) => used(s, "uniq", "c")),
      t("Print only the names column", "cut -d, -f2 students.csv", ["cmd-cut"], (s) => used(s, "cut")),
      t("Shout the fruit list in capitals", "cat fruits.txt | tr a-z A-Z", ["cmd-tr"], (s) => used(s, "tr")),
      t("Show the biggest number with sort and tail", "sort -n numbers.txt | tail -n 1", ["cmd-tail", "pipe"], (s) => ran(s, /sort[^|]*\|\s*(tail|head)/)),
    ],
  },
  {
    id: "variables",
    week: "Week 3",
    title: "Variables and substitution",
    summary: "VAR=value, $VAR, export, env, quotes, $(command), $$ and !!.",
    suggestions: ['COURSE="CSM 255"', "echo $COURSE", "export COURSE", "env", "echo $HOME $USER", "echo '$HOME'", "mkdir backup-$(date +%Y%m%d)", "echo $$"],
    tasks: [
      t('Store "CSM 255" in a variable called COURSE', 'COURSE="CSM 255"   (no spaces around =)', ["var-set"], (s) => !!s.vars.COURSE),
      t("Print the variable", "echo $COURSE", ["var-use"], (s) => ran(s, /echo .*\$\{?COURSE/)),
      t("Export it so child programs see it", "export COURSE", ["var-export"], (s) => used(s, "export")),
      t("List the environment", "env  (or printenv)", ["var-env"], (s) => used(s, ["env", "printenv"])),
      t("Print your home directory and user name from variables", "echo $HOME $USER", ["var-env"], (s) => ran(s, /\$(HOME|USER|PATH|SHELL)/)),
      t("See single quotes stop expansion", "echo '$HOME'  then  echo \"$HOME\"", ["quotes"], (s) => ran(s, /'\$[A-Z]/) && ran(s, /"[^"]*\$[A-Z]/)),
      t("Create a dated directory with command substitution", "mkdir backup-$(date +%Y%m%d)", ["cmd-subst"], (s) => ran(s, /\$\(/)),
      t("Print the PID of your shell", "echo $$", ["proc-pid"], (s) => ran(s, /\$\$/)),
      t("Repeat a command with !! (try cat /etc/shadow, then sudo !!)", "cat /etc/shadow, then sudo !!", ["hist-bang", "cmd-sudo"], (s) => event(s, "bang")),
    ],
  },
  {
    id: "accounts",
    week: "Week 4",
    title: "Accounts: adduser vs useradd",
    summary: "Create, inspect, change and delete users and groups, and read the account files.",
    suggestions: ["sudo adduser Berlin", "sudo adduser berlin", "ls /home", "sudo useradd peter", "sudo useradd -m -s /bin/bash ama", "sudo groupadd developers", "sudo usermod -aG developers berlin", "groups berlin"],
    tasks: [
      t("Try to add the user Berlin (with a capital), read the error, then add berlin", "sudo adduser Berlin, then sudo adduser berlin", ["cmd-adduser", "user-lowercase", "cmd-sudo"], (s) => used(s, "adduser", "", arg(/^[A-Z]/)) && userExists(s, "berlin")),
      t("Confirm adduser made a home directory and look at the account record", "ls /home; getent passwd berlin", ["getent", "dir-home"], (s) => used(s, "getent", "", (c) => c.args[0] === "passwd")),
      t("Create peter with plain useradd and notice: no home directory", "sudo useradd peter; ls /home", ["cmd-useradd"], (s) => userExists(s, "peter") && !exists(s, "/home/peter")),
      t("Create ama with useradd, a home (-m) and Bash as her shell (-s)", "sudo useradd -m -s /bin/bash ama", ["useradd-m-s"], (s) => exists(s, "/home/ama", "dir") && s.users.some((u) => u.name === "ama" && u.shell === "/bin/bash")),
      t("Give peter a password", "sudo passwd peter", ["cmd-passwd"], (s) => used(s, "passwd", "", arg(/^peter$/))),
      t("Create the group developers", "sudo groupadd developers", ["cmd-groupadd"], (s) => groupExists(s, "developers")),
      t("Add berlin to developers without removing her other groups", "sudo usermod -aG developers berlin", ["usermod-aG", "grp-secondary"], (s) => isMember(s, "berlin", "developers") && used(s, "usermod", "a")),
      t("Check berlin's groups", "groups berlin  (or id berlin)", ["cmd-groups", "grp-primary"], (s) => used(s, ["groups", "id"], "", arg(/^berlin$/))),
      t("List the members of developers", "getent group developers", ["getent", "file-group"], (s) => used(s, "getent", "", (c) => c.args[0] === "group")),
      t("Add ama to developers with gpasswd, then remove her again", "sudo gpasswd -a ama developers; sudo gpasswd -d ama developers", ["cmd-gpasswd"], (s) => used(s, "gpasswd", "a") && used(s, "gpasswd", "d")),
      t("Change peter's login shell", "sudo usermod -s /bin/sh peter", ["usermod-s"], (s) => used(s, "usermod", "s")),
      t("Read the last lines of /etc/passwd", "tail -n 3 /etc/passwd", ["file-passwd", "user-system"], (s) => used(s, ["tail", "cat", "less", "grep"], "", arg(/\/etc\/passwd/))),
      t("Try to read /etc/shadow, then read it with sudo", "cat /etc/shadow; sudo cat /etc/shadow", ["file-shadow", "cmd-sudo"], (s) => commands(s).some((c) => c.sudo && c.args.some((a) => a === "/etc/shadow"))),
      t("Read /etc/gshadow (root only)", "sudo cat /etc/gshadow", ["file-gshadow"], (s) => ran(s, /gshadow/)),
      t("Become berlin with su -, check who you are, then exit", "su - berlin; whoami; exit", ["cmd-su", "new-login"], (s) => used(s, "su", "", arg(/^berlin$/)) && used(s, ["exit", "logout"])),
      t("List what you may do with sudo, then open and leave a root shell", "sudo -l; sudo -i; whoami; exit", ["sudo-l-i", "user-root"], (s) => ran(s, /sudo\s+-l/) && ran(s, /sudo\s+-i/)),
      t("Delete peter (no home to remove) and ama with her home", "sudo userdel peter; sudo deluser --remove-home ama  (or userdel -r)", ["cmd-userdel"], (s) => used(s, ["userdel", "deluser"]) && !userExists(s, "peter") && !userExists(s, "ama") && !exists(s, "/home/ama") && commands(s).some((c) => c.name === "useradd")),
      t("Delete the group developers", "sudo groupdel developers", ["cmd-groupdel"], (s) => used(s, ["groupdel", "delgroup"]) && !groupExists(s, "developers")),
    ],
  },
  {
    id: "permissions",
    week: "Week 4",
    title: "Permissions and ownership",
    summary: "chmod in octal and symbolic form, chown, chgrp, -R, umask and execute permission.",
    setup: [
      "groupadd network_students",
      "useradd -m student1",
      "usermod -aG network_students student1",
      'echo "echo It runs" > /home/student/script.sh',
      "touch /home/student/report.txt /home/student/confidential.txt /home/student/notes.txt /home/student/assignment.txt",
      "mkdir -p /home/student/project/docs",
      "touch /home/student/project/docs/plan.txt",
      "chown -R student:student /home/student/script.sh /home/student/report.txt /home/student/confidential.txt /home/student/notes.txt /home/student/assignment.txt /home/student/project",
    ],
    suggestions: ["ls -l", "chmod 754 script.sh", "chmod 600 confidential.txt", "chmod u+x script.sh", "chmod g+w report.txt", "sudo chown student1 report.txt", "umask"],
    tasks: [
      t("Read the permissions of your files", "ls -l", ["perm-ls", "perm-classes"], (s) => used(s, "ls", "l")),
      t("Try ./script.sh, then give it rwxr-xr-- in octal and run it", "./script.sh; chmod 754 script.sh; ./script.sh", ["chmod-octal", "exec-script", "perm-values", "perm-file"], (s) => modeIs(s, `${HOME}/script.sh`, "754") && ran(s, /\.\/script\.sh/)),
      t("Make confidential.txt readable and writable by you only", "chmod 600 confidential.txt", ["chmod-octal", "least-privilege"], (s) => modeIs(s, `${HOME}/confidential.txt`, "600")),
      t("Set report.txt to rw-r--r--", "chmod 644 report.txt", ["chmod-octal"], (s) => used(s, "chmod", "", arg(/^644$/))),
      t("Add write for the group on report.txt with symbolic mode", "chmod g+w report.txt", ["chmod-plus-minus"], (s) => used(s, "chmod", "", arg(/^[ugoa]*\+/))),
      t("Remove read for others with symbolic mode", "chmod o-r notes.txt", ["chmod-plus-minus"], (s) => used(s, "chmod", "", arg(/^[ugoa]*-[rwx]/))),
      t("Set notes.txt to exactly rw-r----- with =", "chmod u=rw,g=r,o= notes.txt", ["chmod-equals"], (s) => used(s, "chmod", "", arg(/=/)) && modeIs(s, `${HOME}/notes.txt`, "640")),
      t("Apply 750 to project and everything in it", "chmod -R 750 project", ["chmod-R"], (s) => used(s, "chmod", "R") && modeIs(s, `${HOME}/project/docs`, "750")),
      t("Look at the project directory itself", "ls -ld project", ["ls-d"], (s) => used(s, "ls", "ld")),
      t("Try chown without sudo, then make student1 the owner of report.txt", "chown student1 report.txt; sudo chown student1 report.txt", ["cmd-chown", "cmd-sudo"], (s) => ownerOf(s, `${HOME}/report.txt`)?.user === "student1"),
      t("Give assignment.txt to student1 and the group network_students in one command", "sudo chown student1:network_students assignment.txt", ["chown-group"], (s) => {
        const o = ownerOf(s, `${HOME}/assignment.txt`);
        return o?.user === "student1" && o.group === "network_students";
      }),
      t("Change only the group of confidential.txt", "sudo chgrp network_students confidential.txt", ["cmd-chgrp"], (s) => ownerOf(s, `${HOME}/confidential.txt`)?.group === "network_students"),
      t("Change the group of project and everything inside", "sudo chgrp -R network_students project", ["chown-R"], (s) => ownerOf(s, `${HOME}/project/docs/plan.txt`)?.group === "network_students"),
      t("Show your umask, set it to 0002 and create a file to see the effect", "umask; umask 0002; touch shared.txt; ls -l shared.txt", ["cmd-umask"], (s) => s.umask === 0o002 && used(s, "umask", "", (c) => !c.args.length)),
      t("Take execute away from a directory and try to cd into it", "mkdir locked; chmod u-x locked; cd locked", ["perm-dir"], (s) => used(s, "cd", "", arg(/locked/)) && used(s, "chmod", "", arg(/-x|^[0-6][0-7][0-7]$/))),
    ],
  },
  {
    id: "special",
    week: "Week 4",
    title: "Special permissions",
    summary: "SUID, SGID and the sticky bit: spot them, set them and see their effect.",
    setup: ["groupadd network_students", "usermod -aG network_students student", "mkdir /shared", "chmod 777 /shared"],
    suggestions: ["ls -l /usr/bin/passwd", "ls -ld /tmp", "mkdir /shared/team", "sudo chgrp network_students /shared/team", "chmod 2770 /shared/team", "touch /shared/team/a.txt", "ls -l /shared/team"],
    tasks: [
      t("Spot the SUID bit on passwd", "ls -l /usr/bin/passwd  (look for the s)", ["special-suid"], (s) => used(s, "ls", "l", arg(/passwd|sudo|\/su$/))),
      t("Spot the sticky bit on /tmp", "ls -ld /tmp  (look for the t)", ["special-sticky", "dir-tmp"], (s) => used(s, "ls", "d", arg(/^\/tmp\/?$/))),
      t("Make /shared/team, give it the group network_students and mode 2770", "mkdir /shared/team; sudo chgrp network_students /shared/team; chmod 2770 /shared/team", ["mode-2770", "special-sgid"], (s) => modeIs(s, "/shared/team", "2770") && ownerOf(s, "/shared/team")?.group === "network_students"),
      t("Create a file inside it and see it inherit the group", "touch /shared/team/a.txt; ls -l /shared/team", ["special-sgid"], (s) => {
        const d = lookup(s, "/shared/team");
        return !!d && Object.keys(d.children ?? {}).some((k) => ownerOf(s, `/shared/team/${k}`)?.group === "network_students");
      }),
      t("Add the sticky bit to /shared/team with symbolic mode", "chmod +t /shared/team", ["special-sticky"], (s) => used(s, "chmod", "", arg(/^[ugoa]*\+t$/)) && !!((lookup(s, "/shared/team")?.mode ?? 0) & 0o1000)),
      t("Set the SGID bit symbolically on another directory", "mkdir /shared/docs; chmod g+s /shared/docs", ["special-sgid"], (s) => used(s, "chmod", "", arg(/g\+s/))),
      t("Set SUID on a program you own (then remove it: it's risky)", "touch tool; chmod u+s tool; ls -l tool; chmod u-s tool", ["special-suid"], (s) => used(s, "chmod", "", arg(/u\+s|^4[0-7]{3}$/))),
      t("List every SUID program in /usr/bin", "find /usr/bin -perm -4000", ["find-perm", "special-suid"], (s) => used(s, "find", "", arg(/^-perm$/))),
    ],
  },
  {
    ...LABS["users-lab"],
    id: "lesson4-lab",
    week: "Week 4",
    title: "Lesson 4 lab: shared project folder",
    summary: "The full slide lab: users, groups, a 2770 folder, a private file and access tests.",
    tasks: (LABS["users-lab"].tasks ?? []).map((task, i) => ({
      ...task,
      concepts: [
        ["cmd-adduser"],
        ["cmd-groupadd"],
        ["usermod-aG"],
        ["mode-2770", "special-sgid", "chown-group"],
        ["chmod-octal", "chown-group"],
        ["cmd-su", "new-login", "perm-file"],
        ["perm-dir", "special-sgid"],
      ][i] ?? [],
    })),
  },
  {
    ...LABS["cyber-challenge"],
    id: "cyber-challenge",
    week: "Week 4",
    title: "Independent challenge: cybersecurity_students",
    summary: "Repeat the lab on your own and prove an outsider is refused.",
    tasks: (LABS["cyber-challenge"].tasks ?? []).map((task, i) => ({
      ...task,
      concepts: [["cmd-groupadd"], ["cmd-adduser", "usermod-aG"], ["cmd-chgrp"], ["mode-2770"], ["chmod-octal"], ["special-sgid"], ["cmd-su", "least-privilege"]][i] ?? [],
    })),
  },
  {
    id: "processes",
    week: "Week 5",
    title: "Processes, jobs and signals",
    summary: "ps in every form, top, a runaway process, a stubborn one, a zombie, job control and priorities.",
    suggestions: ["ps", "ps aux", "ps -ef", "ps -eo pid,ppid,user,stat,%cpu,%mem,comm", "pstree -p", "top", "ps aux --sort=-%cpu", "pgrep backup", "sleep 300 &", "jobs"],
    tasks: [
      t("List the processes in your terminal", "ps", ["cmd-ps", "proc-def"], (s) => used(s, "ps", "", (c) => !c.args.length)),
      t("List every process, BSD style, with %CPU and %MEM", "ps aux", ["ps-aux"], (s) => used(s, "ps", "", arg(/^aux$/))),
      t("List every process with its parent PID", "ps -ef", ["ps-ef", "proc-pid"], (s) => used(s, "ps", "ef")),
      t("Choose your own columns", "ps -eo pid,ppid,user,stat,%cpu,%mem,comm", ["ps-eo", "proc-states"], (s) => used(s, "ps", "o")),
      t("Show the process tree", "pstree -p   (or ps -ef --forest)", ["ps-tree"], (s) => used(s, "pstree") || used(s, "ps", "", arg(/--forest/))),
      t("Open top (a snapshot here)", "top", ["cmd-top"], (s) => used(s, ["top", "htop"])),
      t("Find the process using the most CPU", "ps aux --sort=-%cpu | head -n 3", ["ps-sort"], (s) => used(s, "ps", "", arg(/sort/))),
      t("Stop that runaway process politely (SIGTERM)", "kill 1520   (or kill -TERM 1520)", ["kill-term"], (s) => gone(s, 1520) && used(s, ["kill", "pkill", "killall"], "", (c) => !c.args.some((a) => /^-(9|KILL|SIGKILL)$/i.test(a)))),
      t("Find backup-sync's PID with pgrep", "pgrep backup", ["cmd-pgrep"], (s) => used(s, "pgrep")),
      t("backup-sync ignores SIGTERM: send TERM, confirm with ps -p, then use SIGKILL", "kill -TERM 1544; ps -p 1544; kill -KILL 1544", ["kill-kill", "kill-sequence", "ps-p"], (s) => gone(s, 1544) && used(s, "ps", "p") && used(s, "kill", "", arg(/^-(9|KILL|SIGKILL)$/i))),
      t("Find the zombie (STAT Z) and get rid of it by ending its parent", "ps -eo pid,ppid,stat,comm | grep Z; kill 1470", ["zombie", "proc-states", "proc-pid"], (s) => gone(s, 1491)),
      t("Start sleep 300 in the background", "sleep 300 &", ["job-bg"], (s) => ran(s, /sleep\s+\d+\s*&/)),
      t("List your jobs", "jobs", ["cmd-jobs"], (s) => used(s, "jobs")),
      t("Start sleep 600 in the foreground and suspend it with Ctrl+Z", "sleep 600, then Ctrl+Z", ["job-ctrl-z", "proc-states"], (s) => key(s, "Ctrl+Z") || s.procs.some((p) => p.job !== undefined && p.stat === "T")),
      t("Resume the stopped job in the background", "bg %2", ["cmd-bg"], (s) => used(s, "bg")),
      t("Bring a job to the foreground, then interrupt it with Ctrl+C", "fg %1, then Ctrl+C", ["cmd-fg", "job-ctrl-c"], (s) => used(s, "fg") && key(s, "Ctrl+C")),
      t("Pause a job with SIGSTOP and continue it with SIGCONT", "sleep 900 &; kill -STOP %1; jobs; kill -CONT %1", ["kill-stop-cont"], (s) => used(s, "kill", "", arg(/^-(STOP|19|SIGSTOP)$/i)) && used(s, "kill", "", arg(/^-(CONT|18|SIGCONT)$/i))),
      t("End a job by its job number", "kill %1", ["kill-jobspec"], (s) => used(s, "kill", "", arg(/^%/))),
      t("List the signal names and numbers", "kill -l", ["kill-l"], (s) => used(s, "kill", "l")),
      t("Start a low-priority job, then lower it further", "nice -n 10 sleep 500 &; renice -n 15 -p PID", ["cmd-nice"], (s) => ran(s, /nice\s+-n/) && used(s, "renice")),
      t("End every sleep at once by name", "killall sleep", ["cmd-killall"], (s) => used(s, ["killall", "pkill"])),
      t("Check memory, uptime and load, and the number of CPUs", "free -h; uptime; nproc", ["cmd-free", "cmd-uptime"], (s) => used(s, "free", "h") && used(s, "uptime") && used(s, "nproc")),
    ],
  },
  {
    id: "packages",
    week: "Weeks 7–8",
    title: "Software and storage",
    summary: "apt with and without sudo, installing, removing and searching, and disk usage.",
    suggestions: ["apt update", "sudo apt update", "apt search htop", "sudo apt install htop", "htop", "apt list --installed", "df -h", "du -sh data", "lsblk"],
    tasks: [
      t("Run apt update without sudo (it fails), then with sudo", "apt update; sudo apt update", ["apt-update", "cmd-sudo", "sudo-why"], (s) => !!s.aptUpdated && commands(s).some((c) => c.name === "apt" && !c.sudo)),
      t("Search for a package and read its details", "apt search htop; apt show htop", ["apt-search"], (s) => used(s, ["apt", "apt-get"], "", (c) => c.args[0] === "search" || c.args[0] === "show")),
      t("Run htop before installing it, then install it and run it", "htop; sudo apt install htop; htop", ["apt-install", "cmd-top"], (s) => s.packages.includes("htop") && used(s, "htop")),
      t("Install tree (it's already there) and read the message", "sudo apt install tree", ["apt-install"], (s) => used(s, "apt", "", (c) => c.args.includes("install") && c.args.includes("tree"))),
      t("List the installed packages", "apt list --installed", ["apt-search"], (s) => used(s, "apt", "", arg(/--installed/))),
      t("Install cowsay, try it, then remove it", 'sudo apt install cowsay; cowsay "Hello"; sudo apt remove cowsay', ["apt-remove"], (s) => used(s, "cowsay") && !s.packages.includes("cowsay")),
      t("Upgrade the installed packages", "sudo apt upgrade", ["apt-upgrade"], (s) => used(s, ["apt", "apt-get"], "", (c) => c.sudo && /upgrade/.test(c.args[0] ?? ""))),
      t("Show free disk space in human units", "df -h", ["cmd-df"], (s) => used(s, "df", "h")),
      t("Show the total size of your data folder", "du -sh data", ["cmd-du"], (s) => used(s, "du", "s")),
      t("List the disks and partitions", "lsblk", ["cmd-lsblk", "dir-dev"], (s) => used(s, "lsblk")),
    ],
  },
  {
    id: "keyboard",
    week: "Any week",
    title: "Keyboard skills in the terminal",
    summary: "Tab, ↑, Ctrl+R, Ctrl+A/E/U/K, Ctrl+L, Ctrl+C, Ctrl+D and sudo !!.",
    suggestions: ["cat Doc", "ls D", "whoami", "cat /etc/shadow", "cat > keys.txt"],
    tasks: [
      t("Type cat Doc and press Tab to complete the path", "cat Doc  then Tab", ["key-tab"], (s) => key(s, "Tab")),
      t("Type ls D and press Tab twice to see the choices", "ls D  then Tab Tab", ["key-tab"], (s) => key(s, "Tab Tab")),
      t("Run a command, then press ↑ to bring it back", "whoami, then ↑", ["key-history"], (s) => key(s, "Up")),
      t("Search your history with Ctrl+R", "Ctrl+R, then type part of an old command, Enter", ["key-ctrl-r"], (s) => key(s, "Ctrl+R")),
      t("Jump to the start of the line (Ctrl+A) and the end (Ctrl+E)", "type something, Ctrl+A, Ctrl+E", ["key-line-edit"], (s) => key(s, "Ctrl+A") && key(s, "Ctrl+E")),
      t("Cut the text before the cursor with Ctrl+U", "type something, Ctrl+U", ["key-line-edit"], (s) => key(s, "Ctrl+U") || key(s, "Ctrl+K")),
      t("Clear the screen with Ctrl+L", "Ctrl+L", ["key-ctrl-l"], (s) => key(s, "Ctrl+L")),
      t("Abandon a half-typed line with Ctrl+C", "type something, Ctrl+C", ["job-ctrl-c"], (s) => key(s, "Ctrl+C")),
      t("Run cat /etc/shadow, then fix it with sudo !!", "cat /etc/shadow, then sudo !!", ["hist-bang"], (s) => event(s, "bang") && commands(s).some((c) => c.sudo && c.args.includes("/etc/shadow"))),
      t("End keyboard input with Ctrl+D", "cat > keys.txt, type a line, Ctrl+D", ["key-ctrl-d"], (s) => key(s, "Ctrl+D")),
    ],
  },
];

export const MISSION_BY_ID = new Map(MISSIONS.map((m) => [m.id, m]));
