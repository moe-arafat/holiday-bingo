import "server-only";
import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  readSessionToken,
  sessionCookieOptions,
  signSession,
  type Session,
} from "./session-token";

export { SESSION_COOKIE, SESSION_MAX_AGE, signSession };
export type { Session };

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  return readSessionToken(jar.get(SESSION_COOKIE)?.value);
}

export async function setSessionCookie(token: string): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, sessionCookieOptions(SESSION_MAX_AGE));
}

export async function refreshSessionCookie(): Promise<Session | null> {
  const session = await getSession();
  if (!session) return null;
  await setSessionCookie(await signSession(session.userId));
  return session;
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", sessionCookieOptions(0));
}
