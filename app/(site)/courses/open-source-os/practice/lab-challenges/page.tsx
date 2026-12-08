import type { Metadata } from "next";
import Link from "next/link";
import LinuxTerminal from "@/components/linux/LinuxTerminal";

export const metadata: Metadata = {
  title: "Lab challenges — Open-Source Operating Systems",
  description: "The CSM 255 practicals in a practice Ubuntu terminal that checks each task as you complete it.",
};

const CHALLENGES: { lab: string; heading: string; text: string; height?: number }[] = [
  { lab: "system-info", heading: "Week 1: identify your system", text: "Find the Ubuntu release, the kernel version and who you are logged in as.", height: 260 },
  { lab: "navigation", heading: "Week 2: find your way around", text: "Move around the filesystem tree with pwd, ls and cd." },
  { lab: "file-management", heading: "Week 2: build a workspace", text: "Create, copy, rename and delete files and directories." },
  { lab: "text-processing", heading: "Week 3: pipelines and text", text: "Answer questions about a student list and a web server log with wildcards, grep, sort and redirection." },
  { lab: "permissions", heading: "Week 4: permissions", text: "Set modes in octal and symbolic form, and find a SUID program." },
  { lab: "cyber-challenge", heading: "Week 4: the independent challenge", text: "Set up a shared cybersecurity folder with a group, SGID and a protected report, then prove an outsider is refused.", height: 380 },
  { lab: "scripting", heading: "Week 10: your first script", text: "Write a script, see why it needs execute permission, and run it." },
];

export default function LinuxLabChallengesPage() {
  return (
    <div className="flex flex-1 flex-col">
      <main id="main-content" className="mx-auto w-full max-w-[1000px] flex-1 space-y-10 px-4 py-8 sm:px-8">
        <div className="space-y-2">
          <Link href="/courses/open-source-os" className="text-sm font-medium text-accent hover:underline">
            ◀ Back to the course
          </Link>
          <h1 className="text-3xl font-semibold text-heading">Lab challenges</h1>
          <p className="max-w-3xl text-body">
            The practicals from the course outline, in a practice Ubuntu terminal that runs in your browser. Each task ticks itself off when
            the terminal sees it done. Nothing here touches a real computer, so experiment freely: reload the page to start again.
          </p>
        </div>

        {CHALLENGES.map((c) => (
          <section key={c.lab} aria-labelledby={`lab-${c.lab}`} className="space-y-3">
            <h2 id={`lab-${c.lab}`} className="text-xl font-semibold text-heading">
              {c.heading}
            </h2>
            <p className="text-body">{c.text}</p>
            <LinuxTerminal lab={c.lab} height={c.height} />
          </section>
        ))}
      </main>
    </div>
  );
}
