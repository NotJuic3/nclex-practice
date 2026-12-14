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
// Next Gen case-study types: picked is an object.
const mx = { type: 'matrix', rows: [{key:'r1'},{key:'r2'},{key:'r3'}], answer: { r1: ['c1'], r2: ['c2'], r3: ['c1'] } };
const mxm = { type: 'matrix', multi: true, rows: [{key:'r1'},{key:'r2'}], answer: { r1: ['c1','c2'], r2: ['c3'] } };
const dd = { type: 'dropdown', blanks: { b1: { answer: 'A' }, b2: { answer: 'C' } } };
const dr = { type: 'dropdown-rationale', linked: [['b1','b2']], blanks: { b1: { answer: 'A' }, b2: { answer: 'B' }, b3: { answer: 'C' } } };
cases.push(
  [mx, { r1: ['c1'], r2: ['c2'], r3: ['c1'] }, 3, 3, true],
  [mx, { r1: ['c1'], r2: ['c1'] }, 1, 3, false],          // r2 wrong, r3 blank
  [mx, {}, 0, 3, false],
  [mxm, { r1: ['c1','c2'], r2: ['c3'] }, 3, 3, true],
  [mxm, { r1: ['c1','c3'], r2: ['c3'] }, 1, 3, false],     // 2 hits - 1 miss
  [mxm, { r1: ['c3'], r2: ['c1','c2'] }, 0, 3, false],     // floor 0
  [dd, { b1: 'A', b2: 'C' }, 2, 2, true],
  [dd, { b1: 'A', b2: 'B' }, 1, 2, false],
  [dr, { b1: 'A', b2: 'B', b3: 'C' }, 2, 2, true],         // linked pair = 1 point, b3 = 1 point
  [dr, { b1: 'A', b2: 'C', b3: 'C' }, 1, 2, false],        // pair half right earns nothing
);
let fail = 0;
for (const [q, p, e, pos, full] of cases) {
  const s = score(q, p);
  const ok = s.earned === e && s.possible === pos && s.full === full && s.partial === (e > 0 && !full);
  if (!ok) { fail++; console.log('FAIL', q.type, JSON.stringify(p), JSON.stringify(s), 'expected', e, pos, full); }
}
if (points(sata, ['A', 'C']) !== 2) { fail++; console.log('FAIL points: 2 of 3 on a hard item should be 2'); }
if (fail) process.exit(1);
console.log(`OK: ${cases.length + 1} scoring checks passed`);
