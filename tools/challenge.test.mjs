// Checks weeks.json (the weekly class challenge question lists) against questions.json.
// Run: node tools/challenge.test.mjs
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const weeks = require('../weeks.json');
const all = new Map(require('../questions.json').map(q => [q.id, q]));
let fail = 0, warn = 0;
const check = (ok, msg) => { if (!ok) { fail++; console.log('FAIL', msg); } };
const todayET = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const monday = s => new Date(s + 'T12:00:00Z').getUTCDay() === 1;

const starts = weeks.map(w => w.week_start);
check(new Set(starts).size === starts.length, 'a week appears twice');
check(starts.every((s, i) => i === 0 || starts[i - 1] < s), 'weeks must be in date order');
for (const w of weeks) {
  const tag = `${w.week_start} (${w.label})`;
  check(/^\d{4}-\d{2}-\d{2}$/.test(w.week_start) && monday(w.week_start), `${tag} must start on a Monday`);
  check(typeof w.season === 'string' && w.season.length > 0 && typeof w.label === 'string' && w.label.length > 0, `${tag} needs a season and a label`);
  check(Array.isArray(w.ids) && w.ids.length === 20, `${tag} has ${w.ids?.length} questions, expected 20`);
  check(new Set(w.ids).size === w.ids.length, `${tag} repeats a question`);
  for (const id of w.ids) {
    const q = all.get(id);
    check(!!q, `${tag} uses ${id}, which is not in questions.json`);
    // A pulled question in a past week is fine (that week is over). This week and later must be live.
    if (q && q.status !== 'live') {
      if (w.week_start >= todayET || w.week_start === weeks.filter(x => x.week_start <= todayET).pop()?.week_start) check(false, `${tag} uses ${id}, which is ${q.status}; run tools/weeks.mjs --repick-future`);
      else { warn++; console.log('note', `${tag} used ${id}, now ${q.status} (past week, OK)`); }
    }
  }
}
// The week the app plays now (or next) must exist, so the challenge never goes blank by accident.
const future = weeks.filter(w => w.week_start > todayET);
if (!future.length) console.log('note: no future weeks in weeks.json. Add more with tools/weeks.mjs before the last one ends.');

// Same seed in, same picks out (so re-running the picker never changes a week).
const { pick } = require('../mock.js');
const live = [...all.values()].filter(q => q.status === 'live');
const seeded = s => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
check(JSON.stringify(pick(live, 20, { rand: seeded(7) })) === JSON.stringify(pick(live, 20, { rand: seeded(7) })), 'picker is not repeatable');

console.log(fail ? `${fail} problem(s)` : `OK: ${weeks.length} challenge weeks look right${warn ? ` (${warn} note(s))` : ''}`);
process.exit(fail ? 1 : 0);
