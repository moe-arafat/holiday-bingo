// QA ONLY. This file lives on the qa/all-changes branch and is never part of a PR.
// It signs a test browser in on this branch's preview, which has its own
// test-only SESSION_SECRET and its own Neon branch database.
import { NextResponse } from "next/server";
import { readSessionToken, SESSION_COOKIE, sessionCookieOptions } from "@/lib/session-token";

export async function GET(request: Request) {
  if (process.env.VERCEL_ENV !== "preview" || process.env.VERCEL_GIT_COMMIT_REF !== "qa/all-changes") {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const token = new URL(request.url).searchParams.get("t") ?? undefined;
  const session = await readSessionToken(token);
  if (!session || !token) return NextResponse.json({ error: "Bad token." }, { status: 401 });
  const response = NextResponse.redirect(new URL("/", request.url));
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(3600));
  return response;
}
