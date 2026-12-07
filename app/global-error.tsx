"use client";

// Last-resort fallback if the root layout itself fails. It replaces the whole
// document, so it can't rely on the site's CSS and uses minimal inline styles.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0 }}>
        <main style={{ textAlign: "center", padding: "2rem" }}>
          <h1>Course Rundown couldn’t load</h1>
          <p>Please try again in a moment.</p>
          <button type="button" onClick={() => retry()} style={{ padding: "0.6rem 1.2rem", cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
