"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, prefersReducedMotion } from "@/components/anim/gsap";
import { useInView } from "@/components/anim/useInView";
import StepControls from "@/components/anim/StepControls";

const LAYERS = [
  {
    id: "apps",
    name: "User applications",
    eg: "Firefox · LibreOffice · VS Code · Terminal",
    detail: "The programs people use. They never touch hardware directly; they ask the layers below for everything.",
    y: 20,
    fill: "var(--accent-bg)",
  },
  {
    id: "user",
    name: "User space",
    eg: "Bash shell · ls, cp, mkdir · libraries (glibc) · services",
    detail: "Most software runs here, without special privileges: shells, the GNU utilities, libraries and many system services. A program in user space crashes alone; it cannot take the kernel down with it.",
    y: 110,
    fill: "var(--info-bg)",
  },
  {
    id: "kernel",
    name: "Linux kernel",
    eg: "Processes · memory · devices · filesystems · networking · security",
    detail: "The core of the operating system. It schedules processes, gives out and protects memory, drives hardware through device drivers, organises files on storage, implements networking and enforces access control. Programs reach it only through system calls.",
    y: 200,
    fill: "var(--warning-bg)",
  },
  {
    id: "hw",
    name: "Hardware",
    eg: "CPU · RAM · storage · network interfaces",
    detail: "The physical machine. Only the kernel (through its drivers) talks to it.",
    y: 290,
    fill: "var(--muted)",
  },
];

const STEPS = [
  { title: "1. You type a command", text: "In the terminal you type ls -l /home and press Enter. The terminal only collects keystrokes and shows text.", at: "apps", label: "ls -l /home ⏎" },
  { title: "2. The shell interprets it", text: "Bash splits the line into the command ls, the option -l and the argument /home, finds the program /usr/bin/ls and starts it.", at: "user", label: "bash: run /usr/bin/ls" },
  { title: "3. The program asks for services", text: "ls cannot read the disk itself. It makes system calls (openat, getdents, statx) asking the kernel for the directory's entries and their details.", at: "user", label: "ls → system calls" },
  { title: "4. The kernel mediates access", text: "The kernel checks permissions, then its filesystem code and the disk driver fetch the directory from storage.", at: "kernel", label: "kernel: check + read" },
  { title: "5. The device does the work", text: "The storage device returns the blocks that hold /home's directory entries.", at: "hw", label: "disk blocks" },
  { title: "6. Output appears", text: "The answer travels back up: kernel → ls, which formats the long listing → the terminal, which displays it. ls is a user-space utility, not part of the kernel.", at: "apps", label: "drwxr-xr-x … student" },
];

/**
 * The layers of an Ubuntu system, drawn as a stack. Step through (or play) what happens
 * when you run `ls -l /home`: a token travels from the terminal down to the disk and back.
 * Click any layer to read what it does.
 */
