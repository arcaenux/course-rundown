"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import { useInView } from "@/components/anim/useInView";

type Dir = { path: string; what: string; eg?: string; children?: Dir[] };

const TREE: Dir = {
  path: "/",
  what: "The root directory: the top of the single directory tree. Every file and directory hangs below it, even other disks (they are mounted inside it).",
  children: [
    { path: "/bin", what: "Essential command binaries. On Ubuntu it is a link to /usr/bin.", eg: "ls, cp, bash" },
    { path: "/boot", what: "Files needed to boot: the kernel image and the initial ramdisk, plus GRUB's files.", eg: "vmlinuz-6.8.0-49-generic" },
    { path: "/dev", what: "Device files: the kernel shows each device as a file.", eg: "/dev/sda (first disk), /dev/null, /dev/tty" },
    { path: "/etc", what: "System-wide configuration, as plain text files.", eg: "passwd, group, shadow, hostname, fstab, ssh/sshd_config" },
    {
      path: "/home",
      what: "Personal directories and user files: one per ordinary user.",
      eg: "/home/student",
      children: [{ path: "/home/student", what: "Your home directory, also written ~. Your documents, projects and hidden settings files (.bashrc) live here.", eg: "Documents, Downloads, .bashrc" }],
    },
    { path: "/media", what: "Where removable media (USB drives, DVDs) are mounted automatically.", eg: "/media/student/USB" },
    { path: "/mnt", what: "A place for temporarily mounting filesystems by hand.", eg: "mount /dev/sdb1 /mnt" },
    { path: "/opt", what: "Optional add-on software packages from third parties.", eg: "/opt/google/chrome" },
    { path: "/proc", what: "A virtual filesystem with live information about processes and the kernel. Nothing here is stored on disk.", eg: "/proc/cpuinfo, /proc/version, /proc/1/" },
    { path: "/root", what: "The root user's home directory (not to be confused with /).", eg: "only root can enter it" },
    { path: "/srv", what: "Data for services this machine provides.", eg: "/srv/ftp, /srv/www" },
    { path: "/sys", what: "A virtual filesystem describing devices, drivers and kernel settings.", eg: "/sys/class/net" },
    { path: "/tmp", what: "Temporary files, emptied at reboot. Everyone can write here; the sticky bit stops users deleting each other's files.", eg: "drwxrwxrwt" },
    {
      path: "/usr",
      what: "Installed programs, libraries and shared resources: most of the software on the system.",
      children: [
        { path: "/usr/bin", what: "Most user commands.", eg: "ls, grep, python3, nano" },
        { path: "/usr/lib", what: "Libraries the programs use.", eg: "libc.so.6" },
        { path: "/usr/share", what: "Architecture-independent data: documentation, icons, man pages.", eg: "/usr/share/man" },
        { path: "/usr/local", what: "Software you compile or install by hand, kept apart from the package manager's.", eg: "/usr/local/bin" },
      ],
    },
    {
      path: "/var",
      what: "Variable data that changes while the system runs.",
      children: [
        { path: "/var/log", what: "Log files: the first place to look when something goes wrong.", eg: "syslog, auth.log, dpkg.log" },
        { path: "/var/cache", what: "Cached data that can be regenerated.", eg: "/var/cache/apt/archives" },
        { path: "/var/www", what: "Web pages served by a web server such as Apache or nginx.", eg: "/var/www/html/index.html" },
      ],
    },
  ],
};

function flatten(d: Dir, depth = 0, out: { d: Dir; depth: number }[] = []) {
  out.push({ d, depth });
  d.children?.forEach((c) => flatten(c, depth + 1, out));
  return out;
}

function relative(from: string, to: string): string {
  const a = from.split("/").filter(Boolean);
  const b = to.split("/").filter(Boolean);
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const up = a.slice(i).map(() => "..");
  const down = b.slice(i);
  const rel = [...up, ...down].join("/");
  return rel || ".";
}

const name = (p: string) => (p === "/" ? "/" : p.split("/").pop() + "/");

/**
 * The Filesystem Hierarchy Standard as a clickable tree. Pick a directory to read what
 * it is for; mark one as "you are here" to see the absolute and relative paths between them.
 */
