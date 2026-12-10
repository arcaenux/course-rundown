/**
 * Terminal lab presets for CSM 255. A lesson writes <LinuxTerminal lab="permissions" /> and the
 * terminal looks the preset up here, so the checks (which are functions) never have to cross
 * from the server-rendered lesson into the browser.
 */
import { cwd, groupExists, isMember, lookup, octal, ownerOf, userExists, type ShellState } from "./shell";

export type LabTask = {
  text: string;
  hint: string;
  check: (s: ShellState) => boolean;
  /** Concepts this task practises (ids from lib/linux/practiceRoom.ts), for the practice room's coverage map. */
  concepts?: string[];
};

export type Lab = {
  title: string;
  intro?: string;
  user?: string;
  cwd?: string;
  setup?: string[];
  suggestions?: string[];
  tasks?: LabTask[];
};

const ran = (s: ShellState, re: RegExp) => s.history.some((h) => re.test(h));
const modeIs = (s: ShellState, path: string, mode: string) => {
  const n = lookup(s, path);
  return !!n && octal(n.mode, mode.length) === mode;
};
const exists = (s: ShellState, path: string, type?: "file" | "dir") => {
  const n = lookup(s, path);
  return !!n && (!type || n.type === type);
};
const contains = (s: ShellState, path: string, text: string) => (lookup(s, path)?.content ?? "").includes(text);

