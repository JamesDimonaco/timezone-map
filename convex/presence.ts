import { v } from "convex/values";
import { cleanPresence } from "../src/lib/location";
import { internal } from "./_generated/api";
import { mutation, query, internalMutation } from "./_generated/server";

const MAX_ACTIVE_USERS = 500;
const STALE_MS = 60_000;
const CLEANUP_BATCH = 500;

export const heartbeat = mutation({
  args: {
    sessionId: v.string(),
    fuzzedLat: v.number(),
    fuzzedLng: v.number(),
    timezone: v.string(),
  },
  handler: async (ctx, args) => {
    const presence = cleanPresence(args);
    if (!presence) return;

    const existing = await ctx.db
      .query("presence")
      .withIndex("by_session", (q) => q.eq("sessionId", presence.sessionId))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, { ...presence, lastSeen: Date.now() });
    } else {
      await ctx.db.insert("presence", { ...presence, lastSeen: Date.now() });
    }
  },
});

export const getActiveUsers = query({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - STALE_MS;
    const active = await ctx.db
      .query("presence")
      .withIndex("by_last_seen", (q) => q.gt("lastSeen", cutoff))
      .order("desc")
      .take(MAX_ACTIVE_USERS);

    return {
      count: active.length,
      users: active.map((u) => ({
        fuzzedLat: u.fuzzedLat,
        fuzzedLng: u.fuzzedLng,
        timezone: u.timezone,
      })),
    };
  },
});

export const cleanupStale = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - STALE_MS;
    const stale = await ctx.db
      .query("presence")
      .withIndex("by_last_seen", (q) => q.lt("lastSeen", cutoff))
      .take(CLEANUP_BATCH);

    for (const entry of stale) {
      await ctx.db.delete(entry._id);
    }
    if (stale.length === CLEANUP_BATCH) {
      await ctx.scheduler.runAfter(0, internal.presence.cleanupStale);
    }
  },
});
