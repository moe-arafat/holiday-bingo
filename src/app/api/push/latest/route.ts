import { NextResponse } from "next/server";
import { describeError } from "@/lib/errors";
import { ensureMigrated } from "@/lib/migrate";
import { displayName, otherPlayer } from "@/lib/players";
import { latestNews } from "@/lib/push";
import { getSession } from "@/lib/session";

/** The service worker asks this what a push was about. */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ title: "2027 Bingo", body: "Something changed on the board." });
  }
  try {
    await ensureMigrated();
    const friend = otherPlayer(session.userId);
    const news = await latestNews(session.userId, friend, displayName(friend));
    return NextResponse.json(news, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    console.error("push news failed", describeError(error));
    return NextResponse.json({ title: "2027 Bingo", body: "Something changed on the board." });
  }
}
