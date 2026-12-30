import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { logEvent } from "../src/lib/observability/logger";

describe("Observability — structured logger redaction", () => {
  it("redacts secret keys and never throws when logging errors", () => {
    const original = console.log;
    let captured = "";
    console.log = (msg: unknown) => {
      captured = String(msg);
    };
    try {
      logEvent("info", "test.redaction", {
        userId: "u-123",
        apiKey: "super-secret-key",
        GROQ_API_KEY: "gsk_should_never_appear",
        password: "secret",
      });
    } finally {
      console.log = original;
    }
    assert.ok(captured.includes("u-123"));
    assert.ok(!captured.includes("super-secret-key"));
    assert.ok(!captured.includes("gsk_should_never_appear"));
    assert.ok(captured.includes("[REDACTED]"));
  });
});