export default function FilesystemTree() {
  const root = useRef<HTMLElement>(null);
  const inView = useInView(root);
  const [open, setOpen] = useState<Record<string, boolean>>({ "/": true, "/home": true });
  const [sel, setSel] = useState("/etc");
  const [here, setHere] = useState("/home/student");

  const rows = flatten(TREE).filter(({ d }) => {
    const parts = d.path.split("/").filter(Boolean);
    for (let i = 0; i < parts.length; i++) {
      const anc = "/" + parts.slice(0, i).join("/");
      if (!open[anc === "/" ? "/" : anc]) return false;
    }
    return true;
  });

  useGSAP(
    () => {
      if (!inView || prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.from(q(".ft-row"), { autoAlpha: 0, x: -12, duration: 0.35, stagger: 0.03, ease: "power2.out" });
    },
    { scope: root, dependencies: [inView] }
  );
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const q = gsap.utils.selector(root);
      gsap.fromTo(q(".ft-info"), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.3 });
      gsap.fromTo(q(".ft-path"), { scale: 0.96 }, { scale: 1, duration: 0.3, ease: "back.out(3)" });
    },
    { scope: root, dependencies: [sel, here] }
  );

  const info = flatten(TREE).find((x) => x.d.path === sel)!.d;

  return (
    <figure ref={root} className="not-prose my-6 grid gap-4 rounded-[var(--radius-md)] border border-card-border bg-muted p-4 sm:p-5 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]" aria-label="Linux filesystem hierarchy explorer">
      <ul className="space-y-0.5 font-mono text-sm" role="tree" aria-label="Directory tree">
        {rows.map(({ d, depth }) => {
          const hasKids = !!d.children?.length;
          const isOpen = !!open[d.path];
          return (
            <li key={d.path} role="treeitem" aria-expanded={hasKids ? isOpen : undefined} aria-selected={sel === d.path} className="ft-row flex items-center gap-1" style={{ paddingLeft: depth * 16 }}>
              {hasKids ? (
                <button type="button" aria-label={isOpen ? `Collapse ${d.path}` : `Expand ${d.path}`} onClick={() => setOpen((o) => ({ ...o, [d.path]: !isOpen }))} className="w-5 text-secondary hover:text-accent">
                  {isOpen ? "▾" : "▸"}
                </button>
              ) : (
                <span className="w-5" aria-hidden="true" />
              )}
              <button
                type="button"
                onClick={() => setSel(d.path)}
                className={`rounded px-1.5 py-0.5 text-left ${sel === d.path ? "bg-accent text-white" : "font-semibold text-accent hover:bg-card"}`}
              >
                {name(d.path)}
              </button>
              {here === d.path && <span className="text-[0.65rem] font-sans font-semibold uppercase text-success">you</span>}
            </li>
          );
        })}
      </ul>
      <div className="space-y-3">
        <div className="ft-info space-y-1 rounded-[var(--radius-sm)] border border-card-border bg-card p-3">
          <p className="font-mono text-lg font-bold text-heading">{info.path}</p>
          <p className="text-sm text-body">{info.what}</p>
          {info.eg && <p className="text-xs text-secondary">e.g. {info.eg}</p>}
          <button type="button" onClick={() => setHere(info.path)} className="mt-1 text-xs font-semibold text-accent hover:underline">
            Mark as &ldquo;you are here&rdquo;
          </button>
        </div>
        <div className="grid gap-2 text-sm sm:grid-cols-2">
          <div className="rounded-[var(--radius-sm)] border border-card-border bg-card p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary">Absolute path</p>
            <p className="ft-path font-mono font-semibold text-heading">cd {info.path}</p>
            <p className="mt-1 text-xs text-secondary">Starts at /, so it works from anywhere.</p>
          </div>
          <div className="rounded-[var(--radius-sm)] border border-card-border bg-card p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-secondary">Relative path from {here}</p>
            <p className="ft-path font-mono font-semibold text-heading">cd {relative(here, info.path)}</p>
            <p className="mt-1 text-xs text-secondary">Starts where you are: .. means the parent.</p>
          </div>
        </div>
      </div>
    </figure>
  );
}
