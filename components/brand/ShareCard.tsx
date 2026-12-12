/**
 * The link-preview cards (Open Graph / Twitter images) shown when a Course
 * Rundown link is shared on WhatsApp, X, Facebook, Slack, Telegram and so on.
 *
 * Rendered by next/og (Satori) into a 1200×630 PNG, so only flexbox layout and
 * inline styles are used, and colours are literal hex values (no CSS variables).
 * WhatsApp sometimes crops the preview to a centred square, so the logo and the
 * main words sit in the middle of the card.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { ReactNode } from "react";

export const SHARE_SIZE = { width: 1200, height: 630 };

const INK = "#1c1a17";
const PAPER = "#fdfbf6";
const MUTED = "#a8a296";
const YELLOW = "#f6c343";
const ACCENT = "#a5b4fc";

export async function shareFonts() {
  const dir = path.join(process.cwd(), "node_modules", "geist", "dist", "fonts", "geist-sans");
  const [regular, semibold, bold] = await Promise.all(
    ["Geist-Regular.ttf", "Geist-SemiBold.ttf", "Geist-Bold.ttf"].map((f) => readFile(path.join(dir, f)))
  );
  return [
    { name: "Geist", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Geist", data: semibold, weight: 600 as const, style: "normal" as const },
    { name: "Geist", data: bold, weight: 700 as const, style: "normal" as const },
  ];
}

/** The logo mark at any size, with the brand's fixed (dark-tile) colours. */
export function ShareMark({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40">
      <rect width="40" height="40" rx="11" fill={PAPER} />
      <path d="M11 29.5C11 23 21 27 20 20.5S29 18.5 29 11.5" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" opacity="0.4" />
      <circle cx="11" cy="29.5" r="3.1" fill={INK} />
      <circle cx="20" cy="20.5" r="2.6" fill={INK} />
      <circle cx="29" cy="11.5" r="4.6" fill={YELLOW} />
      <path d="m27 11.6 1.4 1.4 2.7-2.9" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The faint route in the background: the logo's path, drawn across the whole card. */
function Backdrop({ tint }: { tint: string }) {
  return (
    <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", top: 0, left: 0 }}>
      <defs>
        <pattern id="dots" width="28" height="28" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.4" fill={PAPER} opacity="0.07" />
        </pattern>
        <radialGradient id="glow" cx="50%" cy="42%" r="60%">
          <stop offset="0%" stopColor={tint} stopOpacity="0.20" />
          <stop offset="100%" stopColor={INK} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1200" height="630" fill="url(#dots)" />
      <rect width="1200" height="630" fill="url(#glow)" />
      <path d="M-40 560 C 180 440, 330 600, 470 470 S 760 330, 860 250 S 1100 120, 1260 60" fill="none" stroke={PAPER} strokeOpacity="0.10" strokeWidth="26" strokeLinecap="round" />
      <path d="M-40 560 C 180 440, 330 600, 470 470 S 760 330, 860 250 S 1100 120, 1260 60" fill="none" stroke={tint} strokeOpacity="0.55" strokeWidth="3" strokeDasharray="2 16" strokeLinecap="round" />
      <circle cx="120" cy="505" r="12" fill={PAPER} fillOpacity="0.18" />
      <circle cx="470" cy="470" r="10" fill={PAPER} fillOpacity="0.18" />
      <circle cx="1080" cy="128" r="22" fill={YELLOW} fillOpacity="0.9" />
      <path d="m1070 128 7 7 13-14" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Frame({ tint, children }: { tint: string; children: ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        backgroundColor: INK,
        fontFamily: "Geist",
        color: PAPER,
      }}
    >
      <Backdrop tint={tint} />
      {/* A coloured strip along the bottom edge, in the course's tint. */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 10, backgroundColor: tint, display: "flex" }} />
      {children}
    </div>
  );
}

const chip = (bg: string, fg: string) => ({
  display: "flex",
  alignItems: "center",
  padding: "8px 18px",
  borderRadius: 999,
  backgroundColor: bg,
  color: fg,
  fontSize: 22,
  fontWeight: 600,
});

/** The site-wide card: the logo, the name, what it is, and the courses inside. */
export function SiteShareCard({ courses, lessons }: { courses: { code?: string; title: string }[]; lessons: number }) {
  return (
    <Frame tint={ACCENT}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: "100%", padding: "0 80px" }}>
        <ShareMark size={128} />
        <div style={{ display: "flex", marginTop: 30, fontSize: 84, letterSpacing: "-0.03em", lineHeight: 1 }}>
          <span style={{ fontWeight: 700 }}>Course</span>
          <span style={{ fontWeight: 400, color: MUTED, marginLeft: 22 }}>Rundown</span>
        </div>
        <div style={{ display: "flex", marginTop: 22, fontSize: 32, color: "#d6d1c6", textAlign: "center" }}>
          Interactive lessons, animated diagrams &amp; past questions
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12, marginTop: 40, maxWidth: 1000 }}>
          {courses.map((c) => (
            <div key={c.title} style={chip("rgba(253,251,246,0.08)", PAPER)}>
              {c.code ?? c.title}
            </div>
          ))}
          <div style={chip(YELLOW, INK)}>{lessons} lessons</div>
        </div>
      </div>
    </Frame>
  );
}

