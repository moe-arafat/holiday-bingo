import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  renewedSessionToken,
  sessionCookieOptions,
} from "@/lib/session-token";

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/api/logout") {
    return NextResponse.next();
  }

  const nextToken = await renewedSessionToken(
    request.cookies.get(SESSION_COOKIE)?.value,
  );
  if (!nextToken) return NextResponse.next();

  request.cookies.set(SESSION_COOKIE, nextToken);
  const response = NextResponse.next({
    request: { headers: request.headers },
  });
  response.cookies.set(
    SESSION_COOKIE,
    nextToken,
    sessionCookieOptions(SESSION_MAX_AGE),
  );
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
