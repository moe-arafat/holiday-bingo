// QA ONLY. Lives on a qa/backup-* branch, never in a PR. Reads the cards from
// this preview's own Neon branch (a fresh copy of production) and returns them.
import { NextResponse } from "next/server";
import { loadGame } from "@/lib/game";
import { readSessionToken } from "@/lib/session-token";

export async function GET(request: Request) {
  const ref = process.env.VERCEL_GIT_COMMIT_REF ?? "";
  if (process.env.VERCEL_ENV !== "preview" || !ref.startsWith("qa/backup-")) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const session = await readSessionToken(new URL(request.url).searchParams.get("t") ?? undefined);
  if (!session) return NextResponse.json({ error: "Bad token." }, { status: 401 });
  const game = await loadGame(session.userId);
  return NextResponse.json(
    { exportedAt: new Date().toISOString(), source: "neon preview branch copied from production", cards: game.cards },
    { headers: { "cache-control": "no-store" } },
  );
}
