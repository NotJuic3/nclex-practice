// Checks scoring.js against hand-worked examples. Run: node tools/scoring.test.mjs
import { createRequire } from 'module';
const { score, points } = createRequire(import.meta.url)('../scoring.js');
const sata = { type: 'sata', answer: ['A', 'C', 'E'], difficulty: 'hard' };
const mc = { type: 'mc', answer: ['B'], difficulty: 'medium' };
const cases = [
  // [question, picked, earned, possible, full]
  [mc, ['B'], 1, 1, true],
  [mc, ['A'], 0, 1, false],
  [sata, ['A', 'C', 'E'], 3, 3, true],        // all right
  [sata, ['A', 'C'], 2, 3, false],            // missed one: no penalty, just not earned
  [sata, ['A', 'C', 'D'], 1, 3, false],       // 2 right - 1 wrong
  [sata, ['A', 'B', 'D'], 0, 3, false],       // 1 right - 2 wrong = -1, floored at 0
  [sata, ['A', 'B', 'C', 'D', 'E'], 1, 3, false], // pick everything: 3 - 2
  [sata, ['B', 'D'], 0, 3, false],
  [sata, ['A', 'A'], 1, 3, false],            // duplicate taps count once
];
let fail = 0;
for (const [q, p, e, pos, full] of cases) {
  const s = score(q, p);
  const ok = s.earned === e && s.possible === pos && s.full === full && s.partial === (e > 0 && !full);
  if (!ok) { fail++; console.log('FAIL', q.type, p.join(''), JSON.stringify(s), 'expected', e, pos, full); }
}
if (points(sata, ['A', 'C']) !== 2) { fail++; console.log('FAIL points: 2 of 3 on a hard item should be 2'); }
if (fail) process.exit(1);
console.log(`OK: ${cases.length + 1} scoring checks passed`);