/** One course's card: its code, title, tagline and size, in its own colour. */
export function CourseShareCard({
  code,
  title,
  tagline,
  tint,
  icon,
  lessons,
  modules,
  practice,
}: {
  code?: string;
  title: string;
  tagline: string;
  tint: string;
  icon: ReactNode;
  lessons: number;
  modules: number;
  practice: number;
}) {
  const stats = [`${lessons} lessons`, `${modules} modules`, ...(practice ? [`${practice} practice set${practice === 1 ? "" : "s"}`] : [])];
  return (
    <Frame tint={tint}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", padding: "64px 80px 72px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <ShareMark size={60} />
          <div style={{ display: "flex", fontSize: 34, letterSpacing: "-0.02em" }}>
            <span style={{ fontWeight: 700 }}>Course</span>
            <span style={{ fontWeight: 400, color: MUTED, marginLeft: 10 }}>Rundown</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 76,
                height: 76,
                borderRadius: 22,
                backgroundColor: "rgba(253,251,246,0.08)",
                color: tint,
              }}
            >
              {icon}
            </div>
            {code && <div style={{ ...chip(tint, INK), fontSize: 28, padding: "10px 22px" }}>{code}</div>}
          </div>
          <div style={{ display: "flex", marginTop: 26, fontSize: title.length > 34 ? 62 : 74, fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.05, maxWidth: 1000 }}>
            {title}
          </div>
          <div style={{ display: "flex", marginTop: 18, fontSize: 32, color: "#d6d1c6" }}>{tagline}</div>
        </div>

        <div style={{ display: "flex", justifyContent: "center", gap: 12 }}>
          {stats.map((s) => (
            <div key={s} style={chip("rgba(253,251,246,0.08)", PAPER)}>
              {s}
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

/** A lesson or practice page's card: what it is, its title, and the course it belongs to, in the course's colour. */
export function PageShareCard({
  kicker,
  title,
  summary,
  courseCode,
  courseTitle,
  tint,
  icon,
}: {
  kicker: string;
  title: string;
  summary?: string;
  courseCode?: string;
  courseTitle: string;
  tint: string;
  icon: ReactNode;
}) {
  const size = title.length > 60 ? 52 : title.length > 36 ? 62 : 72;
  const short = summary && summary.length > 150 ? summary.slice(0, summary.lastIndexOf(" ", 147)) + "…" : summary;
  return (
    <Frame tint={tint}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", padding: "60px 80px 64px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <ShareMark size={54} />
            <div style={{ display: "flex", fontSize: 30, letterSpacing: "-0.02em" }}>
              <span style={{ fontWeight: 700 }}>Course</span>
              <span style={{ fontWeight: 400, color: MUTED, marginLeft: 9 }}>Rundown</span>
            </div>
          </div>
          <div style={{ ...chip(tint, INK), fontSize: 24 }}>{kicker}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: size, fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.06, maxWidth: 1040 }}>{title}</div>
          {short && <div style={{ display: "flex", marginTop: 20, fontSize: 28, lineHeight: 1.35, color: "#d6d1c6", maxWidth: 1000 }}>{short}</div>}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 60,
              height: 60,
              borderRadius: 18,
              backgroundColor: "rgba(253,251,246,0.08)",
              color: tint,
            }}
          >
            {icon}
          </div>
          {courseCode && <div style={{ ...chip("rgba(253,251,246,0.08)", PAPER), fontSize: 24 }}>{courseCode}</div>}
          <div style={{ display: "flex", fontSize: 28, color: "#d6d1c6" }}>{courseTitle}</div>
        </div>
      </div>
    </Frame>
  );
}

/** Course tints as used on dark backgrounds (the dark-theme values in globals.css). */
export const SHARE_TINTS: Record<string, string> = {
  cpp: "#a5b4fc",
  network: "#5eead4",
  econs: "#fbbf24",
  graph: "#f9a8d4",
  stats: "#93c5fd",
  comms: "#c4b5fd",
  chip: "#fcd34d",
  java: "#fca5a5",
  database: "#67e8f9",
  terminal: "#fdba74",
  matrix: "#86efac",
};
