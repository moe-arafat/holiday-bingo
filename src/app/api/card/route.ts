import { NextResponse } from "next/server";
import { GameError } from "@/lib/errors";
import { applyCardAction } from "@/lib/game";
import { rejectCrossOrigin } from "@/lib/http";
import { refreshSessionCookie } from "@/lib/session";

export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const session = await refreshSessionCookie();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }

  try {
    return NextResponse.json(await applyCardAction(session.userId, body));
  } catch (error) {
    if (error instanceof GameError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("card action failed", error instanceof Error ? error.name : "unknown");
    return NextResponse.json(
      { error: "Could not reach the database." },
      { status: 500 },
    );
  }
}
