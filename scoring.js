// NCLEX Practice: how one answer is scored. Shared by practice mode now, and by the mock exam
// and weekly challenge, and Next Gen case-study items, so every mode grades the same way.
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
  const RULES = { mc: 'zero-one', sata: 'plus-minus', matrix: 'zero-one', 'matrix-multi': 'plus-minus', dropdown: 'zero-one', 'dropdown-rationale': 'rationale' };
  const out = (earned, possible, full, rule) => ({ earned, possible, frac: possible ? earned / possible : 0, full, partial: earned > 0 && !full, rule });

  // Next Gen case-study item types (NCSBN rules). picked is an object, not an array:
  //   matrix              {rowKey: [colKey, ...]}  one column per row: 0/1 per row.
  //                       q.multi = true (several per row): +/- across the item, floor 0.
  //   dropdown            {blankKey: optionKey}    0/1 per blank.
  //   dropdown-rationale  same picks; blanks listed together in q.linked earn ONE point only if all are right
  //                       (the "rationale" rule); any blank not in a group scores 0/1 on its own.
  const CASE_TYPES = {
    matrix(q, p) {
      if (!q.multi) {
        let earned = 0;
        for (const r of q.rows) { const pk = p[r.key] || []; if (pk.length === 1 && (q.answer[r.key] || []).includes(pk[0])) earned++; }
        return out(earned, q.rows.length, earned === q.rows.length, 'zero-one');
      }
      let hits = 0, misses = 0, possible = 0;
      for (const r of q.rows) { const key = new Set(q.answer[r.key] || []); possible += key.size;
        for (const c of new Set(p[r.key] || [])) key.has(c) ? hits++ : misses++; }
      const earned = Math.max(0, hits - misses);
      return out(earned, possible, hits === possible && misses === 0, 'plus-minus');
    },
    dropdown(q, p) {
      const ks = Object.keys(q.blanks); let earned = 0;
      for (const k of ks) if (p[k] === q.blanks[k].answer) earned++;
      return out(earned, ks.length, earned === ks.length, 'zero-one');
    },
    'dropdown-rationale'(q, p) {
      const groups = (q.linked || []).map(g => g.slice()), inGroup = new Set(groups.flat());
      for (const k of Object.keys(q.blanks)) if (!inGroup.has(k)) groups.push([k]);
      let earned = 0;
      for (const g of groups) if (g.every(k => p[k] === q.blanks[k].answer)) earned++;
      return out(earned, groups.length, earned === groups.length, 'rationale');
    },
  };

  function score(q, picked) {
    if (CASE_TYPES[q.type]) return CASE_TYPES[q.type](q, picked || {});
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
