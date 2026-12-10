import { describe, expect, it } from "vitest";
import { CONCEPTS, MISSIONS, commands, used } from "@/lib/linux/practiceRoom";
import { createShell, run, saveFile, signalForeground, type ShellState } from "@/lib/linux/shell";

/**
 * A worked solution for every mission. Lines run in the practice shell; "^Z" and "^C" signal the
 * foreground job, "@save PATH" saves a file as nano would, and "cat > F" lines get keyboard input.
 */
const SOLUTIONS: Record<string, { lines: string[]; keys?: string[] }> = {
  "system-check": { lines: ["whoami", "id", "hostname", "uname -a", "uname -r", "lsb_release -a", "cat /etc/os-release", "date", "who"] },
  help: { lines: ["man ls", "man 5 passwd", "info coreutils", "mkdir --help", "ls --all", "ls -la", "type cd", "which ls", "history", "LS", "clear"] },
  navigation: {
    lines: ["pwd", "ls", "ls -l", "ls -a", "ls -lh", "cd /", "ls /etc/ssh", "ls /var/log", "ls /usr/bin", "cd ..", "cd -", "cd ~", "ls -ld /tmp", "ls -lt", "ls -ltr", "tree ~", "cat /home/student/Documents/notes.txt", "cat Documents/notes.txt"],
  },
  files: {
    keys: ["Ctrl+D"],
    lines: [
      "mkdir ubuntu-lab",
      "mkdir -p projects/2026/notes",
      "touch empty.txt",
      "cat > notes.txt",
      "cat notes.txt",
      "less notes.txt",
      "@save /home/student/notes.txt",
      "head -n 1 notes.txt",
      "tail -n 1 notes.txt",
      "mkdir backup",
      "cp notes.txt backup/",
      "cp -r ubuntu-lab ubuntu-lab-copy",
      "cp -i notes.txt backup/notes.txt",
      "mv notes.txt lesson-notes.txt",
      "mv lesson-notes.txt backup/",
      "cat backup/notes.txt empty.txt > both.txt",
      "wc -l both.txt",
      "wc -w both.txt",
      "rm empty.txt",
      "mkdir old",
      "rmdir old",
      "rm -r ubuntu-lab-copy",
    ],
  },
  redirection: {
    lines: ["ls *.txt", "ls report?.txt", "ls chap0[124]", "ls [!r]*", "echo week{1..3}", "ls > files.txt", "date >> files.txt", "sort < fruits.txt", "ls /nothing 2> err.txt", "find / -name passwd 2>/dev/null", "cat fruits.txt | sort", "mkdir demo && cd demo", 'cd /nowhere || echo "no such directory"', "date; whoami", "ls /nothing; echo $?"],
  },
  text: {
    lines: ["grep Mathematics students.csv", 'grep -i "computer science" students.csv', "grep -v 200 access.log", "grep -c 403 access.log", "grep -n mango fruits.txt", "grep -w GET access.log", "grep -r Week .", 'grep -in "esi" students.csv', 'find ~ -name "*.txt"', "find ~ -type d", "find ~ -mtime -1", "sort fruits.txt", "sort -n numbers.txt", "sort -r fruits.txt", "sort -u fruits.txt", "sort -t, -k4 -n students.csv", "sort fruits.txt | uniq", "sort fruits.txt | uniq -c", "cut -d, -f2 students.csv", "cat fruits.txt | tr a-z A-Z", "sort -n numbers.txt | tail -n 1"],
  },
  variables: { lines: ['COURSE="CSM 255"', "echo $COURSE", "export COURSE", "env", "echo $HOME $USER", "echo '$HOME'", 'echo "$HOME"', "mkdir backup-$(date +%Y%m%d)", "echo $$", "cat /etc/shadow", "sudo !!"] },
  accounts: {
    lines: [
      "sudo adduser Berlin",
      "sudo adduser berlin",
      "ls /home",
      "getent passwd berlin",
      "sudo useradd peter",
      "ls /home",
      "sudo useradd -m -s /bin/bash ama",
      "sudo passwd peter",
      "sudo groupadd developers",
      "sudo usermod -aG developers berlin",
      "groups berlin",
      "getent group developers",
      "sudo gpasswd -a ama developers",
      "sudo gpasswd -d ama developers",
      "sudo usermod -s /bin/sh peter",
      "tail -n 3 /etc/passwd",
      "cat /etc/shadow",
      "sudo cat /etc/shadow",
      "sudo cat /etc/gshadow",
      "su - berlin",
      "whoami",
      "exit",
      "sudo -l",
      "sudo -i",
      "whoami",
      "exit",
      "sudo userdel peter",
      "sudo deluser --remove-home ama",
      "sudo groupdel developers",
    ],
  },
  permissions: {
    lines: ["ls -l", "./script.sh", "chmod 754 script.sh", "./script.sh", "chmod 600 confidential.txt", "chmod 644 report.txt", "chmod g+w report.txt", "chmod o-r notes.txt", "chmod u=rw,g=r,o= notes.txt", "chmod -R 750 project", "ls -ld project", "chown student1 report.txt", "sudo chown student1 report.txt", "sudo chown student1:network_students assignment.txt", "sudo chgrp network_students confidential.txt", "sudo chgrp -R network_students project", "umask", "umask 0002", "touch shared.txt", "mkdir locked", "chmod u-x locked", "cd locked"],
  },
  special: {
    lines: ["ls -l /usr/bin/passwd", "ls -ld /tmp", "mkdir /shared/team", "sudo chgrp network_students /shared/team", "chmod 2770 /shared/team", "touch /shared/team/a.txt", "ls -l /shared/team", "chmod +t /shared/team", "mkdir /shared/docs", "chmod g+s /shared/docs", "touch tool", "chmod u+s tool", "chmod u-s tool", "find /usr/bin -perm -4000"],
  },
  "lesson4-lab": {
    lines: [
      "sudo adduser student1",
      "sudo adduser student2",
      "sudo adduser lecturer1",
      "sudo groupadd network_students",
      "sudo groupadd network_staff",
      "sudo usermod -aG network_students student1",
      "sudo usermod -aG network_students student2",
      "sudo usermod -aG network_staff lecturer1",
      "sudo mkdir -p /shared/network_project",
      "sudo chown root:network_students /shared/network_project",
      "sudo chmod 2770 /shared/network_project",
      "sudo touch /shared/network_project/private_notes.txt",
      "sudo chown student1:network_students /shared/network_project/private_notes.txt",
      "sudo chmod 600 /shared/network_project/private_notes.txt",
      "su - student2",
      "cat /shared/network_project/private_notes.txt",
      "cd /shared/network_project",
      "touch student2_work.txt",
      "exit",
    ],
  },
  "cyber-challenge": {
    lines: [
      "sudo groupadd cybersecurity_students",
      "sudo adduser cyber1",
      "sudo adduser cyber2",
      "sudo usermod -aG cybersecurity_students cyber1",
      "sudo usermod -aG cybersecurity_students cyber2",
      "sudo mkdir -p /shared/cybersecurity",
      "sudo chgrp cybersecurity_students /shared/cybersecurity",
      "sudo chmod 2770 /shared/cybersecurity",
      "sudo touch /shared/cybersecurity/security_report.txt",
      "sudo chmod 640 /shared/cybersecurity/security_report.txt",
      "sudo adduser outsider",
      "su - outsider",
      "cat /shared/cybersecurity/security_report.txt",
      "exit",
    ],
  },
  processes: {
    keys: ["Ctrl+C"],
    lines: [
      "ps",
      "ps aux",
      "ps -ef",
      "ps -eo pid,ppid,user,stat,%cpu,%mem,comm",
      "pstree -p",
      "top",
      "ps aux --sort=-%cpu | head -n 3",
      "kill 1520",
      "pgrep backup",
      "kill -TERM 1544",
      "ps -p 1544",
      "kill -KILL 1544",
      "kill 1470",
      "sleep 300 &",
      "jobs",
      "sleep 600",
      "^Z",
      "bg %2",
      "fg %1",
      "^C",
      "sleep 900 &",
      "kill -STOP %2",
      "kill -CONT %2",
      "kill %2",
      "kill -l",
      "nice -n 10 sleep 500 &",
      "renice -n 15 -p 1605",
      "killall sleep",
      "free -h",
      "uptime",
      "nproc",
    ],
  },
  packages: {
    lines: ["apt update", "sudo apt update", "apt search htop", "apt show htop", "htop", "sudo apt install htop", "htop", "sudo apt install tree", "apt list --installed", "sudo apt install cowsay", 'cowsay "Hello"', "sudo apt remove cowsay", "sudo apt upgrade", "df -h", "du -sh data", "lsblk"],
  },
  keyboard: {
    keys: ["Tab", "Tab Tab", "Up", "Ctrl+R", "Ctrl+A", "Ctrl+E", "Ctrl+U", "Ctrl+L", "Ctrl+C", "Ctrl+D"],
    lines: ["whoami", "cat /etc/shadow", "sudo !!"],
  },
};

