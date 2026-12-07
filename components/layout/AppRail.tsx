"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { LogoMark } from "@/components/brand/Logo";
import CourseIcon from "@/components/course/CourseIcon";
import type { Course } from "@/lib/content/manifest";

type RailCourse = Pick<Course, "slug" | "title" | "icon">;

function RailLink({ href, label, active, children }: { href: string; label: string; active: boolean; children: ReactNode }) {
  return (
    <li>
      <Link
        href={href}
        aria-label={label}
        aria-current={active ? "page" : undefined}
        title={label}
        className={`group relative flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] transition-colors ${
          active ? "bg-ink text-ink-contrast" : "text-secondary hover:bg-muted hover:text-heading"
        }`}
      >
        {children}
        {/* Name on hover or keyboard focus, so icons are never a guessing game. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-[var(--radius-sm)] bg-ink px-2.5 py-1 text-xs font-medium text-ink-contrast opacity-0 shadow-[var(--shadow-md)] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          {label}
        </span>
      </Link>
    </li>
  );
}

const icon = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

/** Desktop navigation: a slim icon rail on the left (hidden below lg, where the header carries the links). */
export default function AppRail({ courses }: { courses: RailCourse[] }) {
  const pathname = usePathname();
  const inCourse = (slug: string) => pathname === `/courses/${slug}` || pathname.startsWith(`/courses/${slug}/`);

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[var(--rail-width)] flex-col items-center border-r border-card-border bg-card py-3 lg:flex">
      <Link href="/" aria-label="Course Rundown home" className="mb-4 rounded-[var(--radius-md)]">
        <LogoMark size={44} />
      </Link>
      <nav aria-label="Main" className="flex min-h-0 flex-1 flex-col items-center">
        <ul className="flex flex-col items-center gap-1.5">
          <RailLink href="/" label="Dashboard" active={pathname === "/"}>
            <svg {...icon}>
              <rect x="3" y="3" width="7.5" height="9" rx="2" />
              <rect x="13.5" y="3" width="7.5" height="5" rx="2" />
              <rect x="13.5" y="11" width="7.5" height="10" rx="2" />
              <rect x="3" y="15" width="7.5" height="6" rx="2" />
            </svg>
          </RailLink>
          <RailLink href="/courses" label="All courses" active={pathname === "/courses"}>
            <svg {...icon}>
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
            </svg>
          </RailLink>
          <RailLink href="/search" label="Search" active={pathname === "/search"}>
            <svg {...icon}>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </RailLink>
        </ul>
        <div aria-hidden="true" className="my-3 h-px w-8 bg-card-border" />
        <ul aria-label="Courses" className="flex flex-col items-center gap-1.5">
          {courses.map((c) => (
            <RailLink key={c.slug} href={`/courses/${c.slug}`} label={c.title} active={inCourse(c.slug)}>
              <CourseIcon name={c.icon} size={20} />
            </RailLink>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
