import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { decodeJwt } from "jose";
import {
  SESSION_MAX_AGE,
  readSessionToken,
  renewedSessionToken,
  sessionCookieOptions,
  signSession,
} from "./session-token";

const previousSecret = process.env.SESSION_SECRET;

describe("session token", () => {
  before(() => {
    process.env.SESSION_SECRET = "test-session-secret";
  });

  after(() => {
    if (previousSecret === undefined) delete process.env.SESSION_SECRET;
    else process.env.SESSION_SECRET = previousSecret;
  });

  it("keeps a 400-day lifetime and the existing cookie flags", () => {
    assert.equal(SESSION_MAX_AGE, 60 * 60 * 24 * 400);
    assert.deepEqual(sessionCookieOptions(SESSION_MAX_AGE), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE,
    });
  });

  it("accepts an existing signed session and issues a later expiry on renew", async () => {
    const original = await signSession("moe");
    const session = await readSessionToken(original);
    assert.deepEqual(session, { userId: "moe", displayName: "Moe" });

    const originalExp = decodeJwt(original).exp;
    assert.equal(typeof originalExp, "number");

    await new Promise((resolve) => setTimeout(resolve, 1100));
    const renewed = await renewedSessionToken(original);
    assert.ok(renewed);
    assert.notEqual(renewed, original);
    assert.deepEqual(await readSessionToken(original), session);
    assert.deepEqual(await readSessionToken(renewed), session);

    const renewedExp = decodeJwt(renewed).exp;
    assert.equal(typeof renewedExp, "number");
    assert.ok((renewedExp ?? 0) > (originalExp ?? 0));
    assert.ok((renewedExp ?? 0) - Math.floor(Date.now() / 1000) > SESSION_MAX_AGE - 5);
  });

  it("does not renew a missing or invalid token", async () => {
    assert.equal(await renewedSessionToken(undefined), null);
    assert.equal(await renewedSessionToken("not-a-token"), null);
  });
});
