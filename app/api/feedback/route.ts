import { NextRequest, NextResponse } from "next/server";
import { sql, ensureTables, isDbConfigured } from "@/lib/db";

// Limits keep one request from filling the database with junk.
const MAX_COMMENT_LENGTH = 2000;
const MAX_USER_AGENT_LENGTH = 512;

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { useful, comment } = (body ?? {}) as {
    useful?: unknown;
    comment?: unknown;
  };

  if (useful !== "yes" && useful !== "no") {
    return NextResponse.json({ error: "useful must be 'yes' or 'no'" }, { status: 400 });
  }
  if (comment !== undefined && typeof comment !== "string") {
    return NextResponse.json({ error: "comment must be a string" }, { status: 400 });
  }
  if (typeof comment === "string" && comment.length > MAX_COMMENT_LENGTH) {
    return NextResponse.json({ error: `comment must be at most ${MAX_COMMENT_LENGTH} characters` }, { status: 400 });
  }

  if (!isDbConfigured()) {
    console.warn("POSTGRES_URL not set — skipping /api/feedback write");
    return NextResponse.json({ ok: true });
  }

  const userAgent = (req.headers.get("user-agent") ?? "").slice(0, MAX_USER_AGENT_LENGTH);

  try {
    await ensureTables();
    await sql`
      INSERT INTO feedback (useful, comment, user_agent)
      VALUES (${useful}, ${comment?.trim() || null}, ${userAgent})
    `;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Failed to save feedback", err);
    return NextResponse.json({ error: "Failed to save feedback" }, { status: 500 });
  }
}
