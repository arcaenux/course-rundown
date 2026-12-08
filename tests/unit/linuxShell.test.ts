import { describe, expect, it } from "vitest";
import { applyChmod, braceExpand, createShell, isMember, lookup, octal, ownerOf, permString, prompt, run, type ShellState } from "@/lib/linux/shell";

/** Runs several lines; returns the final state and the text of the last line's output. */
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

describe("navigation and files", () => {
  it("starts in the home directory and moves around", () => {
    const s0 = createShell();
    expect(prompt(s0)).toMatchObject({ user: "student", path: "~", symbol: "$" });
    expect(sh(s0, "pwd").text).toBe("/home/student");
    expect(sh(s0, "cd /etc", "pwd").text).toBe("/etc");
    expect(sh(s0, "cd /etc", "cd -").text).toBe("/home/student");
    expect(sh(s0, "cd /var/log", "cd ..", "pwd").text).toBe("/var");
    expect(sh(s0, "cd nowhere").text).toBe("bash: cd: nowhere: No such file or directory");
  });

  it("runs the lesson 2 practical", () => {
    let { s } = sh(createShell(), "mkdir ubuntu-lab", "cd ubuntu-lab");
    s = run(s, "cat > notes.txt", { stdin: "Ubuntu is a Linux-based operating system.\n" }).state;
    let r = sh(s, "mkdir backup", "cp notes.txt backup/", "mv notes.txt lesson-notes.txt", "mv lesson-notes.txt backup/", "ls backup");
    expect(r.text).toBe("lesson-notes.txt  notes.txt");
    r = sh(r.s, "cp backup/lesson-notes.txt temporary.txt", "rm temporary.txt", "ls");
    expect(r.text).toBe("backup");
    expect(sh(r.s, "cat backup/notes.txt").text).toBe("Ubuntu is a Linux-based operating system.");
  });

  it("asks for keyboard input for cat > file", () => {
    const r = run(createShell(), "cat > notes.txt");
    expect(r.needsInput).toBe(true);
  });

  it("refuses rm on a directory without -r and rmdir on a non-empty one", () => {
    const s = createShell();
    expect(sh(s, "rm Documents").text).toBe("rm: cannot remove 'Documents': Is a directory");
    expect(sh(s, "rmdir Documents").text).toBe("rmdir: failed to remove 'Documents': Directory not empty");
    expect(sh(s, "mkdir -p a/b/c", "rm -r a", "ls").text).toBe("data  Documents  Downloads");
  });

  it("shows ls -l with modes, owners and special bits", () => {
    const s = createShell();
    expect(sh(s, "ls -ld /tmp").text).toMatch(/^drwxrwxrwt\s+\d+ root\s+root\s+4096 .* \/tmp$/);
    expect(sh(s, "ls -l /usr/bin/passwd").text).toMatch(/^-rwsr-xr-x/);
    expect(sh(s, "ls -a").text).toContain(".bashrc");
    expect(sh(s, "ls").text).not.toContain(".bashrc");
  });
});

