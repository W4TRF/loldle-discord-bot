const DAY_MS = 24 * 60 * 60 * 1000;
const OFFSET_MS = 2 * 60 * 60 * 1000;

export function current_day(now = Date.now()): number {
  return Math.floor((now + OFFSET_MS) / DAY_MS);
}

export function next_reset(day = current_day()): number {
  return ((day + 1) * DAY_MS - OFFSET_MS) / 1000;
}