function play(id: string): { state: ShellState; done: boolean[] } {
  const m = MISSIONS.find((x) => x.id === id)!;
  const sol = SOLUTIONS[id];
  let s = createShell({ user: m.user, cwd: m.cwd, setup: m.setup });
  const done = m.tasks.map(() => false);
  const tick = () => m.tasks.forEach((task, i) => (done[i] ||= task.check({ ...s, keys: sol.keys ?? [] })));
  for (const line of sol.lines) {
    if (line === "^Z" || line === "^C") s = signalForeground(s, line === "^Z" ? "TSTP" : "INT").state;
    else if (line.startsWith("@save ")) s = saveFile(s, line.slice(6), "edited in nano\n", false).state;
    else s = run(s, line, { stdin: /^cat\s*>/.test(line) ? "first line\nsecond line\n" : undefined }).state;
    tick();
  }
  return { state: s, done };
}

describe("practice room missions", () => {
  it("has a worked solution for every mission", () => {
    expect(Object.keys(SOLUTIONS).sort()).toEqual(MISSIONS.map((m) => m.id).sort());
  });

  for (const m of MISSIONS) {
    it(`${m.id}: every task can be completed`, () => {
      const { done } = play(m.id);
      const missing = m.tasks.filter((_, i) => !done[i]).map((t) => t.text);
      expect(missing).toEqual([]);
    });
  }

  it("does not tick tasks before anything is typed", () => {
    for (const m of MISSIONS) {
      const s = createShell({ user: m.user, cwd: m.cwd, setup: m.setup });
      const early = m.tasks.filter((t) => t.check({ ...s, keys: [] })).map((t) => t.text);
      expect(early, m.id).toEqual([]);
    }
  });

  it("only uses concept ids that exist", () => {
    const ids = new Set(CONCEPTS.map((c) => c.id));
    for (const m of MISSIONS) for (const t of m.tasks) for (const c of t.concepts ?? []) expect(ids.has(c), `${m.id}: ${c}`).toBe(true);
    expect(ids.size).toBe(CONCEPTS.length);
  });

  it("reads options however they are grouped", () => {
    const s = { ...createShell(), history: ["sudo ls -l -a /tmp | grep x", "grep -in foo bar"] };
    expect(used(s, "ls", "la")).toBe(true);
    expect(used(s, "grep", "in")).toBe(true);
    expect(used(s, "grep", "v")).toBe(false);
    expect(commands(s).find((c) => c.name === "ls")?.sudo).toBe(true);
  });
});

