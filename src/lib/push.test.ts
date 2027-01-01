import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isPushEndpoint } from "./push";

describe("push endpoints", () => {
  it("accepts the browser push services", () => {
    assert.equal(isPushEndpoint("https://fcm.googleapis.com/fcm/send/abc"), true);
    assert.equal(isPushEndpoint("https://web.push.apple.com/QGx"), true);
    assert.equal(isPushEndpoint("https://updates.push.services.mozilla.com/wpush/v2/x"), true);
  });

  it("refuses anything else", () => {
    assert.equal(isPushEndpoint("http://fcm.googleapis.com/x"), false);
    assert.equal(isPushEndpoint("https://evil.example/fcm.googleapis.com"), false);
    assert.equal(isPushEndpoint("https://push.apple.com.evil.example/x"), false);
    assert.equal(isPushEndpoint("not a url"), false);
  });
});
