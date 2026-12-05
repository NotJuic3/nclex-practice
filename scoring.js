// NCLEX Practice: how one answer is scored. Shared by practice mode now, and by the mock exam
// and weekly challenge later, so every mode grades the same way.
//
// Rules (NCLEX partial-credit methods, NCSBN candidate bulletin):
//   mc   (one answer)       0/1: 1 point if right, else 0.
//   sata (select all)       +/-: +1 for each correct option picked, -1 for each wrong option picked,
//                           never below 0. Worth as many points as there are correct options.
//                           Missing a correct option costs nothing extra; it just isn't earned.
//
// score(q, picked) returns:
//   earned    points earned
//   possible  points available
//   frac      earned / possible, 0 to 1 (what summaries and leaderboards add up)
//   full      true only when the answer is exactly right (what "Retry missed" and the answer log's
//             "correct" column use, so old and new data mean the same thing)
//   partial   true when some, but not all, points were earned
(function (root) {
  const RULES = { mc: 'zero-one', sata: 'plus-minus' };

  function score(q, picked) {
    const key = new Set(q.answer), pick = [...new Set(picked)];
    const hits = pick.filter(k => key.has(k)).length, misses = pick.length - hits;
    const full = hits === key.size && misses === 0;
    let earned, possible;
    if (q.type === 'sata') { possible = key.size; earned = Math.max(0, hits - misses); }
    else { possible = 1; earned = full ? 1 : 0; }
    return { earned, possible, frac: possible ? earned / possible : 0, full, partial: earned > 0 && !full, rule: RULES[q.type] || 'zero-one' };
  }

  // Weekly challenge points (plan doc): the item's fraction times its difficulty weight.
  const WEIGHT = { easy: 1, medium: 2, hard: 3 };
  const points = (q, picked) => score(q, picked).frac * (WEIGHT[q.difficulty] || 1);

  const api = { score, points, WEIGHT, RULES };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.NCLEXScore = api;
})(typeof window !== 'undefined' ? window : globalThis);
