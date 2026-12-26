import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanupStale, getActiveUsers } from "../../convex/presence";

// Convex keeps the plain function on `_handler`, which its types leave out.
type Handler = { _handler: (ctx: unknown, args: object) => Promise<unknown> };
const run = (fn: unknown, ctx: unknown) => (fn as Handler)._handler(ctx, {});

/** A stand-in for the presence table, holding `total` rows. */
function fakeCtx(total: number) {
  const row = { _id: "row", fuzzedLat: 1, fuzzedLng: 2, timezone: "UTC", sessionId: "secret" };
  const take = vi.fn(async (n: number) => Array(Math.min(n, total)).fill(row));
  const order = vi.fn(() => ({ take }));
  const table = { order, take };
  const range = { gt: vi.fn(), lt: vi.fn() };
  const withIndex = (_name: string, pick: (q: typeof range) => unknown) => {
    pick(range);
    return table;
  };
  return {
    take,
    order,
    range,
    db: { query: () => ({ withIndex }), delete: vi.fn() },
    scheduler: { runAfter: vi.fn() },
  };
}

beforeEach(() => {
  vi.useFakeTimers({ now: 1_000_000 });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("getActiveUsers", () => {
  it("reads at most 500 viewers, newest first, so a flood can't stop the map loading", async () => {
    const ctx = fakeCtx(2000);
    const result = (await run(getActiveUsers, ctx)) as { count: number; users: object[] };
    expect(ctx.order).toHaveBeenCalledWith("desc");
    expect(ctx.take).toHaveBeenCalledWith(500);
    expect(result.count).toBe(500);
    expect(ctx.range.gt).toHaveBeenCalledWith("lastSeen", 940_000);
  });

  it("sends visitors only the rounded position, never the session id or timezone", async () => {
    const { users } = (await run(getActiveUsers, fakeCtx(1))) as { users: object[] };
    expect(users).toEqual([{ fuzzedLat: 1, fuzzedLng: 2 }]);
  });
});

describe("cleanupStale", () => {
  it("deletes positions 60 seconds after the last heartbeat, as the privacy page promises", async () => {
    const ctx = fakeCtx(1);
    await run(cleanupStale, ctx);
    expect(ctx.range.lt).toHaveBeenCalledWith("lastSeen", 940_000);
    expect(ctx.db.delete).toHaveBeenCalledTimes(1);
  });

  it("runs again at once while a full batch is left, so old positions don't pile up", async () => {
    const full = fakeCtx(500);
    await run(cleanupStale, full);
    expect(full.db.delete).toHaveBeenCalledTimes(500);
    expect(full.scheduler.runAfter).toHaveBeenCalledTimes(1);

    const partial = fakeCtx(499);
    await run(cleanupStale, partial);
    expect(partial.scheduler.runAfter).not.toHaveBeenCalled();
  });
});