describe("shell operations and text processing", () => {
  const s = createShell({ cwd: "/home/student/data" });

  it("expands wildcards like bash", () => {
    expect(sh(s, "ls report?.txt").text).toBe("report1.txt  report2.txt");
    expect(sh(s, "ls *.txt").text).toBe("fruits.txt  numbers.txt  report1.txt  report10.txt  report2.txt");
    expect(sh(s, "ls chap0[124]").text).toBe("chap01  chap02  chap04");
    // chap[124] matches chap1, chap2, chap4: none exist, so ls gets the literal pattern.
    expect(sh(s, "ls chap[124]").text).toBe("ls: cannot access 'chap[124]': No such file or directory");
  });

  it("pipes, sorts and counts", () => {
    expect(sh(s, "sort fruits.txt | uniq | head -n 3").text).toBe("apple\nbanana\nmango");
    expect(sh(s, "sort -u fruits.txt | wc -l").text).toBe("6");
    expect(sh(s, "sort -n numbers.txt | tail -n 1").text).toBe("100");
    expect(sh(s, "sort fruits.txt | uniq -c | sort -rn | head -n 1").text.trim()).toMatch(/^2 (banana|mango)$/);
    expect(sh(s, "grep -c 403 access.log").text).toBe("2");
    expect(sh(s, "grep Computer students.csv | cut -d, -f2").text).toBe("Ama Mensah\nKofi Boateng\nYaw Asante\nAbena Sarpong");
    expect(sh(s, "sort -t, -k4 -n students.csv | tail -n 1 | cut -d, -f2").text).toBe("Esi Owusu");
  });

  it("redirects output and errors", () => {
    let r = sh(s, "echo first > out.txt", "echo second >> out.txt", "cat out.txt");
    expect(r.text).toBe("first\nsecond");
    r = sh(r.s, "echo replaced > out.txt", "cat out.txt");
    expect(r.text).toBe("replaced");
    r = sh(r.s, "ls nothing 2> err.txt", "cat err.txt");
    expect(r.text).toBe("ls: cannot access 'nothing': No such file or directory");
    expect(sh(r.s, "ls nothing 2>/dev/null").text).toBe("");
  });

  it("chains with && ; and ||", () => {
    expect(sh(s, "false && echo yes ; echo always").text).toBe("always");
    expect(sh(s, "ls nothing || echo fallback").text).toBe("ls: cannot access 'nothing': No such file or directory\nfallback");
    expect(sh(s, "mkdir x && cd x && pwd").text).toBe("/home/student/data/x");
  });

  it("uses variables and command substitution", () => {
    expect(sh(s, 'COURSE="CSM 255"', 'echo "Course: $COURSE"').text).toBe("Course: CSM 255");
    expect(sh(s, 'echo "Files found: $(find . -type f | wc -l)"').text).toBe("Files found: 11");
    expect(sh(s, "echo $HOME $USER").text).toBe("/home/student student");
    expect(sh(s, "echo '$HOME'").text).toBe("$HOME");
  });

  it("finds files by name and type", () => {
    expect(sh(s, "find . -name '*.log'").text).toBe("./access.log");
    expect(sh(s, "cd ~", "find Documents -type f").text).toBe("Documents/notes.txt");
  });
});

