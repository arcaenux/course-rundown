/**
 * CSM 255 exam drills: multiple choice and fill-in-the-blank, in the exam's style. Topics follow
 * the lecturer's exam guide: open source and the OSD (definitions word for word), every command in
 * the slides, user management (adduser vs useradd especially), the filesystem hierarchy,
 * permissions, the kernel, processes and keyboard shortcuts.
 *
 * Every answer was checked against the course lessons and current Ubuntu (24.04) behaviour.
 */

export type DrillTopic = "open-source" | "architecture" | "commands" | "users" | "filesystem" | "permissions" | "processes" | "shortcuts";

export const DRILL_TOPICS: { id: DrillTopic; label: string }[] = [
  { id: "open-source", label: "Open source & the OSD" },
  { id: "architecture", label: "Kernel, shell & help" },
  { id: "commands", label: "Commands & options" },
  { id: "users", label: "User management" },
  { id: "filesystem", label: "File structure" },
  { id: "permissions", label: "Permissions" },
  { id: "processes", label: "Processes & packages" },
  { id: "shortcuts", label: "Keyboard shortcuts" },
];

export type Drill = {
  id: string;
  topic: DrillTopic;
  prompt: string;
  /** Multiple choice: the options and the index of the right one. */
  options?: string[];
  correct?: number;
  /** Fill in the blank: every accepted answer. */
  answers?: string[];
  explain: string;
  concepts: string[];
};

let n = 0;
const mcq = (topic: DrillTopic, prompt: string, options: string[], correct: number, explain: string, concepts: string[]): Drill => ({
  id: `d${++n}`,
  topic,
  prompt,
  options,
  correct,
  explain,
  concepts,
});
const blank = (topic: DrillTopic, prompt: string, answers: string[], explain: string, concepts: string[]): Drill => ({
  id: `d${++n}`,
  topic,
  prompt,
  answers,
  explain,
  concepts,
});

