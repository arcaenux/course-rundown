import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Course Rundown — learn by doing", template: "%s · Course Rundown" },
  description:
    "Interactive lessons, simulators and past-exam practice for C++/OOP, networking, economics, discrete maths, statistics, communication skills and electronics.",
  applicationName: "Course Rundown",
  openGraph: { type: "website", siteName: "Course Rundown" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f3ee" },
    { media: "(prefers-color-scheme: dark)", color: "#121110" },
  ],
};

// Runs before first paint so the saved theme (or the system preference) is
// applied with no flash of the wrong palette.
const themeInitScript = `
(function () {
  try {
    var stored = localStorage.getItem("theme");
    var resolved = stored === "dark" || stored === "light"
      ? stored
      : (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    document.documentElement.setAttribute("data-theme", resolved);
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-full flex-col bg-page text-body" suppressHydrationWarning>
        <a
          href="#main-content"
          className="sr-only z-50 rounded-[var(--radius-sm)] bg-accent px-4 py-2 font-medium text-accent-contrast focus:not-sr-only focus:fixed focus:left-4 focus:top-3"
        >
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
