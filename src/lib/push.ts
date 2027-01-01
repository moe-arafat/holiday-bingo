import "server-only";
import { importJWK, SignJWT } from "jose";
import { getDb } from "./db";
import { describeError } from "./errors";
import type { PlayerId } from "./players";

/**
 * Web push without a payload: the browser is only told "something happened",
 * and the service worker asks /api/push/latest what it was. That avoids
 * payload encryption and keeps goal text off the push services.
 */

const PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/,
  /^updates\.push\.services\.mozilla\.com$/,
  /^([a-z0-9-]+\.)*push\.apple\.com$/,
  /^([a-z0-9-]+\.)*notify\.windows\.com$/,
];

export function isPushEndpoint(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 1000) return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return url.protocol === "https:" && PUSH_HOSTS.some((host) => host.test(url.hostname));
}

export function pushPublicKey(): string | null {
  return process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null;
}

let signingKey: Promise<CryptoKey | Uint8Array> | null = null;

function vapidKey(): Promise<CryptoKey | Uint8Array> | null {
  const jwk = process.env.VAPID_PRIVATE_JWK;
  if (!jwk) return null;
  signingKey ??= importJWK(JSON.parse(jwk), "ES256");
  return signingKey;
}

async function vapidHeader(endpoint: string): Promise<string | null> {
  const key = vapidKey();
  const publicKey = pushPublicKey();
  if (!key || !publicKey) return null;
  const audience = new URL(endpoint).origin;
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "ES256", typ: "JWT" })
    .setAudience(audience)
    .setSubject(siteUrl())
    .setExpirationTime(Math.floor(Date.now() / 1000) + 12 * 60 * 60)
    .sign(await key);
  return `vapid t=${token}, k=${publicKey}`;
}

function siteUrl(): string {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return host ? `https://${host}` : "https://holiday-bingo-nine.vercel.app";
}

export async function saveSubscription(userId: PlayerId, endpoint: string): Promise<void> {
  await getDb()(
    `INSERT INTO push_subscriptions (endpoint, user_id)
     VALUES ($1, $2)
     ON CONFLICT (endpoint) DO UPDATE SET user_id = EXCLUDED.user_id, created_at = NOW()`,
    [endpoint, userId],
  );
}

export async function removeSubscription(userId: PlayerId, endpoint: string): Promise<void> {
  await getDb()("DELETE FROM push_subscriptions WHERE endpoint = $1 AND user_id = $2", [
    endpoint,
    userId,
  ]);
}

/** Tell every device of this player that there's news. Failures are logged, never thrown. */
export async function notifyPlayer(userId: PlayerId): Promise<void> {
  try {
    const query = getDb();
    const rows = await query<{ endpoint: string }>(
      "SELECT endpoint FROM push_subscriptions WHERE user_id = $1",
      [userId],
    );
    await Promise.all(
      rows.map(async ({ endpoint }) => {
        if (!isPushEndpoint(endpoint)) return;
        const authorization = await vapidHeader(endpoint);
        if (!authorization) return;
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { authorization, ttl: "3600", urgency: "normal", "content-length": "0" },
        });
        if (response.status === 404 || response.status === 410) {
          await query("DELETE FROM push_subscriptions WHERE endpoint = $1", [endpoint]);
        } else if (!response.ok) {
          console.error("push failed", response.status);
        }
      }),
    );
  } catch (error) {
    console.error("push failed", describeError(error));
  }
}

export type PushNews = { title: string; body: string };

/** The newest thing the other player did for this player to hear about. */
export async function latestNews(userId: PlayerId, friend: PlayerId, friendName: string): Promise<PushNews> {
  const query = getDb();
  const [done, cheered] = await Promise.all([
    query<{ text: string; at: string | Date }>(
      `SELECT text, done_at AS at FROM goals
       WHERE user_id = $1 AND done AND done_at > NOW() - INTERVAL '30 minutes'
       ORDER BY done_at DESC LIMIT 1`,
      [friend],
    ),
    query<{ text: string; emoji: string; at: string | Date }>(
      `SELECT g.text, c.emoji, c.created_at AS at
       FROM cheers c JOIN goals g ON g.user_id = c.to_user AND g.ordinal = c.ordinal
       WHERE c.to_user = $1 AND c.from_user = $2 AND c.created_at > NOW() - INTERVAL '30 minutes'
       ORDER BY c.created_at DESC LIMIT 1`,
      [userId, friend],
    ),
  ]);
  const doneRow = done[0];
  const cheerRow = cheered[0];
  const doneAt = doneRow ? new Date(doneRow.at).getTime() : 0;
  const cheerAt = cheerRow ? new Date(cheerRow.at).getTime() : 0;
  if (cheerRow && cheerAt >= doneAt) {
    return { title: `${friendName} cheered ${cheerRow.emoji}`, body: cheerRow.text };
  }
  if (doneRow) {
    return { title: `${friendName} finished a goal`, body: doneRow.text };
  }
  return { title: "2027 Bingo", body: `${friendName} updated their card.` };
}
