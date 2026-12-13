import { NextResponse } from "next/server";
import { GameError } from "@/lib/errors";
import { clientIp, rejectCrossOrigin } from "@/lib/http";
import { attemptLogin } from "@/lib/login";
import { displayName } from "@/lib/players";
import { setSessionCookie, signSession } from "@/lib/session";

export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  if (!isRecord(body) || typeof body.username !== "string" || typeof body.password !== "string") {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }

  try {
    const { userId } = await attemptLogin({
      username: body.username,
      password: body.password,
      ip: clientIp(request),
    });
    const token = await signSession(userId);
    await setSessionCookie(token);
    return NextResponse.json({ displayName: displayName(userId) });
  } catch (error) {
    if (error instanceof GameError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("login failed", error instanceof Error ? error.name : "unknown");
    const message =
      error instanceof Error && error.message.includes("SESSION_SECRET")
        ? "This game is not configured yet."
        : "Could not reach the database.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
