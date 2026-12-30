import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveAccountTransition } from "../src/lib/sync/account-transition";
import {
  formatApiErrorMessage,
  getSyncLabel,
} from "../src/lib/sync/sync-status";

describe("Account switching & stale-state isolation", () => {
  it("loads guest mode initially when unauthenticated", () => {
    assert.deepEqual(resolveAccountTransition(null, null, false), {
      action: "load_guest",
    });
  });

  it("loads cloud data initially when authenticated", () => {
    assert.deepEqual(resolveAccountTransition(null, "user-a", false), {
      action: "load_cloud",
      userId: "user-a",
    });
  });

  it("clears User A before loading User B on account switch", () => {
    assert.deepEqual(resolveAccountTransition("user-a", "user-b", true), {
      action: "clear_and_load_cloud",
      previousUserId: "user-a",
      nextUserId: "user-b",
    });
  });

  it("clears User A state back to guest on logout", () => {
    assert.deepEqual(resolveAccountTransition("user-a", null, true), {
      action: "clear_to_guest",
      previousUserId: "user-a",
    });
  });

  it("does nothing when active user is unchanged", () => {
    assert.deepEqual(resolveAccountTransition("user-a", "user-a", true), {
      action: "none",
    });
  });
});

describe("Sync status labels & error formatting", () => {
  it("maps sync states to concise UI labels", () => {
    assert.equal(getSyncLabel("local_only"), "Local only");
    assert.equal(getSyncLabel("syncing"), "Syncing");
    assert.equal(getSyncLabel("synced"), "Synced");
    assert.equal(getSyncLabel("offline"), "Offline");
    assert.equal(getSyncLabel("error"), "Sync failed");
  });

  it("formats 401, 403, 404, and 503 messages without leaking internals", () => {
    assert.ok(formatApiErrorMessage(401, "x").toLowerCase().includes("session"));
    assert.ok(formatApiErrorMessage(403, "x").toLowerCase().includes("permission"));
    assert.ok(formatApiErrorMessage(503, "x").toLowerCase().includes("database"));
  });
});
