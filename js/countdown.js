// ?countdown=2027-06-01&label=birthday: a quiet line counting down to that day
// (midnight at its start, in the viewer's own time). Labels come from a fixed
// list only: no free text, so a shared link cannot put its own words on the site.
import { formatLongCountdown } from './newyear.js';

export const COUNTDOWN_LABELS = {
  birthday: 'Birthday',
  wedding: 'Wedding',
  holiday: 'Holiday',
  graduation: 'Graduation',
  anniversary: 'Anniversary',
  'new-year': 'New Year',
  eid: 'Eid',
};

// -> { at, label } or null. `at` is local midnight at the start of the date.
export function parseCountdown(search = '') {
  const p = new URLSearchParams(search);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((p.get('countdown') || '').trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;   // 2027-02-30
  const key = (p.get('label') || '').trim().toLowerCase();
  return { at: date.getTime(), label: Object.hasOwn(COUNTDOWN_LABELS, key) ? COUNTDOWN_LABELS[key] : 'The big day' };
}

// The line to show at `now`: "Birthday in 150d 03:04:05", "Birthday is today",
// or null once the day is over.
export function countdownText(cd, now) {
  if (now < cd.at) return `${cd.label} in ${formatLongCountdown(cd.at - now)}`;
  return now < cd.at + 86400000 ? `${cd.label} is today` : null;
}
