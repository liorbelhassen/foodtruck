import { describe, expect, it, vi } from "vitest";

vi.mock("../firebase", () => ({ db: {} }));
vi.mock("./auth", () => ({ ensureAnonymousAuth: vi.fn(() => Promise.resolve()) }));
vi.mock("firebase/firestore", () => ({
  doc: vi.fn(),
  onSnapshot: vi.fn(),
  setDoc: vi.fn(),
}));

import {
  computeNoticeExpiresAt,
  formatNoticeExpiry,
  getReasonMeta,
  isNoticeActive,
  resolveNoticeExpiresAt,
} from "./siteNotice.js";

describe("siteNotice helpers", () => {
  it("computes 24h, weekend, and permanent expiries", () => {
    // Wednesday 2026-12-23 12:00:00Z (14:00 Israel)
    const wed = Date.UTC(2026, 11, 23, 12, 0, 0);
    expect(computeNoticeExpiresAt("24h", wed)).toBe(wed + 24 * 60 * 60 * 1000);
    expect(computeNoticeExpiresAt("permanent", wed)).toBeNull();

    const weekendExp = computeNoticeExpiresAt("weekend", wed);
    expect(typeof weekendExp).toBe("number");
    const satLocal = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jerusalem",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date(weekendExp));
    expect(satLocal).toBe("2026-12-26, 23:59");
  });

  it("checks active status against message and expiry", () => {
    const now = 1_700_000_000_000;
    expect(isNoticeActive(null, now)).toBe(false);
    expect(isNoticeActive({ active: false, message: "hi", expiresAt: null }, now)).toBe(false);
    expect(isNoticeActive({ active: true, message: "   ", expiresAt: null }, now)).toBe(false);
    expect(isNoticeActive({ active: true, message: "סגור", expiresAt: now - 1000 }, now)).toBe(false);
    expect(isNoticeActive({ active: true, message: "סגור", expiresAt: now + 60_000 }, now)).toBe(true);
    expect(isNoticeActive({ active: true, message: "סגור", expiresAt: null }, now)).toBe(true);
  });

  it("formats Hebrew expiry labels for today, tomorrow, permanent, and later dates", () => {
    const base = Date.UTC(2026, 11, 23, 10, 0, 0); // 12:00 Israel
    expect(formatNoticeExpiry(null, base)).toContain("קבוע");
    expect(formatNoticeExpiry(Date.UTC(2026, 11, 23, 16, 0, 0), base)).toBe("היום 18:00");
    expect(formatNoticeExpiry(Date.UTC(2026, 11, 24, 16, 0, 0), base)).toBe("מחר 18:00");
    expect(formatNoticeExpiry(Date.UTC(2026, 11, 26, 21, 59, 0), base)).toContain("26/12 23:59");
  });

  it("identifies closed reason as blocking ordering", () => {
    expect(getReasonMeta("closed").blocksOrdering).toBe(true);
    expect(getReasonMeta("delay").blocksOrdering).toBe(false);
    expect(getReasonMeta("unknown").key).toBe("other");
  });

  it("preserves original future expiry on text-only edits without restarting 24h countdown", () => {
    const now = Date.UTC(2026, 11, 23, 18, 0, 0);
    const originalExpiry = now + 6 * 60 * 60 * 1000;
    expect(resolveNoticeExpiresAt({ ttl: "24h", preserveExpiresAt: originalExpiry, nowMs: now })).toBe(
      originalExpiry
    );
    expect(resolveNoticeExpiresAt({ ttl: "24h", preserveExpiresAt: now - 1000, nowMs: now })).toBe(
      now + 24 * 60 * 60 * 1000
    );
    expect(resolveNoticeExpiresAt({ ttl: "permanent", preserveExpiresAt: null, nowMs: now })).toBeNull();
  });
});