describe("users, groups and permissions (lesson 4 lab)", () => {
  it("decodes and applies chmod modes", () => {
    expect(permString(0o754)).toBe("rwxr-xr--");
    expect(permString(0o2770)).toBe("rwxrws---");
    expect(permString(0o1777)).toBe("rwxrwxrwt");
    expect(permString(0o4644)).toBe("rwSr--r--");
    expect(octal(applyChmod(0o644, "u+x,g-w", false)!)).toBe("744");
    expect(octal(applyChmod(0o777, "u=rw,g=rw,o=", false)!)).toBe("660");
    expect(octal(applyChmod(0o755, "g+s", true)!, 4)).toBe("2755");
    expect(octal(applyChmod(0o777, "+t", true)!, 4)).toBe("1777");
    expect(applyChmod(0, "u+q", false)).toBeNull();
  });

  it("needs sudo to manage accounts", () => {
    const s = createShell();
    expect(sh(s, "useradd bob").text).toContain("useradd: Permission denied.");
    expect(sh(s, "sudo -l").text).toContain("(ALL : ALL) ALL");
  });

  function labState() {
    return sh(
      createShell(),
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
      "sudo touch /shared/network_project/group_notes.txt",
      "sudo chown student1:network_students /shared/network_project/group_notes.txt",
      "sudo chmod u=rw,g=rw,o= /shared/network_project/group_notes.txt"
    ).s;
  }

  it("creates the accounts, groups and shared directory", () => {
    const s = labState();
    expect(isMember(s, "student1", "network_students")).toBe(true);
    expect(isMember(s, "lecturer1", "network_students")).toBe(false);
    expect(sh(s, "id student1").text).toBe("uid=1001(student1) gid=1001(student1) groups=1001(student1),100(users),1004(network_students)");
    expect(sh(s, "ls -ld /shared/network_project").text).toMatch(/^drwxrws--- +\d+ root +network_students /);
    // student is not in network_students, so only sudo can look inside.
    expect(sh(s, "ls /shared/network_project").text).toBe("ls: cannot open directory '/shared/network_project': Permission denied");
    expect(sh(s, "sudo ls -l /shared/network_project").text).toMatch(/-rw-rw---- .* group_notes\.txt\n-rw------- .* private_notes\.txt/);
    expect(sh(s, "getent group network_staff").text).toBe("network_staff:x:1005:lecturer1");
    expect(sh(s, "grep student2 /etc/passwd").text).toBe("student2:x:1002:1002::/home/student2:/bin/bash");
  });

  it("tests access as different users", () => {
    const s = labState();
    expect(sh(s, "su - student1", "cat /shared/network_project/private_notes.txt").text).toBe("");
    expect(sh(s, "su - student2", "cat /shared/network_project/private_notes.txt").text).toBe(
      "cat: /shared/network_project/private_notes.txt: Permission denied"
    );
    const r = sh(s, "su - student2", "cd /shared/network_project", "touch student2_work.txt");
    expect(ownerOf(r.s, "/shared/network_project/student2_work.txt")).toEqual({ user: "student2", group: "network_students" });
    // umask 0022 makes the new file group-read-only: SGID alone does not make it group-writable.
    expect(octal(lookup(r.s, "/shared/network_project/student2_work.txt")!.mode)).toBe("644");
    expect(sh(s, "su - lecturer1", "ls /shared/network_project").text).toBe("ls: cannot open directory '/shared/network_project': Permission denied");
    expect(sh(s, "su - student2", "sudo ls").text).toBe("student2 is not in the sudoers file.\nThis incident has been reported to the administrator.");
  });

  it("only applies new group membership to new logins", () => {
    let r = sh(createShell(), "sudo groupadd devs", "sudo usermod -aG devs student", "id");
    expect(r.text).not.toContain("devs");
    expect(sh(r.s, "id student").text).toContain("devs");
    r = sh(r.s, "su - student", "id");
    expect(r.text).toContain("devs");
  });

  it("keeps root-only files private and lets sudo through", () => {
    const s = createShell();
    expect(sh(s, "cat /etc/shadow").text).toBe("cat: /etc/shadow: Permission denied");
    expect(sh(s, "sudo cat /etc/shadow").text).toContain("student:$y$");
    expect(sh(s, "ls /root").text).toBe("ls: cannot open directory '/root': Permission denied");
    // The redirection is done by your own shell, not by sudo.
    expect(sh(s, "sudo echo hi > /etc/motd").text).toBe("bash: /etc/motd: Permission denied");
  });

  it("enforces the sticky bit on /tmp", () => {
    const s = sh(createShell(), "sudo adduser ama", "touch /tmp/mine.txt").s;
    expect(sh(s, "su - ama", "rm /tmp/mine.txt").text).toBe("rm: cannot remove '/tmp/mine.txt': Operation not permitted");
    expect(sh(s, "rm /tmp/mine.txt", "ls /tmp").text).toBe("");
  });

  it("stops non-owners from changing permissions or owners", () => {
    const s = sh(createShell(), "sudo adduser ama").s;
    expect(sh(s, "su - ama", "chmod 777 /home/student/data/fruits.txt").text).toBe(
      "chmod: cannot access '/home/student/data/fruits.txt': Permission denied"
    );
    expect(sh(s, "chown ama Documents/notes.txt").text).toBe("chown: changing ownership of 'Documents/notes.txt': Operation not permitted");
    expect(sh(s, "chmod 600 Documents/notes.txt", "ls -l Documents").text).toMatch(/^total \d+\n-rw------- /);
  });

  it("needs execute permission to run a script", () => {
    let r = sh(createShell(), 'echo "echo hello from script" > hello.sh', "./hello.sh");
    expect(r.text).toBe("bash: ./hello.sh: Permission denied");
    r = sh(r.s, "chmod u+x hello.sh", "./hello.sh");
    expect(r.text).toBe("hello from script");
  });

  it("expands braces before globbing", () => {
    expect(braceExpand("week{1..3}.md")).toEqual(["week1.md", "week2.md", "week3.md"]);
    expect(braceExpand("config.txt{,.bak}")).toEqual(["config.txt", "config.txt.bak"]);
    expect(braceExpand("p/{src,docs}/{a,b}")).toEqual(["p/src/a", "p/src/b", "p/docs/a", "p/docs/b"]);
    expect(braceExpand("{c..a}")).toEqual(["c", "b", "a"]);
    expect(braceExpand("{solo}")).toEqual(["{solo}"]);
    const r = sh(createShell(), "mkdir -p project/{src,docs}", "ls project");
    expect(r.text).toBe("docs  src");
    expect(sh(r.s, "echo '{1..2}' {1..2}").text).toBe("{1..2} 1 2");
  });
});