export const LABS: Record<string, Lab> = {
  free: {
    title: "Ubuntu terminal",
    intro: "A practice Ubuntu shell. Nothing you type here touches your computer. Try any command from the lesson.",
    suggestions: ["pwd", "ls -l", "ls -a", "cd /etc", "cat /etc/os-release", "man ls", "tree ~"],
  },

  "system-info": {
    title: "Identify your Ubuntu system",
    intro: "Week 1 practical: find out which Ubuntu release, kernel and user you are working with.",
    suggestions: ["lsb_release -a", "cat /etc/os-release", "uname -a", "uname -r", "hostname", "whoami"],
    tasks: [
      { text: "Show the Ubuntu release with lsb_release -a or /etc/os-release", hint: "lsb_release -a", check: (s) => ran(s, /^lsb_release|os-release/) },
      { text: "Show the kernel version", hint: "uname -r (or uname -a)", check: (s) => ran(s, /^uname\s+-[a-z]*[ar]/) },
      { text: "Find out who you are logged in as", hint: "whoami", check: (s) => ran(s, /^(whoami|id)\b/) },
    ],
  },

  navigation: {
    title: "Practical 1: pwd, ls and cd",
    intro: "Lesson 2, practical 1. Explore the directory tree, then come home.",
    suggestions: ["pwd", "ls -l", "ls -a", "ls -lh", "cd /", "cd /home", "cd ~", "cd ..", "cd -"],
    tasks: [
      { text: "Print your working directory", hint: "pwd", check: (s) => ran(s, /^pwd$/) },
      { text: "List the home directory including hidden entries", hint: "ls -a (or ls -la)", check: (s) => ran(s, /^ls\s+-[a-z]*a/) },
      { text: "Go to the root directory /", hint: "cd /", check: (s) => ran(s, /^cd\s+\/$/) },
      { text: "Look inside /var/log", hint: "ls /var/log (or cd /var/log, then ls)", check: (s) => ran(s, /ls\s+(-\w+\s+)?\/var\/log|cd\s+\/var\/log/) },
      { text: "Return to your home directory and prove it with pwd", hint: "cd ~ then pwd", check: (s) => cwd(s) === "/home/student" && ran(s, /^cd(\s+~)?$/) },
    ],
  },

  "file-management": {
    title: "Practicals 2–3: a workspace for your notes",
    intro: "Create a workspace, write a file with cat > (finish with Ctrl + D), then copy, move and remove files.",
    suggestions: ["mkdir ubuntu-lab", "cd ubuntu-lab", "cat > notes.txt", "cat notes.txt", "mkdir backup", "cp notes.txt backup/", "mv notes.txt lesson-notes.txt", "rm temporary.txt"],
    tasks: [
      { text: "Create the directory ~/ubuntu-lab", hint: "mkdir ~/ubuntu-lab", check: (s) => exists(s, "/home/student/ubuntu-lab", "dir") },
      { text: "Write some text into ~/ubuntu-lab/notes.txt", hint: "cd ubuntu-lab, then cat > notes.txt, type, and press Ctrl + D", check: (s) => !!lookup(s, "/home/student/ubuntu-lab/notes.txt")?.content || !!lookup(s, "/home/student/ubuntu-lab/backup/notes.txt")?.content },
      { text: "Copy notes.txt into ~/ubuntu-lab/backup/", hint: "mkdir backup, then cp notes.txt backup/", check: (s) => exists(s, "/home/student/ubuntu-lab/backup/notes.txt", "file") },
      { text: "Rename notes.txt to lesson-notes.txt", hint: "mv notes.txt lesson-notes.txt", check: (s) => exists(s, "/home/student/ubuntu-lab/lesson-notes.txt") || exists(s, "/home/student/ubuntu-lab/backup/lesson-notes.txt") },
      { text: "Create temporary.txt and then delete it", hint: "touch temporary.txt, then rm temporary.txt", check: (s) => ran(s, /^rm\s+.*temporary\.txt/) && !exists(s, "/home/student/ubuntu-lab/temporary.txt") },
    ],
  },

  "text-processing": {
    title: "Week 3 practical: pipelines and text",
    intro: "The files in ~/data are ready for you: students.csv, fruits.txt, numbers.txt and access.log.",
    cwd: "/home/student/data",
    suggestions: ["ls", "cat fruits.txt", "sort fruits.txt | uniq", "grep 403 access.log", "head -n 3 students.csv", "sort -n numbers.txt", "wc -l *.txt"],
    tasks: [
      { text: "List only the .txt files with a wildcard", hint: "ls *.txt", check: (s) => ran(s, /^ls\s+.*\*\.txt/) },
      { text: "Show the fruits sorted with duplicates removed", hint: "sort -u fruits.txt (or sort fruits.txt | uniq)", check: (s) => ran(s, /sort\s+-u\s+fruits|sort\s+fruits\.txt\s*\|\s*uniq/) },
      { text: "Count the requests that were refused (status 403) in access.log", hint: "grep 403 access.log | wc -l, or grep -c 403 access.log", check: (s) => ran(s, /grep\s+(-c\s+)?"?403"?\s+access\.log/) },
      { text: "Save the Computer Science students into cs.txt", hint: 'grep "Computer Science" students.csv > cs.txt', check: (s) => contains(s, "/home/student/data/cs.txt", "Ama Mensah") && !contains(s, "/home/student/data/cs.txt", "Esi Owusu") },
      { text: "Store your name in a variable and print it", hint: 'NAME="Ama" then echo "Hello $NAME"', check: (s) => Object.keys(s.vars).length > 0 && ran(s, /echo\s+.*\$/) },
    ],
  },

  permissions: {
    title: "Permissions sandbox",
    intro: "Try chmod, chown and ls -l on files you own. You are in the sudo group, so sudo works.",
    cwd: "/home/student",
    setup: ["touch /home/student/report.txt /home/student/script.sh", "chown student:student /home/student/report.txt /home/student/script.sh", "chmod 664 /home/student/report.txt /home/student/script.sh"],
    suggestions: ["ls -l", "chmod 754 script.sh", "chmod u+x,g-w report.txt", "chmod o-r report.txt", "ls -l /usr/bin/passwd", "ls -ld /tmp", "umask", "id"],
    tasks: [
      { text: "Give script.sh the mode 754 (rwxr-xr--)", hint: "chmod 754 script.sh", check: (s) => modeIs(s, "/home/student/script.sh", "754") },
      { text: "Make report.txt private to you: rw-------", hint: "chmod 600 report.txt (or chmod go= report.txt)", check: (s) => modeIs(s, "/home/student/report.txt", "600") },
      { text: "Find a file with the SUID bit in /usr/bin", hint: "ls -l /usr/bin/passwd (look for the s)", check: (s) => ran(s, /ls\s+-\w*l\w*\s+\/usr\/bin(\/passwd|\/sudo|\/su)?$/) },
    ],
  },

  "users-lab": {
    title: "Lesson 4 lab: a shared project folder",
    intro:
      "Scenario: the Computer Science Department shares one Ubuntu machine. Students need a shared project space; private files must stay private. Run the lab commands, then test access as different users with su - (exit returns to you).",
    suggestions: [
      "sudo adduser student1",
      "sudo groupadd network_students",
      "sudo usermod -aG network_students student1",
      "sudo mkdir -p /shared/network_project",
      "sudo chown root:network_students /shared/network_project",
      "sudo chmod 2770 /shared/network_project",
      "ls -ld /shared/network_project",
      "su - student2",
      "exit",
    ],
    tasks: [
      { text: "Create the users student1, student2 and lecturer1", hint: "sudo adduser student1 (repeat for student2 and lecturer1)", check: (s) => ["student1", "student2", "lecturer1"].every((u) => userExists(s, u)) },
      { text: "Create the groups network_students and network_staff", hint: "sudo groupadd network_students; sudo groupadd network_staff", check: (s) => groupExists(s, "network_students") && groupExists(s, "network_staff") },
      { text: "Put both students in network_students and lecturer1 in network_staff", hint: "sudo usermod -aG network_students student1 (and so on)", check: (s) => isMember(s, "student1", "network_students") && isMember(s, "student2", "network_students") && isMember(s, "lecturer1", "network_staff") },
      { text: "Create /shared/network_project owned by root:network_students with mode 2770", hint: "sudo mkdir -p, sudo chown root:network_students, sudo chmod 2770", check: (s) => modeIs(s, "/shared/network_project", "2770") && ownerOf(s, "/shared/network_project")?.group === "network_students" },
      { text: "Create private_notes.txt (owner student1, mode 600) inside it", hint: "sudo touch …/private_notes.txt; sudo chown student1:network_students …; sudo chmod 600 …", check: (s) => modeIs(s, "/shared/network_project/private_notes.txt", "600") && ownerOf(s, "/shared/network_project/private_notes.txt")?.user === "student1" },
      { text: "As student2, try to read private_notes.txt and get Permission denied", hint: "su - student2, then cat /shared/network_project/private_notes.txt, then exit", check: (s) => ran(s, /^su\s+(-\s+)?student2/) && ran(s, /cat\s+.*private_notes\.txt/) },
      { text: "As student2, create student2_work.txt in the shared folder", hint: "su - student2; cd /shared/network_project; touch student2_work.txt", check: (s) => ownerOf(s, "/shared/network_project/student2_work.txt")?.user === "student2" },
    ],
  },

  "cyber-challenge": {
    title: "Independent challenge: cybersecurity_students",
    intro: "Lesson 4's independent challenge, checked automatically. Work it out yourself first; each task has a hint.",
    suggestions: ["sudo groupadd cybersecurity_students", "ls -ld /shared/cybersecurity", "ls -l /shared/cybersecurity", "id cyber1"],
    tasks: [
      { text: "Create the group cybersecurity_students", hint: "sudo groupadd cybersecurity_students", check: (s) => groupExists(s, "cybersecurity_students") },
      { text: "Create users cyber1 and cyber2 and add both to the group", hint: "sudo adduser cyber1 … then sudo usermod -aG cybersecurity_students cyber1", check: (s) => isMember(s, "cyber1", "cybersecurity_students") && isMember(s, "cyber2", "cybersecurity_students") },
      { text: "Create /shared/cybersecurity with group cybersecurity_students", hint: "sudo mkdir -p /shared/cybersecurity; sudo chgrp cybersecurity_students /shared/cybersecurity", check: (s) => ownerOf(s, "/shared/cybersecurity")?.group === "cybersecurity_students" },
      { text: "Set the directory's mode to 2770 (drwxrws---)", hint: "sudo chmod 2770 /shared/cybersecurity", check: (s) => modeIs(s, "/shared/cybersecurity", "2770") },
      { text: "Create security_report.txt in it with mode 640", hint: "sudo touch …/security_report.txt; sudo chmod 640 …", check: (s) => modeIs(s, "/shared/cybersecurity/security_report.txt", "640") },
      { text: "Check that the file's group is cybersecurity_students", hint: "Because of SGID, a file created there inherits the group. Check with ls -l.", check: (s) => ownerOf(s, "/shared/cybersecurity/security_report.txt")?.group === "cybersecurity_students" },
      { text: "Prove an outsider is refused: create user outsider, su to it and try to read the report", hint: "sudo adduser outsider; su - outsider; cat /shared/cybersecurity/security_report.txt", check: (s) => userExists(s, "outsider") && ran(s, /^su\s+(-\s+)?outsider/) && ran(s, /cat\s+.*security_report/) },
    ],
  },

  scripting: {
    title: "Your first script",
    intro: "Write a script with echo and >, make it executable, and run it.",
    suggestions: ['echo "echo Hello from $USER" > hello.sh', "./hello.sh", "chmod u+x hello.sh", "ls -l hello.sh", "./hello.sh"],
    tasks: [
      { text: "Create hello.sh containing an echo command", hint: 'echo "echo Hello" > hello.sh', check: (s) => contains(s, "/home/student/hello.sh", "echo") },
      { text: "Try to run it before it is executable (you should get Permission denied)", hint: "./hello.sh", check: (s) => ran(s, /^\.\/hello\.sh/) },
      { text: "Make it executable for you", hint: "chmod u+x hello.sh", check: (s) => !!((lookup(s, "/home/student/hello.sh")?.mode ?? 0) & 0o100) },
    ],
  },
};
