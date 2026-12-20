// NCLEX Practice: Next Gen case studies (unfolding cases).
// One client, six questions in Clinical Judgment order. The chart (nurses' notes, vitals, labs, orders)
// grows between questions. Like the real exam there is no going back, and answers + rationales
// show at the end of the case. Practice only for now: case answers are kept on this device
// (S.cases) and are not sent to the answer log yet (its question-id check only allows b#-q# ids).
// Scoring comes from scoring.js, so case items follow the same NCSBN partial-credit rules everywhere.
(function () {
  const CSS = `
.case-wrap{display:grid;gap:14px}
@media (min-width:980px){.case-wide .wrap{max-width:1180px}.case-wrap{grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start}
 .case-wrap .chart{position:sticky;top:10px;max-height:calc(100vh - 20px);overflow:auto}}
.chart{background:var(--sheet);border:1.5px solid var(--line);border-radius:16px;padding:14px}
.chart>summary{cursor:pointer;font:800 17px/1.3 var(--disp);min-height:44px;display:flex;align-items:center;gap:8px}
.chart .cli{font-size:15px;color:var(--mute);margin:4px 0 10px}
.ctabs{display:flex;gap:4px;flex-wrap:wrap;margin:0 0 10px}
.ctabs .chip{min-height:40px;padding:6px 12px;font-size:15px}
.ctabs .chip b{font-family:var(--mono);font-size:12px;margin-left:6px;color:var(--coral)}
.cpane{font-size:15px}
.cpane .ent{padding:8px 0;border-top:1px solid var(--line)}
.cpane .ent:first-child{border-top:0}
.cpane .ent.new{background:var(--you);border-left:4px solid var(--youedge);padding-left:10px;margin-left:-14px;padding-right:6px}
.cpane .t{font-family:var(--mono);font-weight:600;font-size:13px;color:var(--mute);margin-right:6px}
.vt{width:100%;border-collapse:collapse;font-family:var(--mono);font-size:13px}
.vt th,.vt td{padding:6px 6px;border-top:1px solid var(--line);text-align:left;vertical-align:top}
.vt tr.new td{background:var(--you)}
.vt .hi{color:var(--coral);font-weight:700}
.mrow{border:2px solid var(--edge);border-radius:14px;padding:10px 12px;margin:0 0 10px}
.mrow .rt{display:block;margin-bottom:8px}
.mrow .chips .chip{flex:1 1 0;text-align:center}
.mrow .chips .chip{min-width:0;padding-left:8px;padding-right:8px}
@media (max-width:560px){.mrow.c3 .chips{flex-direction:column;gap:6px}.mrow.c3 .chips .chip{flex:none;width:100%}}
.mrow.ok{border-color:var(--goodedge);background:var(--goodbg)}.mrow.bad{border-color:var(--badedge);background:var(--coralbg)}
.mrow .chip:disabled{opacity:1}.mrow .chip:disabled[aria-pressed=false]{opacity:.5}
.mrow .why{display:block;font-size:15px;color:var(--mute);margin-top:6px}
.cloze{font-size:18px;line-height:2.1}
.cloze select{font:inherit;font-size:16px;min-height:44px;max-width:100%;padding:4px 8px;border-radius:10px;border:2px solid var(--edge);background:var(--sheet);color:var(--ink)}
.cloze .ok{border-color:var(--goodedge);background:var(--goodbg)}.cloze .bad{border-color:var(--badedge);background:var(--coralbg)}
.cstep{font:600 13px/1 var(--mono);color:var(--teal2);text-transform:uppercase;letter-spacing:.04em}
.cres{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid var(--line)}
`;

  // Abnormal-looking values get a lab-style highlight only when a range is printed (labs) -- vitals
  // are left plain so the chart never answers a "which findings need follow-up" question for the student.
  function factory(ctx) {
    const { $, esc, header, app, save, home, score } = ctx;
    const S = () => ctx.S();
    let CASES = [];
    if (!document.getElementById('case-css')) { const s = document.createElement('style'); s.id = 'case-css'; s.textContent = CSS; document.head.appendChild(s); }

    const preview = /[?&]preview=cases\b/.test(location.search);
    const shown = () => CASES.filter(c => c.status === 'live' || (preview && c.status === 'draft'));
    const st = id => (S().cases ||= {})[id];

    function setCases(list) { CASES = Array.isArray(list) ? list : []; }

    // Home: all cases sit in one collapsible group so the cards below them (the class challenge) stay in view.
    // Closed by default; opens by itself while a case is half done, and remembers a tap until reload.
    let grpOpen = null;
    function sheet() {
      const L = shown(); if (!L.length) return '';
      const ICO = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v3h6V3M9 11h6M9 15h4"/></svg>';
      const busy = L.some(c => { const s = st(c.id); return s && !s.done && s.picks.length; });
      const doneN = L.filter(c => (st(c.id) || {}).done).length;
      const open = grpOpen === null ? busy : grpOpen;
      const rows = L.map(c => { const s = st(c.id), done = s && s.done, n = s ? s.picks.length : 0;
        const line = done ? `Done: ${s.pct}% · review the rationales any time` : n ? `${n} of 6 answered` : `One client, 6 questions, the chart updates as you go`;
        return `<div class="case1"><b>${esc(c.title)}${c.status !== 'live' ? ' (draft preview)' : ''}</b>
        <span class="al">${esc(line)}</span>
        <div class="row"><button class="btn" data-case="${esc(c.id)}">${done ? 'Review' : n ? 'Continue' : 'Start case'}</button>${done ? `<button class="link" data-case-redo="${esc(c.id)}">Start over</button>` : ''}</div></div>`; }).join('');
      return `<details class="act casegrp" id="casegrp" ${open ? 'open' : ''}><summary><span class="ico vio">${ICO}</span><b>Case studies</b>
        <span class="al">${L.length} Next Gen cases${doneN ? `, ${doneN} done` : ''}. Tap to see them.</span></summary>${rows}</details>`;
    }
    function bind() {
      const g = app.querySelector('#casegrp'); if (g) g.ontoggle = () => { grpOpen = g.open; };
      app.querySelectorAll('[data-case]').forEach(b => b.onclick = () => open(b.dataset.case));
      app.querySelectorAll('[data-case-redo]').forEach(b => b.onclick = () => { delete S().cases[b.dataset.caseRedo]; save(); open(b.dataset.caseRedo); });
    }
    function open(id) {
      const c = CASES.find(x => x.id === id); if (!c) return home();
      const s = (S().cases ||= {})[id] ||= { picks: [], done: false }; save();
      s.done ? results(c) : item(c);
    }
    const leave = () => { document.body.classList.remove('case-wide'); home(); };

    // ---- Chart: everything up to and including the current stage; this stage's entries are marked New.
    function chart(c, upto, tab) {
      const stages = c.stages.filter(x => x.n <= upto), cur = upto;
      const col = k => stages.flatMap(x => (x.chart[k] || []).map(e => ({ e, n: x.n })));
      const notes = col('nursesNotes'), vit = col('vitals'), labs = col('labs'), ord = col('orders');
      const newCount = a => a.filter(x => x.n === cur).length;
      const tabs = [['notes', "Nurses' notes", notes], ['vitals', 'Vital signs', vit], ['labs', 'Labs', labs], ['orders', 'Orders', ord]];
      const pane = {
        notes: () => notes.map(x => `<div class="ent ${x.n === cur ? 'new' : ''}">${esc(x.e)}</div>`).join('') || '<p class="empty">None yet.</p>',
        vitals: () => vit.length ? `<table class="vt"><thead><tr><th>Time</th><th>T</th><th>HR</th><th>RR</th><th>BP</th><th>SpO2</th><th>Pain</th></tr></thead><tbody>${vit.map(x => { const v = x.e;
          return `<tr class="${x.n === cur ? 'new' : ''}"><td>${esc(v.time)}</td><td>${esc(v.T || '')}</td><td>${esc(v.HR ?? '')}</td><td>${esc(v.RR ?? '')}</td><td>${esc(v.BP || '')}</td><td>${esc(v.SpO2 || '')}</td><td>${esc(v.pain || '')}</td></tr>`; }).join('')}</tbody></table>` : '<p class="empty">None yet.</p>',
        labs: () => labs.length ? `<table class="vt"><thead><tr><th>Time</th><th>Test</th><th>Result</th><th>Normal</th></tr></thead><tbody>${labs.map(x => { const l = x.e;
          return `<tr class="${x.n === cur ? 'new' : ''}"><td>${esc(l.time)}</td><td>${esc(l.name)}</td><td>${esc(l.value)} ${esc(l.unit || '')}</td><td>${esc(l.range || '')}</td></tr>`; }).join('')}</tbody></table>` : '<p class="empty">None yet.</p>',
        orders: () => ord.map(x => `<div class="ent ${x.n === cur ? 'new' : ''}">${esc(x.e)}</div>`).join('') || '<p class="empty">None yet.</p>',
      };
      const cl = c.client;
      return `<details class="chart" open><summary>Client chart</summary>
        <p class="cli">${esc(cl.age)}-year-old ${esc(cl.sex)} · ${esc(cl.setting)} · ${esc(cl.admitReason)}<br>History: ${esc(cl.history)} · Allergies: ${esc(cl.allergies)}</p>
        <div class="ctabs" role="tablist">${tabs.map(([k, l, a]) => `<button class="chip" role="tab" data-tab="${k}" aria-pressed="${k === tab}" aria-selected="${k === tab}">${l}${newCount(a) ? `<b>NEW ${newCount(a)}</b>` : ''}</button>`).join('')}</div>
        <div class="cpane" role="tabpanel">${pane[tab]()}</div></details>`;
    }

    // ---- One item. Picks: mc/sata = array of keys; matrix = {row: [col]}; dropdown = {blank: key}.
    function itemBody(q, pick, reveal) {
      if (q.type === 'mc' || q.type === 'sata') {
        const key = new Set(q.answer);
        return `<div id="opts" class="${q.type === 'sata' ? 'sata-q' : ''}">${q.options.map(o => { const on = pick.includes(o.key);
          const cls = reveal ? (key.has(o.key) ? (on ? 'ok got' : 'miss') : on ? 'bad' : '') : '';
          return `<${reveal ? 'div' : 'button'} class="opt ${cls}" data-k="${o.key}" aria-pressed="${on}"><span class="k">${o.key}</span><span>${esc(o.text)}${reveal ? `<span class="tag">${key.has(o.key) ? (on ? 'Correct, you chose it' : 'Correct, you missed it') : on ? 'Not correct, you chose it' : ''}</span><span class="why">${esc(q.rationales[o.key])}</span>` : ''}</span></${reveal ? 'div' : 'button'}>`; }).join('')}</div>`;
      }
      if (q.type === 'matrix') {
        return `<div id="opts">${q.rows.map(r => { const got = pick[r.key] || [], ans = q.answer[r.key];
          const right = got.length === ans.length && got.every(k => ans.includes(k));
          return `<div class="mrow ${q.columns.length > 2 ? 'c3' : ''} ${reveal ? (right ? 'ok' : 'bad') : ''}" role="group" aria-label="${esc(r.text)}"><span class="rt">${esc(r.text)}</span>
            <div class="chips">${q.columns.map(cl => `<button class="chip" data-r="${r.key}" data-c="${cl.key}" aria-pressed="${got.includes(cl.key)}" ${reveal ? 'disabled' : ''}>${esc(cl.text)}</button>`).join('')}</div>
            ${reveal ? `<span class="why"><b>${right ? 'Correct' : 'Answer: ' + esc(q.columns.filter(x => ans.includes(x.key)).map(x => x.text).join(', '))}.</b> ${esc(q.rationales[r.key])}</span>` : ''}</div>`; }).join('')}</div>`;
      }
      // dropdown and dropdown-rationale
      let i = 0;
      const sentence = esc(q.template).replace(/\{\{(\w+)\}\}/g, (_, b) => { const B = q.blanks[b]; i++;
        const cls = reveal ? (pick[b] === B.answer ? 'ok' : 'bad') : '';
        return `<select data-b="${b}" class="${cls}" aria-label="Blank ${i}" ${reveal ? 'disabled' : ''}><option value="">Select…</option>${B.options.map(o => `<option value="${o.key}" ${pick[b] === o.key ? 'selected' : ''}>${esc(o.text)}</option>`).join('')}</select>`; });
      const why = reveal ? Object.keys(q.blanks).map((b, n) => { const B = q.blanks[b]; return `<p class="note"><b>Blank ${n + 1}: ${esc(B.options.find(o => o.key === B.answer).text)}.</b> ${esc(q.rationales[b])}</p>`; }).join('') : '';
      return `<div id="opts"><p class="cloze">${sentence}</p>${why}</div>`;
    }
    const complete = (q, p) => q.type === 'mc' || q.type === 'sata' ? p.length > 0
      : q.type === 'matrix' ? q.rows.every(r => (p[r.key] || []).length) : Object.keys(q.blanks).every(b => p[b]);

    // Matrix rows are shuffled once per attempt (and kept, so a reload or the review shows the same order),
    // so the correct answers never sit in a tell-tale block.
    function view(c, s, i) {
      const q = c.items[i]; if (q.type !== 'matrix') return q;
      const ord = (s.ord ||= {})[i] ||= q.rows.map(r => r.key).sort(() => Math.random() - .5);
      return Object.assign({}, q, { rows: ord.map(k => q.rows.find(r => r.key === k)).filter(Boolean) });
    }
    function item(c, tab = 'notes') {
      const s = st(c.id), i = s.picks.length, q = view(c, s, i); save();
      document.body.classList.add('case-wide');
      header(`Case study: ${c.title}`, `Question ${i + 1} of 6`);
      let pick = s.cur && s.cur.i === i ? s.cur.p : (q.type === 'mc' || q.type === 'sata' ? [] : {});
      const draw = () => {
        app.innerHTML = `<div class="case-wrap">${chart(c, q.stage, tab)}
          <section class="sheet"><span class="cstep">${esc(q.cjmm)} · ${(d => d ? esc(d[0]) + ' · ' : '')(/^Day \d+/.exec(c.stages[q.stage - 1].label || ''))}${esc(c.stages[q.stage - 1].time)}</span>
            <h2 style="margin-top:8px">${esc(q.stem)}</h2>
            ${itemBody(q, pick, false)}
            <p class="empty" style="font-size:14px;margin:4px 0 0">You can't go back after you submit, like the real exam. Answers and rationales come at the end of the case.</p>
            <div class="bar-act"><button class="btn pri" id="sub" ${complete(q, pick) ? '' : 'disabled'}>Submit answer</button></div></section></div>
          <div class="row" style="justify-content:space-between"><button class="link" id="quit">Stop for now (progress is saved)</button><button class="link flag" id="flag">Report this question</button></div>`;
        app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; const y = scrollY; draw(); scrollTo(0, y); });
        const keep = () => { s.cur = { i, p: pick }; save(); $('#sub').disabled = !complete(q, pick); };
        if (q.type === 'mc' || q.type === 'sata') app.querySelectorAll('.opt').forEach(b => b.onclick = () => { const k = b.dataset.k;
          pick = q.type === 'mc' ? [k] : pick.includes(k) ? pick.filter(x => x !== k) : [...pick, k];
          app.querySelectorAll('.opt').forEach(o => o.setAttribute('aria-pressed', pick.includes(o.dataset.k))); keep(); });
        if (q.type === 'matrix') app.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const r = b.dataset.r, cl = b.dataset.c, cur = pick[r] || [];
          pick[r] = q.multi ? (cur.includes(cl) ? cur.filter(x => x !== cl) : [...cur, cl]) : [cl];
          app.querySelectorAll(`[data-r="${r}"]`).forEach(x => x.setAttribute('aria-pressed', pick[r].includes(x.dataset.c))); keep(); });
        app.querySelectorAll('select[data-b]').forEach(sel => sel.onchange = () => { pick[sel.dataset.b] = sel.value; keep(); });
        $('#sub').onclick = () => { const sc = score(q, pick); s.picks.push({ p: pick, earned: sc.earned, possible: sc.possible, full: sc.full }); delete s.cur;
          if (s.picks.length === c.items.length) finish(c); else { save(); scrollTo(0, 0); item(c); } };
        $('#quit').onclick = leave;
        $('#flag').onclick = () => ctx.report({ id: q.id });
      };
      draw();
    }
    function finish(c) {
      const s = st(c.id), e = s.picks.reduce((a, x) => a + x.earned, 0), p = s.picks.reduce((a, x) => a + x.possible, 0);
      s.done = true; s.pct = p ? Math.round(100 * e / p) : 0; s.earned = e; s.possible = p; s.date = new Date().toLocaleDateString('en-CA'); save(); results(c);
    }
    function results(c) {
      const s = st(c.id); document.body.classList.add('case-wide'); scrollTo(0, 0);
      header(`Case study: ${c.title}`, `${s.earned} of ${s.possible} points (${s.pct}%)`);
      app.innerHTML = `<section class="sheet"><h2>Your results</h2>
        ${c.items.map((q, i) => { const x = s.picks[i]; return `<div class="cres"><span>Q${i + 1} · ${esc(q.cjmm)}</span><b>${x.earned} / ${x.possible}</b></div>`; }).join('')}
        <p class="empty" style="font-size:15px">Next Gen items give partial credit: a point for each row or blank you get right. Linked "because" pairs need both parts right. Select-all items lose a point for each wrong pick.</p></section>
        ${c.items.map((q, i) => `<div class="case-wrap" style="margin-bottom:14px">${chart(c, q.stage, 'notes')}<section class="sheet"><span class="cstep">Q${i + 1} · ${esc(q.cjmm)} · ${s.picks[i].earned} of ${s.picks[i].possible}</span>
          <h2 style="margin-top:8px">${esc(q.stem)}</h2>${itemBody(view(c, s, i), s.picks[i].p, true)}</section></div>`).join('')}
        <div class="row"><button class="btn pri" id="home">Home</button><button class="btn ghost" id="redo">Start this case over</button></div>`;
      app.querySelectorAll('.chart').forEach((d, n) => { if (n) d.open = false; });
      // Chart tabs inside the review: switch panes in place.
      const tabs = (w, n) => w.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => {
        const tmp = document.createElement('div'); tmp.innerHTML = chart(c, c.items[n].stage, b.dataset.tab);
        w.querySelector('.chart').replaceWith(tmp.firstElementChild); tabs(w, n); });
      app.querySelectorAll('.case-wrap').forEach(tabs);
      $('#home').onclick = leave;
      $('#redo').onclick = () => { delete S().cases[c.id]; save(); open(c.id); };
    }
    return { setCases, sheet, bind, open, leave };
  }
  window.NCLEXCases = factory;
})();
