import { describe, expect, it } from "vitest";
import { createShell, lookup, run, saveFile, signalForeground, type ShellState } from "@/lib/linux/shell";

function sh(state: ShellState, ...lines: string[]) {
  let s = state;
  let text = "";
  for (const l of lines) {
    const r = run(s, l);
    s = r.state;
    text = r.lines.map((segs) => segs.map((x) => x.t).join("")).join("\n");
  }
  return { s, text };
}

describe("processes and job control", () => {
  it("starts background jobs and lists them", () => {
    const r = sh(createShell(), "sleep 300 &", "sleep 600 &", "jobs");
    expect(r.text).toBe("[1]-  Running                 sleep 300 &\n[2]+  Running                 sleep 600 &");
    expect(sh(createShell(), "sleep 300 &").text).toBe("[1] 1601");
  });

  it("holds the terminal for a foreground job until Ctrl+Z, then bg and fg move it", () => {
    const r = run(createShell(), "sleep 120");
    expect(r.foreground).toEqual({ pid: 1601, cmd: "sleep 120", seconds: 120 });
    const z = signalForeground(r.state, "TSTP");
    expect(z.lines.map((l) => l[0].t)).toEqual(["^Z", "[1]+  Stopped                 sleep 120"]);
    expect(sh(z.state, "ps -o pid,stat,comm -p 1601").text).toBe("    PID STAT COMMAND\n   1601 T    sleep");
    let s = sh(z.state, "bg %1").s;
    expect(sh(s, "jobs").text).toBe("[1]+  Running                 sleep 120 &");
    const f = run(s, "fg %1");
    expect(f.foreground?.pid).toBe(1601);
    s = signalForeground(f.state, "INT").state;
    expect(sh(s, "jobs").text).toBe("");
  });

  it("follows the safe kill sequence: TERM first, KILL only if needed", () => {
    let s = createShell();
    expect(sh(s, "pgrep backup").text).toBe("1544");
    s = sh(s, "kill -TERM 1544").s;
    expect(sh(s, "ps -p 1544").text).toContain("1544");
    s = sh(s, "kill -KILL 1544").s;
    const r = sh(s, "ps -p 1544");
    expect(r.text).toBe("    PID TTY          TIME CMD");
    expect(r.s.lastStatus).toBe(1);
  });

  it("refuses to signal other users' processes and reaps zombies via the parent", () => {
    const s = createShell();
    expect(sh(s, "kill 812").text).toBe("bash: kill: (812) - Operation not permitted");
    expect(sh(s, "kill -9 1491", "ps -p 1491 -o stat").text).toBe("STAT\nZ");
    expect(sh(s, "kill 1470", "ps -p 1491").s.procs.some((p) => p.pid === 1491)).toBe(false);
  });

  it("reports processes with ps aux, ps -ef, sorting and pstree", () => {
    const s = createShell();
    expect(sh(s, "ps aux --sort=-%cpu | head -n 2").text).toMatch(/^USER +PID %CPU[\s\S]*\nstudent +1520 97\.3/);
    expect(sh(s, "ps -ef | grep cron").text).toContain("root         640       1");
    expect(sh(s, "ps").text).toBe("    PID TTY          TIME CMD\n   1203 pts/0    00:00:00 bash\n   1601 pts/0    00:00:00 ps");
    expect(sh(s, "pstree -p").text).toMatch(/^systemd\(1\)─┬─/);
    expect(sh(s, "top").text).toContain("1 zombie");
    expect(sh(s, "echo $$").text).toBe("1203");
  });

  it("only lets root raise priority", () => {
    let s = sh(createShell(), "nice -n 10 sleep 500 &").s;
    expect(sh(s, "ps -o pid,ni,comm -p 1601").text).toBe("    PID  NI COMMAND\n   1601  10 sleep");
    expect(sh(s, "renice -n 5 -p 1601").text).toBe("renice: failed to set priority for 1601 (process ID): Permission denied");
    s = sh(s, "sudo renice -n -5 -p 1601").s;
    expect(sh(s, "ps -o ni -p 1601").text).toBe(" NI\n -5");
  });
});

describe("packages, nano and resources", () => {
  it("needs sudo for apt and adds commands on install", () => {
    const s = createShell();
    expect(sh(s, "apt update").text).toContain("Permission denied");
    expect(sh(s, "htop").text).toBe("Command 'htop' not found, but can be installed with:\n\nsudo apt install htop");
    const r = sh(s, "sudo apt update", "sudo apt install htop", "which htop");
    expect(r.text).toBe("/usr/bin/htop");
    expect(sh(s, "sudo apt install tree").text).toContain("tree is already the newest version");
    expect(sh(s, "sudo apt install nosuchpkg").text).toContain("E: Unable to locate package nosuchpkg");
  });

  it("opens nano and saves with the user's permissions", () => {
    const r = run(createShell(), "nano Documents/notes.txt");
    expect(r.edit?.path).toBe("/home/student/Documents/notes.txt");
    expect(r.edit?.note).toBe("[ Read 3 lines ]");
    const saved = saveFile(r.state, r.edit!.path, "edited\n", r.edit!.asRoot);
    expect(saved.error).toBeNull();
    expect(lookup(saved.state, "/home/student/Documents/notes.txt")?.content).toBe("edited\n");
    const denied = run(createShell(), "nano /etc/hosts");
    expect(saveFile(denied.state, denied.edit!.path, "x\n", denied.edit!.asRoot).error).toBe("/etc/hosts: Permission denied");
    const root = run(createShell(), "sudo nano /etc/hosts");
    expect(saveFile(root.state, root.edit!.path, "x\n", root.edit!.asRoot).error).toBeNull();
  });

  it("reports memory, uptime, disks and repeats commands with !!", () => {
    const s = createShell();
    expect(sh(s, "free -h").text).toContain("Mem:           3.8Gi");
    expect(sh(s, "uptime").text).toContain("load average: 1.02");
    expect(sh(s, "nproc").text).toBe("2");
    expect(sh(s, "df -h /").text).toContain("/dev/sda2        25G");
    expect(sh(s, "du -sh data").text).toBe("48K\tdata");
    expect(sh(s, "du -sh /root").text).toContain("du: cannot read directory '/root': Permission denied");
    const r = sh(s, "whoami", "!!");
    expect(r.text).toBe("whoami\nstudent");
    expect(sh(s, "man 5 passwd").text).toContain("PASSWD(5)");
    expect(sh(s, "info coreutils").text).toContain("GNU core utilities");
  });

  it("runs other commands in the background and reports Done", () => {
    expect(sh(createShell(), "ls Documents &").text).toBe("[1] 1601\nnotes.txt\n[1]+  Done                    ls Documents");
  });
});
