"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import { useInView } from "@/components/anim/useInView";

type Field = { text: string; name: string; meaning: string };
type Preset = { title: string; sep: string; lines: { label: string; fields: Field[] }[] };

const passwd = (u: string, uid: string, gid: string, comment: string, home: string, shell: string, note = ""): Field[] => [
  { text: u, name: "Username", meaning: "The login name." },
  { text: "x", name: "Password", meaning: "x means the password hash is kept in /etc/shadow, which only root can read." },
  { text: uid, name: "UID", meaning: `User ID. ${note || (uid === "0" ? "0 is root, the superuser." : Number(uid) >= 1000 ? "1000 and above: an ordinary (human) user on Ubuntu." : "1–999: a system or service account.")}` },
  { text: gid, name: "GID", meaning: "The primary group's ID. New files this user creates get this group." },
  { text: comment, name: "Comment (GECOS)", meaning: "A description, often the full name. May be empty." },
  { text: home, name: "Home directory", meaning: "Where the user starts after logging in; ~ points here." },
  { text: shell, name: "Login shell", meaning: shell.endsWith("nologin") ? "nologin: this account cannot log in interactively. Typical for services." : "The program started at login." },
];

const PRESETS: Record<string, Preset> = {
  passwd: {
    title: "/etc/passwd",
    sep: ":",
    lines: [
      { label: "student", fields: passwd("student", "1001", "1001", "Student User", "/home/student", "/bin/bash") },
      { label: "root", fields: passwd("root", "0", "0", "root", "/root", "/bin/bash") },
      { label: "syslog", fields: passwd("syslog", "104", "111", "", "/nonexistent", "/usr/sbin/nologin") },
    ],
  },
  ls: {
    title: "ls -l",
    sep: " ",
    lines: [
      {
        label: "assignment.sh",
        fields: [
          { text: "-", name: "File type", meaning: "- is a regular file. d is a directory, l a symbolic link." },
          { text: "rwx", name: "Owner permissions", meaning: "The owner (student) can read, write and execute." },
          { text: "r-x", name: "Group permissions", meaning: "Members of network_students can read and execute, not write." },
          { text: "r--", name: "Others permissions", meaning: "Everyone else can only read." },
          { text: "1", name: "Link count", meaning: "How many names (hard links) point to this file." },
          { text: "student", name: "Owner", meaning: "The user who owns the file." },
          { text: "network_students", name: "Group", meaning: "The file's group." },
          { text: "1200", name: "Size", meaning: "Size in bytes (ls -lh shows 1.2K)." },
          { text: "Nov 13", name: "Modified", meaning: "Last modification time." },
          { text: "assignment.sh", name: "Name", meaning: "The file's name." },
        ],
      },
      {
        label: "/shared/network_project",
        fields: [
          { text: "d", name: "File type", meaning: "d: a directory." },
          { text: "rwx", name: "Owner permissions", meaning: "root can list, create/delete entries and enter." },
          { text: "rws", name: "Group permissions", meaning: "rwx for the group, and s in the execute place: the SGID bit. New files inside inherit the group network_students." },
          { text: "---", name: "Others permissions", meaning: "Everyone else: no access at all." },
          { text: "2", name: "Link count", meaning: "A directory has at least 2 (its name and its own '.')." },
          { text: "root", name: "Owner", meaning: "Owned by root." },
          { text: "network_students", name: "Group", meaning: "The collaborating group." },
          { text: "4096", name: "Size", meaning: "Directories usually show one 4 KB block." },
          { text: "Nov 27", name: "Modified", meaning: "When an entry was last added or removed." },
          { text: "network_project", name: "Name", meaning: "Mode 2770 in octal." },
        ],
      },
    ],
  },
  group: {
    title: "/etc/group",
    sep: ":",
    lines: [
      {
        label: "network_students",
        fields: [
          { text: "network_students", name: "Group name", meaning: "The group's name." },
          { text: "x", name: "Password", meaning: "Group passwords (rarely used) are kept in /etc/gshadow." },
          { text: "1004", name: "GID", meaning: "The group ID." },
          { text: "student1,student2", name: "Members", meaning: "Users with this as a supplementary group. A user's primary group is not listed here; it comes from /etc/passwd." },
        ],
      },
      {
        label: "sudo",
        fields: [
          { text: "sudo", name: "Group name", meaning: "Members may run commands as root with sudo." },
          { text: "x", name: "Password", meaning: "See /etc/gshadow." },
          { text: "27", name: "GID", meaning: "Ubuntu's sudo group is always 27." },
          { text: "student", name: "Members", meaning: "The first user created at install time is added here." },
        ],
      },
    ],
  },
  shadow: {
    title: "/etc/shadow",
    sep: ":",
    lines: [
      {
        label: "student",
        fields: [
          { text: "student", name: "Username", meaning: "Matches the entry in /etc/passwd." },
          { text: "$y$j9T$Q2…", name: "Password hash", meaning: "A salted hash ($y$ = yescrypt), never the password itself. ! or * means no password login." },
          { text: "20430", name: "Last change", meaning: "Days since 1 Jan 1970 that the password was last changed." },
          { text: "0", name: "Minimum age", meaning: "Days before the password may be changed again." },
          { text: "99999", name: "Maximum age", meaning: "Days before it must be changed (99999 ≈ never)." },
          { text: "7", name: "Warning", meaning: "Days of warning before it expires." },
          { text: "", name: "Inactive / expiry", meaning: "Empty: no inactivity limit or account expiry set." },
        ],
      },
    ],
  },
  fstab: {
    title: "/etc/fstab",
    sep: " ",
    lines: [
      {
        label: "root filesystem",
        fields: [
          { text: "UUID=3f1c…", name: "Device", meaning: "Which filesystem: by UUID (stable) rather than /dev/sda2 (can change)." },
          { text: "/", name: "Mount point", meaning: "Where it appears in the directory tree." },
          { text: "ext4", name: "Type", meaning: "The filesystem type: Ubuntu's default." },
          { text: "defaults", name: "Options", meaning: "rw, suid, dev, exec, auto, nouser, async." },
          { text: "0", name: "Dump", meaning: "0: the old dump backup tool ignores it." },
          { text: "1", name: "Pass", meaning: "fsck order at boot: 1 for the root filesystem, 2 for others, 0 to skip." },
        ],
      },
      {
        label: "data disk",
        fields: [
          { text: "/dev/sdb1", name: "Device", meaning: "The first partition on the second disk." },
          { text: "/data", name: "Mount point", meaning: "The directory must exist first (sudo mkdir /data)." },
          { text: "ext4", name: "Type", meaning: "Filesystem type." },
          { text: "defaults,noatime", name: "Options", meaning: "noatime skips updating access times: less disk writing." },
          { text: "0", name: "Dump", meaning: "Not backed up by dump." },
          { text: "2", name: "Pass", meaning: "Checked after the root filesystem." },
        ],
      },
    ],
  },
};

