import type { Course } from "@/lib/content/manifest";

/** Small line icon for each course, drawn in the current text colour. */
export default function CourseIcon({ name, size = 20 }: { name: Course["icon"]; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (name) {
    case "cpp":
      return (
        <svg {...common}>
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
        </svg>
      );
    case "network":
      return (
        <svg {...common}>
          <circle cx="12" cy="5" r="2" />
          <circle cx="5" cy="19" r="2" />
          <circle cx="19" cy="19" r="2" />
          <path d="M12 7v5M12 12 6.5 17M12 12l5.5 5" />
        </svg>
      );
    case "econs":
      return (
        <svg {...common}>
          <polyline points="3 17 9 11 13 15 21 7" />
          <polyline points="14 7 21 7 21 14" />
        </svg>
      );
    case "graph":
      return (
        <svg {...common}>
          <circle cx="6" cy="6" r="2.4" />
          <circle cx="18" cy="6" r="2.4" />
          <circle cx="12" cy="18" r="2.4" />
          <path d="M8 7.3 10.5 16M16 7.3 13.5 16M8.3 6h7.4" />
        </svg>
      );
    case "comms":
      return (
        <svg {...common}>
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      );
    case "chip":
      return (
        <svg {...common}>
          {/* diode symbol: triangle pointing at a bar */}
          <path d="M2 12h6M16 12h6" />
          <path d="M8 6v12l8-6z" />
          <path d="M16 6v12" />
        </svg>
      );
    case "java":
      return (
        <svg {...common}>
          {/* a coffee cup with steam */}
          <path d="M4 10h12v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" />
          <path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16" />
          <path d="M8 3c-.8 1 .8 2 0 3M12 3c-.8 1 .8 2 0 3" />
          <path d="M3 21h14" />
        </svg>
      );
    case "database":
      return (
        <svg {...common}>
          {/* a cylinder: the classic database symbol */}
          <ellipse cx="12" cy="5.5" rx="7.5" ry="2.8" />
          <path d="M4.5 5.5v13c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8v-13" />
          <path d="M4.5 12c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8" />
        </svg>
      );
    case "terminal":
      return (
        <svg {...common}>
          {/* a terminal window with a prompt */}
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M7 9l3 3-3 3" />
          <path d="M12.5 15H17" />
        </svg>
      );
    case "matrix":
      return (
        <svg {...common}>
          {/* a bracketed 2×2 matrix */}
          <path d="M8 4H5v16h3M16 4h3v16h-3" />
          <rect x="9.5" y="8" width="1.6" height="1.6" rx="0.3" fill="currentColor" stroke="none" />
          <rect x="13.2" y="8" width="1.6" height="1.6" rx="0.3" fill="currentColor" stroke="none" />
          <rect x="9.5" y="14.4" width="1.6" height="1.6" rx="0.3" fill="currentColor" stroke="none" />
          <rect x="13.2" y="14.4" width="1.6" height="1.6" rx="0.3" fill="currentColor" stroke="none" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <line x1="5" y1="21" x2="5" y2="10" />
          <line x1="12" y1="21" x2="12" y2="4" />
          <line x1="19" y1="21" x2="19" y2="14" />
        </svg>
      );
  }
}
