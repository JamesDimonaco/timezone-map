import { describe, expect, it } from "vitest";
import { MAX_TIMEZONE_LENGTH, cleanPresence } from "./location";

const valid = {
  sessionId: "3f2b8c1a-9d4e-4f6a-8b7c-1e2d3c4b5a69",
  fuzzedLat: 51.5,
  fuzzedLng: 0,
  timezone: "Europe/London",
};

describe("cleanPresence", () => {
  it("keeps a normal heartbeat as it is", () => {
    expect(cleanPresence(valid)).toEqual(valid);
    for (const timezone of ["UTC", "America/Argentina/Buenos_Aires", "Etc/GMT+12", "America/Port-au-Prince"]) {
      expect(cleanPresence({ ...valid, timezone })?.timezone).toBe(timezone);
    }
  });

  it("rounds an exact position to 0.5°, so one is never stored or shown", () => {
    expect(cleanPresence({ ...valid, fuzzedLat: 51.50735, fuzzedLng: -0.12776 })).toMatchObject({
      fuzzedLat: 51.5,
      fuzzedLng: -0,
    });
    expect(cleanPresence({ ...valid, fuzzedLat: -41.28664, fuzzedLng: 174.77557 })).toMatchObject({
      fuzzedLat: -41.5,
      fuzzedLng: 175,
    });
  });

  it("refuses coordinates that would break every visitor's map", () => {
    for (const bad of [NaN, Infinity, -Infinity]) {
      expect(cleanPresence({ ...valid, fuzzedLat: bad })).toBeNull();
      expect(cleanPresence({ ...valid, fuzzedLng: bad })).toBeNull();
    }
    expect(cleanPresence({ ...valid, fuzzedLat: 90.1 })).toBeNull();
    expect(cleanPresence({ ...valid, fuzzedLng: -180.1 })).toBeNull();
  });

  it("refuses a timezone that is too long or not a zone name, because every visitor downloads it", () => {
    expect(MAX_TIMEZONE_LENGTH).toBe(64);
    const zone = (length: number) => "A/".padEnd(length, "a");
    expect(cleanPresence({ ...valid, timezone: zone(64) })).not.toBeNull();
    expect(cleanPresence({ ...valid, timezone: zone(65) })).toBeNull();
    for (const timezone of ["", "London", "/", "Europe/<b>", "Europe/ London"]) {
      expect(cleanPresence({ ...valid, timezone })).toBeNull();
    }
  });

  it("refuses a session id that is not a UUID", () => {
    expect(cleanPresence({ ...valid, sessionId: "abc" })).toBeNull();
  });
});
