const IST_OFFSET_MS = 330 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const ALLOWED_START_MINUTES = new Set([0, 5, 10, 15, 30, 35, 50, 55]);

export function hasAllowedStartMinute(value) {
  if (!value) return false;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return false;
  const utcMin = date.getUTCMinutes();
  const istDate = new Date(date.getTime() + IST_OFFSET_MS);
  const istMin = istDate.getUTCMinutes();
  return ALLOWED_START_MINUTES.has(utcMin) && ALLOWED_START_MINUTES.has(istMin);
}

/**
 * Construct a Date anchored cleanly on the IST calendar day (now + dayOffset)
 * at an explicit IST hour/minute with allowed minutes (:00/:30 by default so both
 * IST and UTC views stay strictly in {00, 05, 10, 15, 30, 35, 50, 55}).
 */
export function makeRealisticMatchTime({
  dayOffset = 0,
  istHour = 19,
  istMinute = 30,
  baseMs = Date.now(),
  ensureFuture = false,
} = {}) {
  const safeMin = ALLOWED_START_MINUTES.has(istMinute) ? istMinute : 30;
  const istNow = new Date(baseMs + IST_OFFSET_MS);
  const year = istNow.getUTCFullYear();
  const month = istNow.getUTCMonth();
  const day = istNow.getUTCDate() + dayOffset;

  let targetMs = Date.UTC(year, month, day, istHour, safeMin, 0, 0) - IST_OFFSET_MS;
  while (ensureFuture && targetMs <= baseMs) {
    targetMs += DAY_MS;
  }
  return new Date(targetMs);
}