/** Lower case, straight quotes, single spaces, no trailing full stop: "Sudo  AddUser Peter." matches "sudo adduser peter". */
export function normaliseAnswer(s: string): string {
  return s
    .toLowerCase()
    .replace(/[‘’`]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .replace(/[.\s]+$/, "")
    .replace(/^the /, "")
    .trim();
}

export function isDrillCorrect(d: Drill, given: string | number): boolean {
  if (d.options) return given === d.correct;
  const g = normaliseAnswer(String(given));
  return !!g && (d.answers ?? []).some((a) => normaliseAnswer(a) === g);
}

export const DRILLS: Drill[] = [
  /* ---------------- open source ---------------- */
  blank("open-source", "Software is a computer program: a set of ____ that tells a computer how to work in a desired manner.", ["instructions"], "The course definition: software is a set of instructions that tells a computer how to work.", ["os-software"]),
  blank("open-source", "Source code is the ____-readable set of instructions, written in a programming language such as C or Java.", ["human"], "Source code is human-readable; the compiler turns it into machine code the CPU runs.", ["os-source-code"]),
  mcq("open-source", "Turning C source code into machine code before it runs is called:", ["Interpreting", "Compiling", "Debugging", "Licensing"], 1, "C and C++ are compiled into an executable. Python and Bash are interpreted while they run.", ["os-compile"]),
  mcq("open-source", "In the common proprietary model, users receive:", ["The source code only", "The executable but not the source code", "Both, with the right to modify", "Neither"], 1, "Proprietary software is usually delivered as an executable; the source stays private.", ["os-proprietary", "os-source-code"]),
  blank("open-source", "“Open” means the source code is made available under terms that ____ activities such as inspection, modification and redistribution.", ["permit", "allow"], "Open is about what the licence permits, not just being able to see the code.", ["os-open"]),
  mcq("open-source", "Code you can read but are not licensed to modify or redistribute is:", ["Open source", "Free software", "Source-available", "Public domain"], 2, "Being able to see code doesn't make it open source: it's the rights the licence grants that matter. Visible-but-restricted code is source-available.", ["os-licence"]),
  blank("open-source", "Open-source software is software whose ____ is released under a licence that lets anyone inspect, modify and redistribute it.", ["source code", "source"], "Open source = the source code + a licence granting the rights to study, change and share it.", ["os-definition"]),
  mcq("open-source", "The organisation that maintains the Open Source Definition and approves open-source licences is the:", ["FSF", "OSI", "GNU", "IEEE"], 1, "The Open Source Initiative (OSI), founded in 1998, educates about and advocates for open source, and approves licences against the OSD.", ["os-osi"]),
  mcq("open-source", "How many criteria does the Open Source Definition have?", ["4", "7", "10", "12"], 2, "The OSD lists ten criteria, and a licence must meet all ten. Don't confuse it with the four freedoms of free software.", ["os-osi", "osd-1"]),
  blank("open-source", "The OSI was founded in the year ____.", ["1998"], "The term “open source” was coined and the OSI founded in 1998, partly prompted by Netscape releasing its browser's source.", ["os-osi", "os-history"]),
  mcq("open-source", "Which pillar says anyone may give away or sell copies without paying a royalty to the author?", ["Derived works", "Free redistribution", "Distribution of licence", "Source code"], 1, "OSD 1, Free redistribution: copies may be given away or sold without royalties or fees.", ["osd-1"]),
  blank("open-source", "OSD criterion 1, Free ____: the licence must not stop anyone selling or giving away the software, and must not require a royalty.", ["redistribution"], "Free redistribution is the first pillar.", ["osd-1"]),
  mcq("open-source", "OSD 2 (Source code) requires that the source code:", ["Is never sold", "Is included or readily obtainable", "Is written in C", "Is approved by the FSF"], 1, "The source must be included, or obtainable for no more than a reasonable reproduction cost (preferably a free download).", ["osd-2"]),
  mcq("open-source", "Which criterion requires that modifications and derived works be permitted?", ["Derived works", "Integrity of the author's source code", "Free redistribution", "Technology-neutral"], 0, "OSD 3, Derived works: you must be allowed to modify the software and distribute your changes.", ["osd-3"]),
  mcq("open-source", "A licence that requires changed versions to carry a different name or version number is allowed by:", ["OSD 3, Derived works", "OSD 4, Integrity of the author's source code", "OSD 8, Not specific to a product", "It is never allowed"], 1, "OSD 4 lets a licence protect the author's original, e.g. by requiring changes to be identified or shipped as patches.", ["osd-4"]),
  mcq("open-source", "A licence that says “not for use by students” breaks which criterion?", ["No discrimination against persons or groups", "No discrimination against fields of endeavour", "Free redistribution", "Source code"], 0, "Excluding a kind of person breaks OSD 5. Excluding a kind of use (e.g. business) breaks OSD 6.", ["osd-5"]),
  mcq("open-source", "A licence that says “free for research, but not for commercial use” breaks:", ["No discrimination against persons or groups", "No discrimination against fields of endeavour", "Distribution of licence", "Derived works"], 1, "Commercial use and research are fields of endeavour: OSD 6 forbids restricting them.", ["osd-6"]),
  blank("open-source", "OSD 5: No discrimination against persons or ____.", ["groups"], "The licence must not exclude anyone.", ["osd-5"]),
  blank("open-source", "OSD 6: No discrimination against fields of ____.", ["endeavour", "endeavor"], "Use must not be restricted to or banned from fields such as business or genetic research.", ["osd-6"]),
  mcq("open-source", "“The rights apply to everyone who receives the program, with no extra licence agreement” describes:", ["Distribution of licence", "Licence not specific to a product", "Free redistribution", "Integrity"], 0, "OSD 7, Distribution of licence.", ["osd-7"]),
  mcq("open-source", "A licence whose rights only hold while the program ships inside one company's Linux distribution breaks:", ["OSD 7", "OSD 8, Licence must not be specific to a product", "OSD 9", "OSD 10"], 1, "OSD 8: the rights must not depend on the program being part of a particular distribution.", ["osd-8"]),
  mcq("open-source", "A licence that says every program on the same CD must also be open source breaks:", ["OSD 9, Licence must not restrict other software", "OSD 3", "OSD 2", "OSD 6"], 0, "OSD 9: no conditions on separate software distributed alongside it.", ["osd-9"]),
  mcq("open-source", "A licence that is only valid if you click “I agree” on a web page breaks:", ["OSD 10, Technology-neutral", "OSD 1", "OSD 4", "OSD 5"], 0, "OSD 10: no clause may depend on a particular technology or style of interface (click-wrap included).", ["osd-10"]),
  mcq("open-source", "The three pillars the lecturer named, free distribution, free licences and non-discrimination, come from:", ["The GNU GPL", "The Open Source Definition", "The Linux kernel licence", "Ubuntu's code of conduct"], 1, "They summarise the OSD's criteria: free redistribution (1), licence rights for all (7–10) and no discrimination (5, 6).", ["osd-1", "osd-5", "osd-7"]),
  mcq("open-source", "Which is NOT one of the benefits of open source listed in the course?", ["Quality through peer review", "Reduced vendor lock-in", "Guaranteed absence of bugs", "Flexibility"], 2, "Benefits are potential: quality, reliability, flexibility, cost and reduced lock-in. Nothing guarantees bug-free code.", ["os-benefits"]),
  blank("open-source", "Free software is “free as in free ____, not free beer”.", ["speech"], "Free refers to liberty (the four freedoms), not price.", ["os-free-software"]),
  mcq("open-source", "Freedom 0 of free software is the freedom to:", ["Study the program", "Run the program for any purpose", "Redistribute copies", "Sell the program"], 1, "0 run, 1 study and change (needs source), 2 redistribute, 3 distribute modified versions.", ["os-free-software"]),
  mcq("open-source", "A licence that requires derived works to stay under the same licence is:", ["Permissive", "Copyleft", "Proprietary", "Public domain"], 1, "Copyleft (e.g. GPL). Permissive licences (MIT, BSD, Apache 2.0) only ask you to keep the notice.", ["os-copyleft"]),
  mcq("open-source", "Which licence is permissive?", ["GPL v3", "MIT", "AGPL", "LGPL"], 1, "MIT, BSD and Apache 2.0 are permissive. The GPL family is copyleft.", ["os-copyleft"]),
  mcq("open-source", "Who started the GNU Project and the FSF?", ["Linus Torvalds", "Richard Stallman", "Mark Shuttleworth", "Ken Thompson"], 1, "Stallman began GNU in 1983 and founded the FSF in 1985. Torvalds wrote the Linux kernel (1991).", ["os-history"]),
  blank("open-source", "Linus Torvalds announced the Linux kernel in the year ____.", ["1991"], "A student at the University of Helsinki, he posted about his hobby kernel in 1991.", ["os-history"]),
  mcq("open-source", "Strictly speaking, “Linux” is:", ["A complete operating system", "A kernel", "A desktop environment", "A distribution"], 1, "Linux is only the kernel; GNU tools plus the Linux kernel make GNU/Linux, packaged by distributions such as Ubuntu.", ["os-history", "arch-kernel"]),
  mcq("open-source", "Ubuntu is based on, and is published by:", ["Red Hat; IBM", "Debian; Canonical", "SUSE; Novell", "Arch; Valve"], 1, "Ubuntu is a Debian-family distribution published by Canonical.", ["os-distro"]),
  mcq("open-source", "Ubuntu 24.04 LTS was released in:", ["April 2024", "24 April", "2004", "October 2024"], 0, "Version numbers are dates: YY.MM. 24.04 = April 2024. LTS releases come every two years with 5 years of standard updates.", ["os-distro"]),
  mcq("open-source", "Which is NOT a Linux distribution?", ["Fedora", "Debian", "FreeBSD", "Linux Mint"], 2, "FreeBSD is a separate Unix-like OS with its own kernel.", ["os-distro"]),

  /* ---------------- kernel, shell, help ---------------- */
  blank("architecture", "The ____ is the core of the operating system: it manages processes, memory, devices and files.", ["kernel"], "The kernel sits between hardware and user space.", ["arch-kernel", "arch-kernel-jobs"]),
  mcq("architecture", "Which serves as the command interpreter in Linux?", ["Kernel", "Shell", "Terminal", "Compiler"], 1, "The shell (Bash on Ubuntu) interprets commands. The terminal is just the window it runs in.", ["arch-shell"]),
  mcq("architecture", "The terminal is best described as:", ["The interpreter of commands", "The interface/workspace where you type", "Part of the kernel", "The root account"], 1, "Terminal = workspace; shell = interpreter.", ["arch-terminal"]),
  blank("architecture", "Programs ask the kernel for services through ____ calls.", ["system", "sys"], "System calls (open, read, fork…) are the doorway from user space to the kernel.", ["arch-syscall"]),
  mcq("architecture", "Order the layers from the top:", ["Hardware, kernel, user space, applications", "Applications, user space (shell, libraries), kernel, hardware", "Kernel, applications, hardware, shell", "Shell, hardware, kernel, applications"], 1, "Applications → user space (shell, libraries, services) → kernel → hardware.", ["arch-layers", "arch-user-space"]),
  mcq("architecture", "You type ls -l and press Enter. What happens first?", ["The kernel reads the keyboard and lists the files itself", "The shell parses the line, finds the ls program, and asks the kernel to start it", "The terminal runs ls without the shell", "ls runs inside the kernel"], 1, "Terminal passes keystrokes → the shell parses and locates the program → the kernel creates the process (system calls) → ls asks the kernel for the directory → output returns to the terminal.", ["arch-command-flow", "arch-syscall"]),
  mcq("architecture", "Ubuntu Server differs from Ubuntu Desktop mainly in that it:", ["Uses a different kernel family", "Has no graphical desktop by default and is managed from the command line", "Cannot run Bash", "Is not open source"], 1, "Same Ubuntu base; the server edition ships without a GUI and is run over SSH.", ["arch-ubuntu"]),
  mcq("architecture", "Ubuntu's default shell is:", ["zsh", "sh", "Bash", "PowerShell"], 2, "Bash, the Bourne Again SHell. echo $SHELL shows yours.", ["arch-shell"]),
  blank("architecture", "The general form of a command is: command [____] [arguments].", ["options"], "Options change how a command behaves; arguments are what it acts on. Square brackets mean optional.", ["syn-structure", "syn-brackets"]),
  mcq("architecture", "Which command opens the manual page of ls?", ["help ls", "man ls", "ls --man", "info -ls"], 1, "man ls. Inside: q quits, /word searches.", ["help-man"]),
  mcq("architecture", "man 5 passwd shows:", ["The passwd command", "The format of the /etc/passwd file", "Section 5 of the passwd command", "A list of passwords"], 1, "Section 1 is user commands, 5 is file formats, 8 is admin commands.", ["help-man-sections"]),
  blank("architecture", "To leave a man page, press ____.", ["q"], "q quits man and less.", ["help-man-keys", "key-less"]),
  mcq("architecture", "Which gives a short usage summary of a command?", ["COMMAND --help", "COMMAND -man", "help COMMAND --all", "info -s"], 0, "Most GNU commands accept --help.", ["help-help"]),
  mcq("architecture", "Which shows the GNU Info documentation?", ["man", "info", "whatis", "apropos"], 1, "info coreutils opens the Info manual.", ["help-info"]),
  mcq("architecture", "Linux commands are case-sensitive, so LS gives:", ["The same as ls", "Command 'LS' not found", "ls in capitals", "A long listing"], 1, "Names of commands and files are case-sensitive.", ["syn-case"]),

  /* ---------------- commands ---------------- */
  mcq("commands", "Which command prints the current working directory?", ["cd", "pwd", "ls", "dir"], 1, "pwd = print working directory.", ["cmd-pwd"]),
  blank("commands", "To list files including hidden ones, type ls ____.", ["-a", "--all", "-la", "-al"], "-a shows entries starting with a dot.", ["ls-a"]),
  blank("commands", "To show a long listing with permissions, owner, size and date, type ls ____.", ["-l"], "-l = long format.", ["ls-l"]),
  mcq("commands", "ls -lh adds what to a long listing?", ["Hidden files", "Human-readable sizes (K, M, G)", "A help page", "Hard links"], 1, "-h makes sizes readable (with -l).", ["ls-h"]),
  mcq("commands", "Which lists details of the directory itself rather than its contents?", ["ls -R", "ls -d", "ls -ld", "ls -a"], 2, "-d treats the directory as an entry; with -l you see its permissions.", ["ls-d"]),
  mcq("commands", "cd .. takes you to:", ["Your home", "The root directory", "The parent directory", "The previous directory"], 2, ".. is the parent; cd - goes to the previous directory; cd ~ (or cd) goes home.", ["cd-parent"]),
  mcq("commands", "Which takes you back to the directory you were in before?", ["cd ..", "cd -", "cd ~", "cd /"], 1, "cd - toggles to the previous directory.", ["cd-dash"]),
  blank("commands", "The command that creates an empty file (or updates a file's timestamp) is ____.", ["touch"], "touch file.txt.", ["cmd-touch"]),
  blank("commands", "To create nested directories in one go, such as a/b/c, use mkdir ____.", ["-p", "--parents"], "-p creates missing parents and doesn't complain if they exist.", ["mkdir-p"]),
  mcq("commands", "cat > notes.txt does what?", ["Displays notes.txt", "Creates/overwrites notes.txt with what you type until Ctrl+D", "Appends notes.txt to the screen", "Deletes notes.txt"], 1, "> redirects cat's output into the file; Ctrl+D ends the input.", ["cat-create", "key-ctrl-d"]),
  mcq("commands", "Which command joins a.txt and b.txt into c.txt?", ["cp a.txt b.txt c.txt", "cat a.txt b.txt > c.txt", "mv a.txt b.txt c.txt", "join a.txt b.txt"], 1, "cat concatenates files.", ["cat-concat"]),
  blank("commands", "The terminal text editor taught in the course, in which ^O saves and ^X exits, is ____.", ["nano"], "nano FILE opens the editor; ^ means Ctrl.", ["cmd-nano", "key-nano"]),
  mcq("commands", "Which command copies a whole directory?", ["cp dir1 dir2", "cp -r dir1 dir2", "mv -r dir1 dir2", "copy dir1 dir2"], 1, "cp needs -r (recursive) for directories.", ["cp-r"]),
  mcq("commands", "mv old.txt new.txt in the same directory:", ["Copies the file", "Renames the file", "Deletes old.txt only", "Fails"], 1, "mv both renames and moves.", ["mv-rename", "mv-move"]),
  mcq("commands", "Which option makes rm or cp ask before acting?", ["-f", "-r", "-i", "-v"], 2, "-i = interactive.", ["cp-i"]),
  mcq("commands", "Which removes a directory and everything inside it?", ["rmdir dir", "rm dir", "rm -r dir", "del dir"], 2, "rmdir only removes empty directories; rm without -r refuses directories.", ["rm-r", "cmd-rmdir"]),
  blank("commands", "The command that removes only EMPTY directories is ____.", ["rmdir"], "rmdir fails with “Directory not empty” otherwise.", ["cmd-rmdir"]),
  mcq("commands", "head -n 5 file shows:", ["The last 5 lines", "The first 5 lines", "Line 5 only", "5 random lines"], 1, "head = start, tail = end. Both default to 10 lines.", ["cmd-head", "cmd-tail"]),
  blank("commands", "To count only the lines in a file, use wc ____.", ["-l"], "-l lines, -w words, -c bytes.", ["cmd-wc"]),
  mcq("commands", "Which grep option ignores case?", ["-v", "-i", "-c", "-n"], 1, "-i ignore case; -v invert; -c count; -n line numbers; -w whole word; -r recursive.", ["grep-i"]),
  mcq("commands", "grep -v error log.txt shows:", ["Lines containing error", "Lines NOT containing error", "The number of errors", "The version of grep"], 1, "-v inverts the match.", ["grep-v"]),
  blank("commands", "To count matching lines with grep, use the option ____.", ["-c"], "grep -c 403 access.log.", ["grep-c"]),
  mcq("commands", "Which finds files named report.txt under your home?", ["grep report.txt ~", "find ~ -name report.txt", "locate -f report.txt ~", "ls -find report.txt"], 1, "find PATH -name NAME. Add -type f / -type d to filter.", ["cmd-find", "find-type"]),
  mcq("commands", "sort -n sorts:", ["By name", "Numerically", "In reverse", "Without duplicates"], 1, "-n numeric, -r reverse, -u unique, -k field, -t separator.", ["sort-n", "sort-r", "sort-u", "sort-k"]),
  mcq("commands", "Why does uniq usually come after sort?", ["uniq only removes ADJACENT duplicates", "uniq sorts in reverse", "sort adds line numbers", "It doesn't matter"], 0, "sort groups equal lines together, then uniq (or uniq -c) can collapse them.", ["cmd-uniq", "uniq-c"]),
  mcq("commands", "cut -d, -f2 students.csv prints:", ["The second line", "The second comma-separated field of every line", "Two characters", "The file without commas"], 1, "-d sets the delimiter, -f the field.", ["cmd-cut"]),
  mcq("commands", "The | symbol:", ["Writes output to a file", "Sends one command's output into another's input", "Runs commands in the background", "Means OR"], 1, "A pipe connects stdout of the left command to stdin of the right.", ["pipe"]),
  mcq("commands", "Which APPENDS output to a file instead of overwriting it?", [">", ">>", "<", "2>"], 1, "> overwrites, >> appends, < reads input, 2> redirects errors.", ["redir-append", "redir-out", "redir-in", "redir-err"]),
  blank("commands", "To throw error messages away, redirect them with 2> ____.", ["/dev/null"], "/dev/null discards whatever is written to it.", ["redir-null", "dir-dev"]),
  mcq("commands", "mkdir demo && cd demo runs cd:", ["Always", "Only if mkdir succeeds", "Only if mkdir fails", "Before mkdir"], 1, "&& on success, || on failure, ; always.", ["seq-and", "seq-or", "seq-semicolon"]),
  mcq("commands", "Which matches report1.txt but NOT report10.txt?", ["report*.txt", "report?.txt", "report[10].txt", "report{1}.txt"], 1, "? matches exactly one character; * matches any number.", ["glob-q", "glob-star"]),
  mcq("commands", "ls [!a]* lists names that:", ["Start with a", "Don't start with a", "Contain a", "End with a"], 1, "[!x] matches any one character except x.", ["glob-not", "glob-class"]),
  mcq("commands", "echo file{1..3} prints:", ["file{1..3}", "file1 file2 file3", "file1..3", "file123"], 1, "Brace expansion generates words.", ["glob-brace"]),
  blank("commands", "After a command, echo ____ prints its exit status (0 means success).", ["$?"], "$? holds the last exit status.", ["exit-status"]),
  mcq("commands", "Which correctly sets a variable?", ["NAME = Ama", "NAME=Ama", "$NAME=Ama", "set NAME Ama"], 1, "No spaces around =. Use it as $NAME; export makes it visible to child programs.", ["var-set", "var-use", "var-export"]),
  mcq("commands", "echo '$HOME' prints:", ["/home/student", "$HOME", "HOME", "Nothing"], 1, "Single quotes stop expansion; double quotes allow it.", ["quotes"]),
  mcq("commands", "mkdir backup-$(date +%Y) uses:", ["Brace expansion", "Command substitution", "A pipe", "A wildcard"], 1, "$(command) is replaced by the command's output.", ["cmd-subst"]),
  mcq("commands", "After “Permission denied”, which repeats the last command with root rights?", ["sudo !!", "sudo $?", "redo sudo", "sudo -r"], 0, "!! expands to the previous command.", ["hist-bang", "cmd-sudo"]),
  mcq("commands", "Which shows the kernel release only?", ["uname -a", "uname -r", "lsb_release -a", "hostname"], 1, "uname -r; uname -a shows everything; lsb_release -a shows the Ubuntu release.", ["cmd-uname", "cmd-lsb"]),
  mcq("commands", "Which command shows your current user name?", ["who", "whoami", "id -g", "users -me"], 1, "whoami prints your effective user name; who lists logged-in users; id shows UID and groups.", ["cmd-whoami", "cmd-who", "cmd-id"]),
  mcq("commands", "Which command clears the terminal screen?", ["cls", "clear", "reset -c", "empty"], 1, "clear (or Ctrl+L).", ["cmd-clear", "key-ctrl-l"]),
  mcq("commands", "Which displays a file one screen at a time?", ["cat", "less", "head", "touch"], 1, "less FILE; Space pages down, q quits.", ["cmd-less", "key-less"]),
  mcq("commands", "Which shows the previous commands you typed?", ["history", "last", "jobs", "logs"], 0, "history lists them; ↑ recalls them; Ctrl+R searches.", ["cmd-history"]),

  /* ---------------- users ---------------- */
  mcq("users", "Which of the following commands will create an account called Peter and assign him his directories and password?", ["sudo useradd Peter", "sudo adduser Peter", "sudo -g useradd Peter", "None of the above"], 1, "The exam's own example. adduser is the friendly Debian/Ubuntu script: it creates the home directory, the user's own group, copies /etc/skel and asks for a password. useradd alone creates none of that. (On a real system both reject capital letters unless you allow bad names; adduser peter is the working form.)", ["cmd-adduser", "cmd-useradd"]),
  mcq("users", "sudo useradd kofi (no options) on Ubuntu:", ["Creates kofi with a home directory and password", "Creates kofi without a home directory and without a password", "Fails: useradd needs -p", "Creates a group only"], 1, "useradd is the low-level tool: no home unless -m, no password until you run passwd.", ["cmd-useradd"]),
  blank("users", "To make useradd create the home directory, add the option ____.", ["-m"], "useradd -m -s /bin/bash NAME: -m home, -s shell.", ["useradd-m-s"]),
  blank("users", "useradd option that sets the login shell: ____.", ["-s"], "e.g. useradd -m -s /bin/bash ama.", ["useradd-m-s"]),
  mcq("users", "Which is interactive and asks for a password and full name?", ["useradd", "adduser", "usermod", "groupadd"], 1, "adduser prompts for the password and details; useradd does not.", ["cmd-adduser"]),
  mcq("users", "sudo adduser Berlin on Ubuntu:", ["Creates Berlin", "Fails: user names must be lower case (use berlin)", "Creates a group Berlin", "Creates /home/Berlin only"], 1, "Ubuntu's NAME_REGEX rejects capitals unless you pass --allow-bad-names. sudo adduser berlin works.", ["user-lowercase", "cmd-adduser"]),
  blank("users", "To set or change a user's password, use the command ____.", ["passwd"], "sudo passwd peter sets peter's password; passwd alone changes yours.", ["cmd-passwd"]),
  mcq("users", "Which adds ama to the group developers WITHOUT removing her other groups?", ["usermod -G developers ama", "usermod -aG developers ama", "groupadd ama developers", "useradd -G developers ama"], 1, "-a (append) with -G. -G alone REPLACES all her supplementary groups.", ["usermod-aG", "usermod-G-danger"]),
  mcq("users", "What does usermod -G developers ama (without -a) do?", ["Adds developers to her groups", "Replaces all her supplementary groups with developers", "Deletes the group", "Nothing"], 1, "Without -a, -G sets the complete list.", ["usermod-G-danger"]),
  blank("users", "To create a new group called developers: sudo ____ developers.", ["groupadd", "addgroup"], "groupadd (low level) or addgroup (Debian wrapper).", ["cmd-groupadd"]),
  mcq("users", "Which deletes the user peter AND his home directory?", ["userdel peter", "userdel -r peter", "deluser peter", "rm -r peter"], 1, "userdel -r (or deluser --remove-home).", ["cmd-userdel"]),
  mcq("users", "gpasswd -d ama developers:", ["Deletes the group", "Removes ama from developers", "Sets a group password", "Deletes ama"], 1, "gpasswd -a adds, -d removes a member.", ["cmd-gpasswd"]),
  mcq("users", "A user's primary group is:", ["The group named in /etc/passwd (field 4), used for new files", "Always sudo", "Any group they join later", "The root group"], 0, "Supplementary (secondary) groups are listed in /etc/group.", ["grp-primary", "grp-secondary"]),
  mcq("users", "The root account has UID:", ["1", "0", "1000", "65534"], 1, "Root is UID 0. Ordinary users start at 1000; system accounts use 1–999.", ["user-root", "user-regular", "user-system"]),
  mcq("users", "How many colon-separated fields are in each /etc/passwd line?", ["5", "6", "7", "9"], 2, "name:x:UID:GID:comment:home:shell.", ["file-passwd"]),
  mcq("users", "Where are the password hashes stored?", ["/etc/passwd", "/etc/shadow", "/etc/group", "/home/passwords"], 1, "/etc/shadow, readable only by root. The x in /etc/passwd points there.", ["file-shadow"]),
  mcq("users", "Group membership lists are stored in:", ["/etc/group", "/etc/groups.conf", "/var/group", "/etc/passwd"], 0, "/etc/group; group passwords in /etc/gshadow.", ["file-group", "file-gshadow"]),
  mcq("users", "Which shows the groups a user belongs to?", ["groups USER", "who USER", "whoami USER", "users USER"], 0, "groups USER or id USER.", ["cmd-groups"]),
  mcq("users", "getent passwd berlin:", ["Changes berlin's password", "Shows berlin's account entry", "Deletes berlin", "Locks berlin"], 1, "getent reads the account databases (passwd, group).", ["getent"]),
  mcq("users", "su - berlin:", ["Runs one command as root", "Starts a login shell as berlin", "Deletes berlin's session", "Lists berlin's sudo rights"], 1, "su - USER switches user with a login environment; exit returns.", ["cmd-su"]),
  mcq("users", "sudo -l:", ["Locks the account", "Lists what you may run with sudo", "Logs in as root", "Lists logged-in users"], 1, "sudo -i opens a root login shell.", ["sudo-l-i"]),
  mcq("users", "Why does Ubuntu use sudo instead of logging in as root?", ["It's faster", "Commands are logged, root's password isn't shared, and rights are used only when needed", "Root does not exist", "sudo bypasses permissions"], 1, "Least privilege and accountability.", ["sudo-why", "least-privilege"]),
  mcq("users", "After usermod -aG developers ama, ama still can't use the group in her open session because:", ["usermod failed", "Group changes apply from the next login", "She must reboot the server", "Groups need chmod"], 1, "Log out and back in (or su - ama).", ["new-login"]),
  blank("users", "The command that deletes a group is ____.", ["groupdel", "delgroup"], "sudo groupdel developers.", ["cmd-groupdel"]),
  blank("users", "Fill in: sudo ____ Berlin was the example of creating a user with a home directory and password (in lower case on a real system).", ["adduser"], "adduser = full setup; useradd = bare account.", ["cmd-adduser"]),

  /* ---------------- filesystem ---------------- */
  mcq("filesystem", "Users' personal files live in:", ["/usr", "/home", "/root", "/var"], 1, "/home/USER for each user; /root is root's home.", ["dir-home", "dir-root-home"]),
  mcq("filesystem", "The kernel and boot loader files are in:", ["/boot", "/bin", "/etc", "/mnt"], 0, "/boot holds vmlinuz (the kernel), the initrd and GRUB.", ["dir-boot"]),
  mcq("filesystem", "System configuration files are kept in:", ["/conf", "/etc", "/var", "/opt"], 1, "/etc, e.g. /etc/passwd, /etc/ssh/sshd_config, /etc/fstab.", ["dir-etc"]),
  mcq("filesystem", "Log files are found in:", ["/var/log", "/etc/log", "/tmp/log", "/usr/log"], 0, "/var holds data that changes: logs, mail, caches, spool.", ["dir-var"]),
  mcq("filesystem", "A temporary mount point for a filesystem (e.g. a USB disk mounted by an admin) is:", ["/mnt", "/boot", "/dev", "/proc"], 0, "/mnt for temporary mounts; /media for removable media mounted automatically.", ["dir-mnt"]),
  mcq("filesystem", "Device files such as /dev/sda live in:", ["/dev", "/sys", "/devices", "/mnt"], 0, "/dev holds device files.", ["dir-dev"]),
  mcq("filesystem", "The virtual filesystem that shows running processes and kernel information is:", ["/proc", "/var", "/tmp", "/usr"], 0, "/proc (and /sys) are generated by the kernel in memory.", ["dir-proc"]),
  mcq("filesystem", "Most user programs (ls, grep…) are installed in:", ["/usr/bin", "/etc", "/home/bin", "/var/bin"], 0, "/usr/bin; on Ubuntu /bin is a link to it. /sbin and /usr/sbin hold admin commands.", ["dir-usr", "dir-bin"]),
  mcq("filesystem", "Which directory is cleared at reboot and writable by everyone?", ["/tmp", "/opt", "/srv", "/root"], 0, "/tmp; its sticky bit stops users deleting each other's files.", ["dir-tmp", "special-sticky"]),
  mcq("filesystem", "Add-on software packages are often installed in:", ["/opt", "/boot", "/dev", "/proc"], 0, "/opt = optional software.", ["dir-opt"]),
  blank("filesystem", "The top of the Linux directory tree is written as ____.", ["/"], "Root directory /. Not to be confused with the root user or /root.", ["dir-root"]),
  mcq("filesystem", "Which is an ABSOLUTE path?", ["Documents/notes.txt", "./notes.txt", "/home/student/notes.txt", "../notes.txt"], 2, "Absolute paths start with /; relative paths start from the current directory.", ["path-absolute", "path-relative"]),
  mcq("filesystem", "In a path, ~ means:", ["The root directory", "Your home directory", "The parent directory", "The current directory"], 1, "~ home, . current, .. parent, / root.", ["path-symbols"]),

  /* ---------------- permissions ---------------- */
  mcq("permissions", "In -rwxr-xr--, the group may:", ["Read, write and execute", "Read and execute", "Read only", "Nothing"], 1, "Owner rwx, group r-x, others r--.", ["perm-ls", "perm-classes"]),
  blank("permissions", "The octal value of rwxr-xr-- is ____.", ["754"], "rwx = 4+2+1 = 7, r-x = 5, r-- = 4.", ["perm-values", "chmod-octal"]),
  blank("permissions", "The octal value of rw-r--r-- is ____.", ["644"], "Common for ordinary files.", ["chmod-octal"]),
  mcq("permissions", "chmod 600 secret.txt gives:", ["rw------- (only the owner reads and writes)", "rwxrwxrwx", "r--r--r--", "rw-rw-rw-"], 0, "6 = rw, 0 = nothing.", ["chmod-octal", "least-privilege"]),
  mcq("permissions", "Which adds execute permission for the owner only?", ["chmod +x file", "chmod u+x file", "chmod o+x file", "chmod 777 file"], 1, "u owner, g group, o others, a all.", ["chmod-plus-minus", "perm-classes"]),
  mcq("permissions", "chmod u=rw,g=r,o= file results in:", ["rw-r-----", "rw-r--r--", "rwxr-----", "rw-------"], 0, "= sets exactly; o= removes everything from others.", ["chmod-equals"]),
  mcq("permissions", "On a DIRECTORY, the x permission lets you:", ["Run it as a program", "Enter it with cd and reach files inside", "List file names", "Delete it"], 1, "r lists names, w creates/deletes entries, x enters/traverses.", ["perm-dir"]),
  mcq("permissions", "./script.sh gives “Permission denied”. The fix is:", ["sudo ./script.sh only", "chmod u+x script.sh", "chown script.sh", "rm script.sh"], 1, "A script needs execute permission.", ["exec-script", "perm-file"]),
  mcq("permissions", "Which changes the owner of report.txt to ama?", ["chmod ama report.txt", "sudo chown ama report.txt", "chgrp ama report.txt", "usermod report.txt ama"], 1, "chown USER FILE; chown USER:GROUP FILE sets both; chgrp changes only the group.", ["cmd-chown", "chown-group", "cmd-chgrp"]),
  blank("permissions", "To apply chmod or chown to a directory and everything inside, add the option ____.", ["-R"], "-R = recursive (capital R).", ["chmod-R", "chown-R"]),
  mcq("permissions", "The SUID bit on /usr/bin/passwd shows up as:", ["-rwsr-xr-x", "-rwxr-sr-x", "drwxrwxrwt", "-rwxr-xr-t"], 0, "s in the owner's x position. The program runs with the owner's (root's) rights.", ["special-suid"]),
  mcq("permissions", "SGID on a shared directory makes new files:", ["Owned by root", "Inherit the directory's group", "Executable", "Read-only"], 1, "That's why team folders use 2770 (drwxrws---).", ["special-sgid", "mode-2770"]),
  mcq("permissions", "The sticky bit on /tmp means:", ["Files are kept forever", "Only a file's owner (or root) can delete it", "Everyone can execute files", "Files inherit the group"], 1, "Shown as t in others' x position: drwxrwxrwt.", ["special-sticky"]),
  blank("permissions", "After chmod 2770 dir, ls -ld shows drwxrws____ (fill in the permissions others get, three characters).", ["---"], "2 = SGID; 770 = rwx for owner and group, nothing for others.", ["mode-2770"]),
  mcq("permissions", "With umask 0022, a new file gets:", ["666", "644", "755", "600"], 1, "Files start at 666 and directories at 777; the umask removes 022 → 644 and 755.", ["cmd-umask"]),

  /* ---------------- processes & packages ---------------- */
  mcq("processes", "A process is:", ["A file on disk", "A running instance of a program", "A user account", "A directory"], 1, "A program is the file; a process is it running, with a PID.", ["proc-def", "proc-pid"]),
  mcq("processes", "Which lists every process with %CPU and %MEM?", ["ps", "ps aux", "jobs", "pstree"], 1, "ps aux (BSD style) or ps -ef (with PPID).", ["ps-aux", "ps-ef"]),
  mcq("processes", "A process in state Z is:", ["Sleeping", "Stopped", "A zombie: finished, waiting for its parent", "Running"], 2, "R running, S sleeping, D uninterruptible, T stopped, Z zombie.", ["proc-states", "zombie"]),
  mcq("processes", "The live, updating view of processes is:", ["ps", "top", "jobs", "free"], 1, "top (or htop after installing it).", ["cmd-top"]),
  mcq("processes", "kill PID sends which signal by default?", ["SIGKILL (9)", "SIGTERM (15)", "SIGINT (2)", "SIGSTOP (19)"], 1, "TERM asks politely; KILL (9) can't be caught or ignored.", ["kill-term", "kill-kill"]),
  mcq("processes", "The safe order for stopping a stuck process is:", ["kill -9 first", "kill -TERM, check with ps, then kill -KILL if needed", "Reboot", "rm the program"], 1, "Give it a chance to clean up first.", ["kill-sequence"]),
  mcq("processes", "Ctrl+Z on a running command:", ["Kills it", "Suspends (stops) it", "Runs it in the background", "Undoes it"], 1, "Then bg resumes it in the background, fg in the foreground.", ["job-ctrl-z", "cmd-bg", "cmd-fg"]),
  mcq("processes", "Which starts a command in the background?", ["command &", "bg command", "command --bg", "& command"], 0, "Then jobs lists it.", ["job-bg", "cmd-jobs"]),
  mcq("processes", "A higher nice value means:", ["Higher priority", "Lower priority", "More memory", "Root only"], 1, "Nice runs from −20 (highest) to 19 (lowest). Only root can lower it.", ["cmd-nice"]),
  mcq("processes", "Which shows memory use in human-readable units?", ["df -h", "free -h", "du -h", "top -h"], 1, "free -h for RAM; df -h for disk space; du for folder sizes.", ["cmd-free", "cmd-df", "cmd-du"]),
  mcq("processes", "Before installing packages on Ubuntu you should run:", ["sudo apt upgrade", "sudo apt update", "apt list", "sudo apt clean"], 1, "update refreshes the package lists; upgrade installs newer versions.", ["apt-update", "apt-upgrade"]),
  blank("processes", "To install htop: sudo apt ____ htop.", ["install"], "apt remove / purge uninstall it.", ["apt-install", "apt-remove"]),

  /* ---------------- shortcuts ---------------- */
  mcq("shortcuts", "On Ubuntu, Ctrl+Alt+T:", ["Opens a terminal", "Locks the screen", "Takes a screenshot", "Opens Settings"], 0, "The standard Ubuntu shortcut for a new terminal window.", ["key-terminal-open"]),
  mcq("shortcuts", "Inside the terminal, copy and paste are:", ["Ctrl+C / Ctrl+V", "Ctrl+Shift+C / Ctrl+Shift+V", "Alt+C / Alt+V", "Super+C / Super+V"], 1, "Ctrl+C is taken: it interrupts the running command.", ["key-copy-paste", "job-ctrl-c"]),
  mcq("shortcuts", "Pressing Tab in the shell:", ["Inserts spaces", "Completes command and file names", "Switches windows", "Runs the command"], 1, "Tab twice lists the choices.", ["key-tab"]),
  mcq("shortcuts", "Ctrl+R in Bash:", ["Reloads the shell", "Searches your command history backwards", "Repeats the last command", "Runs as root"], 1, "Type part of an old command; Ctrl+R again for older matches.", ["key-ctrl-r"]),
  mcq("shortcuts", "Super+L on Ubuntu:", ["Opens a terminal", "Locks the screen", "Logs out immediately", "Opens the file manager"], 1, "Super is the Windows-logo key.", ["key-desktop"]),
  mcq("shortcuts", "Ctrl+A and Ctrl+E on the command line move the cursor to:", ["Start and end of the line", "Previous and next word", "Top and bottom of the screen", "First and last command"], 0, "Ctrl+U cuts before the cursor, Ctrl+K after it.", ["key-line-edit"]),
  mcq("shortcuts", "In nano, ^W:", ["Writes the file", "Searches (Where Is)", "Closes the window", "Cuts a word"], 1, "^O writes out (saves), ^X exits, ^K cuts a line, ^U pastes, ^G help.", ["key-nano"]),
];