import { DRILLS, isDrillCorrect, normaliseAnswer } from "@/lib/linux/drills";
import { SHORTCUTS, comboFromEvent, normaliseCombo } from "@/lib/linux/shortcuts";
import { SOURCES, coveredConcepts, EMPTY_PROGRESS } from "@/lib/linux/roomCoverage";

describe("exam drills", () => {
  it("are well formed, with unique ids and known concepts", () => {
    const ids = new Set(CONCEPTS.map((c) => c.id));
    expect(DRILLS.length).toBeGreaterThanOrEqual(100);
    expect(new Set(DRILLS.map((d) => d.id)).size).toBe(DRILLS.length);
    for (const d of DRILLS) {
      expect(!!d.options !== !!d.answers, d.id).toBe(true);
      if (d.options) {
        expect(d.correct, d.id).toBeGreaterThanOrEqual(0);
        expect(d.correct!, d.id).toBeLessThan(d.options.length);
        expect(new Set(d.options).size, d.id).toBe(d.options.length);
      } else {
        expect(d.prompt, d.id).toContain("____");
        expect(d.answers!.length, d.id).toBeGreaterThan(0);
      }
      expect(d.concepts.length, d.id).toBeGreaterThan(0);
      for (const c of d.concepts) expect(ids.has(c), `${d.id}: ${c}`).toBe(true);
    }
  });

  it("includes the exam guide's adduser vs useradd question with answer B", () => {
    const d = DRILLS.find((x) => x.prompt.includes("account called Peter"))!;
    expect(d.options![d.correct!]).toBe("sudo adduser Peter");
  });

  it("marks blanks leniently on case, spacing and a trailing full stop", () => {
    const d = DRILLS.find((x) => x.answers?.includes("redistribution"))!;
    expect(isDrillCorrect(d, " Redistribution. ")).toBe(true);
    expect(isDrillCorrect(d, "distribution")).toBe(false);
    expect(isDrillCorrect(d, "")).toBe(false);
    expect(normaliseAnswer("2>  /dev/null")).toBe("2> /dev/null");
  });
});

