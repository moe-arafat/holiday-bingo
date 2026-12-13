import { NextResponse } from "next/server";

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const raw =
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  return raw.slice(0, 64);
}

export function rejectCrossOrigin(request: Request): NextResponse | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  const hostHeader =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const host = hostHeader?.split(",")[0]?.trim();
  if (!host) {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  try {
    if (new URL(origin).host !== host) {
      return NextResponse.json({ error: "Bad request." }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  return null;
}
