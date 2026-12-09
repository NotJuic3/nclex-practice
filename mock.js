// NCLEX Practice: how a mock exam picks its questions. Pure logic, no page code, so it can be tested
// in Node (tools/mock.test.mjs) and the page only has to show what this returns.
//
// Rules:
//   * Category mix follows the 2026 NCLEX-RN test plan: each category gets the midpoint of its
//     published range, scaled to the mock length and rounded so the counts add up exactly
//     (largest remainder; ties go to the category listed first below).
//   * Difficulty: aim for about 15% hard and 15% easy, the rest medium. When the bank is short of
//     hard items the gap is filled with medium ones.
//   * Freshness: questions never used in an earlier mock come first, and of those, ones never
//     answered in practice come first. Repeats from earlier mocks are used only when needed,
//     oldest mock first.
(function (root) {
  // Midpoints of the 2026 test plan ranges (percent). They add up to 100.
  const PLAN = [
    ['Management of Care', 18],                           // 15-21%
    ['Pharmacological and Parenteral Therapies', 16],     // 13-19%
    ['Physiological Adaptation', 14],                     // 11-17%
    ['Safety and Infection Prevention and Control', 13],  // 10-16%
    ['Reduction of Risk Potential', 12],                  // 9-15%
    ['Health Promotion and Maintenance', 9],              // 6-12%
    ['Psychosocial Integrity', 9],                        // 6-12%
    ['Basic Care and Comfort', 9],                        // 6-12%
  ];
  const SIZES = {
    full: { n: 75, minutes: 150, label: 'Full mock' },   // 2 minutes per question, like the real exam's pace
    half: { n: 40, minutes: 80, label: 'Half mock' },
  };
  const MIX = { hard: 0.15, easy: 0.15 };

  function quotas(n) {
    // Whole-number maths (n x percent, in hundredths) so rounding never depends on floating point.
    const out = Object.fromEntries(PLAN.map(([c, p]) => [c, Math.floor(n * p / 100)]));
    let left = n - Object.values(out).reduce((a, b) => a + b, 0);
    const order = PLAN.map(([c, p], i) => ({ c, r: (n * p) % 100, i })).sort((a, b) => b.r - a.r || a.i - b.i);
    for (let k = 0; left > 0; k++, left--) out[order[k % order.length].c]++;
    return out;
  }

  // live: questions with status "live". seen: Set of ids answered in practice.
  // pastMocks: arrays of ids from earlier mocks, oldest first. rand: () => [0,1), swappable for tests.
  function pick(live, n, { seen = new Set(), pastMocks = [], rand = Math.random } = {}) {
    const lastUse = new Map(); pastMocks.forEach((ids, i) => ids.forEach(id => lastUse.set(id, i)));
    // Lower tier = better. 0: new to mocks and to practice. 1: new to mocks. 2+: used in a mock (older = lower).
    const tier = q => lastUse.has(q.id) ? 2 + lastUse.get(q.id) : seen.has(q.id) ? 1 : 0;
    const shuffled = live.map(q => ({ q, t: tier(q), r: rand() })).sort((a, b) => a.t - b.t || a.r - b.r).map(x => x.q);

    const want = quotas(n), have = {}, chosen = new Set();
    const target = { hard: Math.round(n * MIX.hard), easy: Math.round(n * MIX.easy) };
    const take = q => { chosen.add(q.id); have[q.clientNeeds] = (have[q.clientNeeds] || 0) + 1; };
    const room = q => (have[q.clientNeeds] || 0) < (want[q.clientNeeds] || 0);

    // Pass 1 and 2: hard, then easy, up to their targets, inside each category's quota.
    for (const d of ['hard', 'easy']) {
      let got = 0;
      for (const q of shuffled) { if (got >= target[d]) break; if (q.difficulty === d && !chosen.has(q.id) && room(q)) { take(q); got++; } }
    }
    // Pass 3: fill each category's quota with medium first, then anything left in that category.
    for (const pref of [d => d === 'medium', () => true])
      for (const q of shuffled) if (!chosen.has(q.id) && room(q) && pref(q.difficulty)) take(q);
    // Pass 4: a category short of questions lends its slots to the rest of the bank.
    for (const q of shuffled) { if (chosen.size >= n) break; if (!chosen.has(q.id)) take(q); }

    // Final order is random, so categories and difficulties are mixed through the exam.
    const ids = [...chosen];
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    return ids;
  }

  const api = { PLAN, SIZES, MIX, quotas, pick };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NCLEXMock = api;
})(typeof window !== 'undefined' ? window : globalThis);
