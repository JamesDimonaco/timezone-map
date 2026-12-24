/** Round coordinates to nearest 0.5° (~50km) for privacy */
export function fuzzCoordinates(lat: number, lng: number) {
  return {
    fuzzedLat: Math.round(lat * 2) / 2,
    fuzzedLng: Math.round(lng * 2) / 2,
  };
}

/** Get or create a session ID stored in sessionStorage (cleared on browser close) */
export function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "";
  const key = "tz-presence-session";
  let id = sessionStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem(key, id);
  }
  return id;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TIMEZONE_RE = /^(UTC|[A-Za-z_]+(\/[A-Za-z0-9_+-]+)+)$/;
export const MAX_TIMEZONE_LENGTH = 64;

type Presence = { sessionId: string; fuzzedLat: number; fuzzedLng: number; timezone: string };

/**
 * What the presence server stores from a heartbeat, or null to refuse it. Anyone can call the
 * mutation directly, and every visitor receives the result, so the browser's own rounding isn't enough.
 */
export function cleanPresence({ sessionId, fuzzedLat, fuzzedLng, timezone }: Presence): Presence | null {
  if (!UUID_RE.test(sessionId)) return null;
  // Written so that NaN fails too.
  if (!(Math.abs(fuzzedLat) <= 90 && Math.abs(fuzzedLng) <= 180)) return null;
  if (timezone.length > MAX_TIMEZONE_LENGTH || !TIMEZONE_RE.test(timezone)) return null;
  return { sessionId, timezone, ...fuzzCoordinates(fuzzedLat, fuzzedLng) };
}
