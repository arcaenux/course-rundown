"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Old CS1 links pointed at sections of one long page, e.g. /cpp#part-5.
 * The server redirect keeps the hash (/courses/cpp#part-5), and this sends
 * the reader on to the lesson that section became.
 */
export default function LegacyHashRedirect({ map }: { map: Record<string, string> }) {
  const router = useRouter();
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const target = id ? map[id] : undefined;
    if (target) router.replace(target);
  }, [map, router]);
  return null;
}
