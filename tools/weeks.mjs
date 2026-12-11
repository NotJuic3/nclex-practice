// Picks the weekly class challenge questions and saves them in weeks.json.
//
//   node tools/weeks.mjs --season spring-2027 --from 2027-01-11 --weeks 16 [--label "Week"]
//   node tools/weeks.mjs --season preseason --from 2026-12-07 --weeks 5 --label "Preseason week"
//   add --repick-future to re-pick weeks that haven't started yet (for example after new questions go live)
//
// Rules:
//   * 20 questions a week, picked by mock.js: test-plan category mix, about 3 hard and 3 easy, rest medium.
//   * Within a season, questions not used in an earlier week come first; once the bank runs out,
//     the questions used longest ago come back first.
//   * Weeks already in weeks.json are kept as they are (except future ones with --repick-future), so a
//     week never changes after it starts. Picks are seeded by the week's date, so re-running gives the same result.
// After changing weeks.json, open a PR. When it merges, the "Sync challenge" Action copies it to Supabase.
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { pick } = require('../mock.js');

const PER_WEEK = 20;
const root = new URL('..', import.meta.url).pathname;
const args = Object.fromEntries(process.argv.slice(2).join(' ').split(/\s*--/).filter(Boolean)
  .map(a => { const [k, ...v] = a.split(' '); return [k, v.join(' ') || true]; }));
if (!args.season || !args.from || !args.weeks) {
  console.log('Usage: node tools/weeks.mjs --season <name> --from <YYYY-MM-DD Monday> --weeks <n> [--label "Week"] [--repick-future]');
  process.exit(1);
}
const day = s => new Date(s + 'T12:00:00Z');
const iso = d => d.toISOString().slice(0, 10);
if (day(args.from).getUTCDay() !== 1) { console.log(args.from, 'is not a Monday'); process.exit(1); }

const live = JSON.parse(readFileSync(root + 'questions.json', 'utf8')).filter(q => q.status === 'live');
const file = root + 'weeks.json';
let weeks = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
const todayET = new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
// A week has started once its Monday is today or earlier (Eastern time).
const started = w => w.week_start <= todayET;
if (args['repick-future']) weeks = weeks.filter(w => w.season !== args.season || started(w));

// Seeded random numbers (mulberry32), seeded from the week's date.
const seeded = str => { let a = [...str].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

const label = args.label && args.label !== true ? args.label : 'Week';
let added = 0;
for (let i = 0; i < +args.weeks; i++) {
  const d = day(args.from); d.setUTCDate(d.getUTCDate() + 7 * i);
  const week_start = iso(d);
  if (weeks.some(w => w.week_start === week_start)) continue;
  const earlier = weeks.filter(w => w.season === args.season && w.week_start < week_start)
    .sort((a, b) => a.week_start.localeCompare(b.week_start)).map(w => w.ids);
  const ids = pick(live, PER_WEEK, { pastMocks: earlier, rand: seeded(week_start) });
  weeks.push({ week_start, season: args.season, label: `${label} ${i + 1}`, ids });
  added++;
}
weeks.sort((a, b) => a.week_start.localeCompare(b.week_start));
writeFileSync(file, JSON.stringify(weeks, null, 1) + '\n');
console.log(`Added ${added} week(s). weeks.json now has ${weeks.length}.`);
