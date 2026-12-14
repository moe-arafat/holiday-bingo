import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { displayName, isPlayerId, type PlayerId } from "./players";

export const SESSION_COOKIE = "bingo_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 400;

export type Session = {
  userId: PlayerId;
  displayName: string;
};

function secretKey(): Uint8Array | null {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 16) return null;
  return new TextEncoder().encode(value);
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function signSession(userId: PlayerId): Promise<string> {
  const key = secretKey();
  if (!key) {
    throw new Error("SESSION_SECRET must be at least 16 characters.");
  }
  return new SignJWT({ displayName: displayName(userId) })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + SESSION_MAX_AGE)
    .sign(key);
}

export async function getSession(): Promise<Session | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  const key = secretKey();
  if (!token || !key) return null;
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    if (!payload.sub || !isPlayerId(payload.sub)) return null;
    return { userId: payload.sub, displayName: displayName(payload.sub) };
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, cookieOptions(SESSION_MAX_AGE));
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", cookieOptions(0));
}
