import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hashPassword, verifyPassword } from "../src/lib/auth/password";
import { checkRateLimit, resetRateLimitBuckets } from "../src/lib/auth/rate-limit";
import { loginSchema, registerSchema } from "../src/lib/validation/auth-schemas";
import {
  assertRecordOwner,
  AuthorizationError,
} from "../src/server/repositories/prisma/authorization";
import { buildMigrationPayloadFromRaw } from "../src/features/migration/migration-schemas";

describe("Authentication password security (scrypt)", () => {
  it("hashes with unique random salts and verifies accurately", async () => {
    const h1 = await hashPassword("FitOSPass123!");
    const h2 = await hashPassword("FitOSPass123!");
    assert.notEqual(h1, h2, "Each hash must use a unique random salt");
    assert.ok(h1.startsWith("scrypt$"));

    assert.equal(await verifyPassword("FitOSPass123!", h1), true);
    assert.equal(await verifyPassword("WrongPass123!", h1), false);
    assert.equal(await verifyPassword("", h1), false);
  });

  it("validates registration and login inputs with Zod", () => {
    assert.equal(
      registerSchema.safeParse({
        name: "Aarav",
        email: "AARAV@Example.com",
        password: "Password1",
        confirmPassword: "Password1",
      }).success,
      true
    );

    assert.equal(
      registerSchema.safeParse({
        name: "Aarav",
        email: "bad-email",
        password: "short",
        confirmPassword: "diff",
      }).success,
      false
    );

    assert.equal(
      loginSchema.safeParse({ email: "user@example.com", password: "x" }).success,
      true
    );
  });
});

describe("Rate limiting", () => {
  it("blocks requests over limit and recovers after window expires", () => {
    resetRateLimitBuckets();
    const key = "login:test@example.com";
    assert.equal(checkRateLimit(key, 2, 1000, 100).allowed, true);
    assert.equal(checkRateLimit(key, 2, 1000, 200).allowed, true);
    const blocked = checkRateLimit(key, 2, 1000, 300);
    assert.equal(blocked.allowed, false);
    assert.ok(blocked.retryAfterSec >= 1);

    // After window passes
    assert.equal(checkRateLimit(key, 2, 1000, 1200).allowed, true);
  });
});

describe("Cross-user authorization isolation", () => {
  it("allows matching owner and throws AuthorizationError on cross-user access", () => {
    assert.doesNotThrow(() => assertRecordOwner("user-a", "user-a"));
    assert.throws(
      () => assertRecordOwner("user-b", "user-a"),
      (err) => err instanceof AuthorizationError && err.status === 403
    );
    assert.throws(
      () => assertRecordOwner(null, "user-a"),
      (err) => err instanceof AuthorizationError
    );
  });
});

describe("LocalStorage migration validator", () => {
  it("separates valid records from malformed records without losing valid snapshots", () => {
    const preview = buildMigrationPayloadFromRaw(
      {
        profile: { broken: true },
        mealLogs: [
          {
            id: "mlog-1",
            foodId: "pan-paneer-raw",
            foodNameSnapshot: "Paneer (Plain, Raw/Fresh)",
            mealType: "lunch",
            dateKey: "2026-12-30",
            quantity: 1,
            quantityUnit: "g",
            quantityInGrams: 100,
            calories: 265,
            protein: 18.3,
            carbohydrates: 3.4,
            fat: 20.8,
            fiber: 0,
            sugar: 2.5,
            isCustomFoodSnapshot: false,
            isVerifiedSnapshot: false,
            loggedAt: "2026-12-30T07:00:00.000Z",
            timeLabel: "12:30",
          },
          { id: "bad-record" },
        ],
        weightLogs: [{ id: "wt-1", date: "2026-12-30", weightKg: 70.2 }],
      },
      "mig-test-key-001"
    );

    assert.equal(preview.payload.profile, null);
    assert.equal(preview.payload.mealLogs.length, 1);
    assert.equal(preview.payload.weightLogs.length, 1);
    assert.equal(preview.malformedCount, 2);
    assert.equal(preview.totalValidRecords, 2);
    assert.equal(preview.payload.mealLogs[0].dateKey, "2026-12-30");
  });
});
