import { FREE_TIMES } from './data';

export const DAY = 86_400_000;

export function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function dayLabel(d: Date | string) {
  const date = new Date(d);
  const diff = Math.round((startOfDay(date).getTime() - startOfDay(new Date()).getTime()) / DAY);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function timeLabel(d: Date | string) {
  return new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export function whenLabel(d: Date | string) {
  return `${dayLabel(d)} at ${timeLabel(d)}`;
}

export function longDate(d: Date | string) {
  return new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

export function ago(iso: string) {
  const m = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

// Minutes after midnight when sessions can start.
const BASE_SLOTS = [
  6 * 60 + 45, 7 * 60 + 15, 9 * 60 + 40, 10 * 60 + 30, 11 * 60 + 45, 12 * 60 + 15,
  13 * 60 + 20, 15 * 60 + 30, 16 * 60, 16 * 60 + 45, 17 * 60 + 30, 18 * 60 + 30, 19 * 60 + 15, 20 * 60,
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

// Deterministic mock availability. Replace with the scheduling API.
export function slotsFor(therapistId: string, dayOffset: number, taken: string[] = []): Date[] {
  const day = startOfDay(new Date(Date.now() + dayOffset * DAY));
  const seed = hash(therapistId) + day.getDate();
  const earliest = Date.now() + 10 * 60_000;
  return BASE_SLOTS.filter((_, i) => (seed + i * 7) % 3 !== 0)
    .map((m) => new Date(day.getTime() + m * 60_000))
    .filter((d) => d.getTime() > earliest && !taken.includes(d.toISOString()));
}

export function nextSlot(therapistId: string, taken: string[] = []) {
  for (let d = 0; d < 7; d++) {
    const s = slotsFor(therapistId, d, taken);
    if (s.length) return s[0];
  }
  return null;
}

export function fitsFreeTime(d: Date, freeTimes: string[]) {
  const m = d.getHours() * 60 + d.getMinutes();
  return FREE_TIMES.some((f) => freeTimes.includes(f.id) && m >= f.range[0] && m < f.range[1]);
}
