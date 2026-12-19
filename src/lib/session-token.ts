import { SignJWT, jwtVerify } from "jose";
import { displayName, isPlayerId, type PlayerId } from "./players";

export const SESSION_COOKIE = "bingo_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 400;

export type Session = {
  userId: PlayerId;
  displayName: string;
};

export function sessionCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

function secretKey(): Uint8Array | null {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 16) return null;
  return new TextEncoder().encode(value);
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

export async function readSessionToken(
  token: string | undefined,
): Promise<Session | null> {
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

export async function renewedSessionToken(
  token: string | undefined,
): Promise<string | null> {
  const session = await readSessionToken(token);
  if (!session) return null;
  return signSession(session.userId);
}
