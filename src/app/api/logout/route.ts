import { NextResponse } from "next/server";
import { rejectCrossOrigin } from "@/lib/http";
import { clearSessionCookie, getSession } from "@/lib/session";

export async function POST(request: Request) {
  const blocked = rejectCrossOrigin(request);
  if (blocked) return blocked;
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
