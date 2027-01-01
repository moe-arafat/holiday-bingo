import { NextResponse } from "next/server";
import { describeError } from "@/lib/errors";
import { rejectCrossOrigin } from "@/lib/http";
import { ensureMigrated } from "@/lib/migrate";
import { isPushEndpoint, removeSubscription, saveSubscription } from "@/lib/push";
import { refreshSessionCookie } from "@/lib/session";

async function endpointFrom(request: Request): Promise<string | null> {
  try {
    const body: unknown = await request.json();
    if (typeof body !== "object" || body === null) return null;
    const endpoint = (body as { endpoint?: unknown }).endpoint;
    return isPushEndpoint(endpoint) ? endpoint : null;
  } catch {
    return null;
  }
}

async function handle(request: Request, save: boolean) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const session = await refreshSessionCookie();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  const endpoint = await endpointFrom(request);
  if (!endpoint) {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  try {
    await ensureMigrated();
    if (save) await saveSubscription(session.userId, endpoint);
    else await removeSubscription(session.userId, endpoint);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("push subscription failed", describeError(error));
    return NextResponse.json({ error: "Could not reach the database." }, { status: 500 });
  }
}

export function POST(request: Request) {
  return handle(request, true);
}

export function DELETE(request: Request) {
  return handle(request, false);
}