/**
 * Splits a system line (/etc/passwd, ls -l, /etc/group, /etc/shadow, /etc/fstab) into its
 * fields. Hover or tap a field to see what it means; the separators fade into the background.
 */
export default function FieldDecoder({ kind = "passwd" }: { kind?: keyof typeof PRESETS | string }) {
  const preset = PRESETS[kind] ?? PRESETS.passwd;
  const [line, setLine] = useState(0);
  const [field, setField] = useState(0);
  const root = useRef<HTMLElement>(null);
  const inView = useInView(root);
  const fields = preset.lines[line].fields;
  const f = fields[Math.min(field, fields.length - 1)];

  useGSAP(
    () => {
      if (!inView || prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.from(q(".fd-field"), { autoAlpha: 0, y: 10, duration: 0.3, stagger: 0.05, ease: "power2.out" });
    },
    { scope: root, dependencies: [inView, line] }
  );
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.fromTo(q(".fd-info"), { autoAlpha: 0, x: -6 }, { autoAlpha: 1, x: 0, duration: 0.25 });
    },
    { scope: root, dependencies: [field, line] }
  );

  return (
    <figure ref={root} className="not-prose my-6 space-y-3 rounded-[var(--radius-md)] border border-card-border bg-muted p-4 sm:p-5" aria-label={`${preset.title} field decoder`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-sm font-semibold text-heading">{preset.title}</p>
        {preset.lines.length > 1 && (
          <div className="flex gap-1" role="group" aria-label="Example lines">
            {preset.lines.map((l, i) => (
              <button
                key={l.label}
                type="button"
                aria-pressed={line === i}
                onClick={() => {
                  setLine(i);
                  setField(0);
                }}
                className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${line === i ? "border-accent bg-accent text-white" : "border-card-border bg-card text-body"}`}
              >
                {l.label}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="overflow-x-auto rounded-[var(--radius-sm)] bg-[#16171f] p-3">
        <p className="whitespace-nowrap font-mono text-sm sm:text-base">
          {fields.map((x, i) => (
            <span key={`${line}-${i}`}>
              {i > 0 && <span className="text-[#5d6175]">{preset.sep === " " ? " " : preset.sep}</span>}
              <button
                type="button"
                onMouseEnter={() => setField(i)}
                onFocus={() => setField(i)}
                onClick={() => setField(i)}
                aria-label={`${x.name}: ${x.text || "(empty)"}`}
                className={`fd-field rounded px-0.5 transition-colors ${i === field ? "bg-[#fde047] text-[#16171f]" : "text-[#e4e6ee] hover:bg-[#2b2d3a]"}`}
              >
                {x.text || "∅"}
              </button>
            </span>
          ))}
        </p>
      </div>
      <div className="fd-info min-h-14 rounded-[var(--radius-sm)] border border-card-border bg-card px-3 py-2 text-sm" aria-live="polite">
        <span className="mr-2 inline-block rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-white">
          Field {field + 1}
        </span>
        <strong className="text-heading">{f.name}.</strong> <span className="text-body">{f.meaning}</span>
      </div>
    </figure>
  );
}
