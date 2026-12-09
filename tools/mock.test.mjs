// Checks mock.js: category mix, difficulty mix, freshness, and that it never repeats or invents items.
// Run: node tools/mock.test.mjs
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { quotas, pick, PLAN, SIZES } = require('../mock.js');
const live = require('../questions.json').filter(q => q.status === 'live');
let fail = 0;
const check = (ok, msg) => { if (!ok) { fail++; console.log('FAIL', msg); } };
// Seeded random numbers so a failure can be reproduced.
const seeded = s => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;

check(PLAN.reduce((a, [, p]) => a + p, 0) === 100, 'test-plan midpoints must add up to 100');
for (const { n } of Object.values(SIZES)) {
  const qt = quotas(n);
  check(Object.values(qt).reduce((a, b) => a + b, 0) === n, `quotas for ${n} must add up to ${n}`);
}
const q75 = quotas(75);
check(q75['Management of Care'] === 13 && q75['Pharmacological and Parenteral Therapies'] === 12, '75-item quotas: MoC 13, Pharm 12');

const byId = new Map(live.map(q => [q.id, q]));
for (const { n } of Object.values(SIZES)) {
  for (let seed = 1; seed <= 20; seed++) {
    const ids = pick(live, n, { rand: seeded(seed) });
    check(ids.length === n, `${n}-item mock has ${ids.length} items`);
    check(new Set(ids).size === ids.length, `${n}-item mock repeats an item`);
    check(ids.every(id => byId.has(id)), `${n}-item mock uses a question that is not live`);
    const cat = {}; ids.forEach(id => { const c = byId.get(id).clientNeeds; cat[c] = (cat[c] || 0) + 1; });
    const qt = quotas(n);
    for (const c in qt) check(cat[c] === qt[c], `${n}-item mock: ${c} has ${cat[c]}, plan says ${qt[c]}`);
    const hard = ids.filter(id => byId.get(id).difficulty === 'hard').length;
    const hardInBank = live.filter(q => q.difficulty === 'hard').length;
    check(hard === Math.min(Math.round(n * 0.15), hardInBank), `${n}-item mock: ${hard} hard items`);
  }
}

// Freshness: a second mock avoids the first mock's items while the bank allows it.
const first = pick(live, 75, { rand: seeded(7) });
const second = pick(live, 75, { pastMocks: [first], rand: seeded(8) });
const overlap = second.filter(id => first.includes(id)).length;
const minOverlap = Math.max(0, 150 - live.length);
// Category quotas can force some extra overlap; allow a small margin above the bank-size minimum.
check(overlap <= minOverlap + 15, `second mock reuses ${overlap} of the first mock's items`);

// Never-practiced items come before practiced ones.
const seen = new Set(live.slice(0, 60).map(q => q.id));
const fresh = pick(live, 40, { seen, rand: seeded(3) });
check(fresh.filter(id => seen.has(id)).length <= 5, 'a mock should prefer questions not yet practiced');

if (fail) process.exit(1);
console.log(`OK: mock selection checks passed (${live.length} live questions)`);