describe("shortcut trainer", () => {
  it("normalises combos", () => {
    expect(normaliseCombo("alt + ctrl + t")).toBe("Ctrl+Alt+T");
    expect(normaliseCombo("win+l")).toBe("Super+L");
    expect(normaliseCombo("ctrl+shift+pagedown")).toBe("Ctrl+Shift+PageDown");
    expect(normaliseCombo("f11")).toBe("F11");
    expect(normaliseCombo("q")).toBe("Q");
    expect(comboFromEvent({ key: "c", ctrlKey: true, shiftKey: true, altKey: false, metaKey: false })).toBe("Ctrl+Shift+C");
    expect(comboFromEvent({ key: "Control", ctrlKey: true, shiftKey: false, altKey: false, metaKey: false })).toBeNull();
    expect(comboFromEvent({ key: "ArrowUp", ctrlKey: false, shiftKey: false, altKey: false, metaKey: true })).toBe("Super+Up");
  });

  it("lists every shortcut in canonical form, once per area", () => {
    for (const s of SHORTCUTS) expect(normaliseCombo(s.combo)).toBe(s.combo);
    const keys = SHORTCUTS.map((s) => `${s.area}:${s.combo}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe("coverage map", () => {
  it("gives every concept somewhere to practise it", () => {
    const orphans = CONCEPTS.filter((c) => !SOURCES.get(c.id)?.length).map((c) => c.id);
    expect(orphans).toEqual([]);
  });

  it("covers every concept once all missions, drills and shortcuts are done", () => {
    const all = {
      missions: Object.fromEntries(MISSIONS.map((m) => [m.id, m.tasks.map(() => true)])),
      drills: Object.fromEntries(DRILLS.map((d) => [d.id, true])),
      keys: Object.fromEntries(SHORTCUTS.map((s) => [`${s.area}:${s.combo}`, true])),
    };
    expect(coveredConcepts(EMPTY_PROGRESS).size).toBe(0);
    expect(coveredConcepts(all).size).toBe(CONCEPTS.length);
  });
});
