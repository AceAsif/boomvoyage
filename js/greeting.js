// A greeting in the sky, from a fixed list only: ?greet=eid shows "Eid Mubarak".
// No free text, so a shared link can never put someone's own words on the site.
export const GREETINGS = {
  'new-year': 'Happy New Year',
  eid: 'Eid Mubarak',
  diwali: 'Happy Diwali',
  'lunar-new-year': 'Happy Lunar New Year',
  birthday: 'Happy Birthday',
  congrats: 'Congratulations',
  'thank-you': 'Thank You',
};

// "?greet=eid" -> { key: 'eid', text: 'Eid Mubarak' }; anything else -> null.
export function greetingFrom(search = '') {
  const key = (new URLSearchParams(search).get('greet') || '').trim().toLowerCase();
  return Object.hasOwn(GREETINGS, key) ? { key, text: GREETINGS[key] } : null;
}