export default function ArchitectureStack() {
  const root = useRef<HTMLElement>(null);
  const inView = useInView(root);
  const [step, setStep] = useState(0);
  const [focus, setFocus] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);

  const layerY = (id: string) => LAYERS.find((l) => l.id === id)!.y;

  useGSAP(
    () => {
      if (!inView) return;
      const q = gsap.utils.selector(root);
      if (prefersReducedMotion()) return;
      gsap.from(q(".as-layer"), { autoAlpha: 0, y: 24, duration: 0.6, stagger: 0.12, ease: "power3.out" });
      gsap.fromTo(q(".as-link"), { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.6, delay: 0.5, stagger: 0.1 });
    },
    { scope: root, dependencies: [inView] }
  );

  // Move the request token to the current step's layer.
  useGSAP(
    () => {
      const q = gsap.utils.selector(root);
      const s = STEPS[step];
      const y = layerY(s.at) + 40;
      const goingUp = step === STEPS.length - 1;
      const dur = prefersReducedMotion() ? 0 : 0.7;
      gsap.to(q(".as-token"), { y, x: goingUp ? 520 : 470, duration: dur, ease: "power2.inOut" });
      gsap.to(q(".as-trail"), { attr: { y2: y }, duration: dur, ease: "power2.inOut" });
      q(".as-layer").forEach((el) => {
        const on = el.getAttribute("data-id") === s.at;
        gsap.to(el.querySelector("rect"), { strokeWidth: on ? 3 : 1, duration: 0.3 });
      });
      if (!prefersReducedMotion()) gsap.fromTo(q(".as-caption"), { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.35 });
    },
    { scope: root, dependencies: [step] }
  );

  // Autoplay
  useGSAP(
    () => {
      if (!playing) return;
      const id = window.setInterval(() => {
        setStep((s) => {
          if (s >= STEPS.length - 1) {
            setPlaying(false);
            return s;
          }
          return s + 1;
        });
      }, 1800);
      return () => window.clearInterval(id);
    },
    { dependencies: [playing] }
  );

  const s = STEPS[step];
  const info = focus ? LAYERS.find((l) => l.id === focus)! : null;

  return (
    <figure ref={root} className="not-prose my-6 space-y-3 rounded-[var(--radius-md)] border border-card-border bg-card p-3 sm:p-4" aria-label="Ubuntu architecture: applications, user space, kernel and hardware">
      <svg viewBox="0 0 640 380" className="h-auto w-full" role="img" aria-label={`${s.title}. ${s.text}`}>
        <defs>
          <marker id="as-arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10z" fill="var(--secondary)" />
          </marker>
        </defs>
        {LAYERS.slice(0, -1).map((l) => (
          <line key={l.id} className="as-link" x1={230} y1={l.y + 70} x2={230} y2={l.y + 90} stroke="var(--secondary)" strokeWidth={1.5} markerEnd="url(#as-arrow)" markerStart="url(#as-arrow)" />
        ))}
        {LAYERS.map((l) => (
          <g
            key={l.id}
            className="as-layer cursor-pointer"
            data-id={l.id}
            role="button"
            tabIndex={0}
            aria-label={`${l.name}: ${l.eg}`}
            onClick={() => setFocus(focus === l.id ? null : l.id)}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setFocus(focus === l.id ? null : l.id)}
          >
            <rect x={20} y={l.y} width={420} height={70} rx={10} fill={l.fill} stroke={focus === l.id ? "var(--accent)" : "var(--heading)"} strokeWidth={1} />
            <text x={40} y={l.y + 30} fontSize={16} fontWeight={700} fill="var(--heading)">
              {l.name}
            </text>
            <text x={40} y={l.y + 52} fontSize={12} fill="var(--secondary)">
              {l.eg}
            </text>
          </g>
        ))}
        <text x={540} y={32} textAnchor="middle" fontSize={12} fill="var(--secondary)">
          the request
        </text>
        <line className="as-trail" x1={470} y1={60} x2={470} y2={60} stroke="var(--accent)" strokeWidth={2} strokeDasharray="4 4" />
        <g className="as-token" transform="translate(470,60)">
          <circle r={10} fill="var(--highlight)" stroke="var(--ink)" strokeWidth={1.5} />
        </g>
        <text className="as-caption" x={600} y={layerY(s.at) + 44} textAnchor="end" fontSize={12} fontWeight={600} fill="var(--accent)">
          {s.label}
        </text>
      </svg>
      <div className="min-h-16 rounded-[var(--radius-sm)] bg-muted px-3 py-2 text-sm text-body" aria-live="polite">
        {info ? (
          <>
            <strong className="text-heading">{info.name}.</strong> {info.detail}
          </>
        ) : (
          <>
            <strong className="text-heading">{s.title}.</strong> {s.text}
          </>
        )}
      </div>
      <StepControls
        step={step}
        total={STEPS.length}
        onStep={(n) => {
          setFocus(null);
          setStep(n);
        }}
        onReplay={() => {
          setFocus(null);
          setStep(0);
        }}
        playing={playing}
        onPlay={() => {
          setFocus(null);
          if (step >= STEPS.length - 1) setStep(0);
          setPlaying((p) => !p);
        }}
        label="Running ls -l /home"
      />
      <figcaption className="text-sm text-secondary">Click a layer to read what it does, or step through one command&apos;s journey.</figcaption>
    </figure>
  );
}
