// Validates cases.json (Next Gen case studies) against tools/SCHEMA.md. Usage: node tools/validate-cases.mjs [file...]
import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const { score } = createRequire(import.meta.url)('../scoring.js');
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const CN = ["Management of Care","Safety and Infection Prevention and Control","Health Promotion and Maintenance","Psychosocial Integrity","Basic Care and Comfort","Pharmacological and Parenteral Therapies","Reduction of Risk Potential","Physiological Adaptation"];
const CJ = ["Recognize Cues","Analyze Cues","Prioritize Hypotheses","Generate Solutions","Take Action","Evaluate Outcomes"];
const TYPES = ['mc','sata','matrix','dropdown','dropdown-rationale'];
const files = process.argv.slice(2).length ? process.argv.slice(2) : [path.join(root,'cases.json')];
let bad = 0, n = 0; const ids = new Set();
const err = (where, e) => { bad++; console.log(`${where}: ${e}`); };
for (const f of files) {
  const arr = JSON.parse(fs.readFileSync(f,'utf8'));
  if (!Array.isArray(arr)) { err(f, 'not an array'); continue; }
  for (const c of arr) {
    n++; const w = `${path.basename(f)} ${c.id}`;
    if (!/^c\d+$/.test(c.id||'')) err(w, 'case id must look like c1');
    if (ids.has(c.id)) err(w, 'duplicate case id'); ids.add(c.id);
    if (!['live','pulled','draft'].includes(c.status)) err(w, 'status');
    if (c.status === 'live' && !/^\d{4}-\d\d-\d\d$/.test(c.approved||'')) err(w, 'live case needs an approved date');
    if ('authorNote' in c) err(w, 'remove authorNote before publishing');
    if (!c.title || !c.client) err(w, 'title and client');
    const st = c.stages || [], it = c.items || [];
    if (st.length !== 6 || it.length !== 6) err(w, 'needs exactly 6 stages and 6 items');
    st.forEach((s, i) => { if (s.n !== i + 1) err(w, `stage ${i+1} numbered ${s.n}`); if (!/^\d{4}$/.test(s.time||'')) err(w, `stage ${s.n} time must be 24-hour HHMM`);
      if (i && s.time < st[i-1].time) err(w, `stage ${s.n} goes back in time`); if (!s.chart) err(w, `stage ${s.n} chart`);
      ((s.chart || {}).labs || []).forEach((l, j) => ['name', 'value', 'time'].forEach(k => { if (!l || typeof l[k] !== 'string' || !l[k].trim()) err(w, `stage ${s.n} lab ${j + 1} needs ${k} (the app shows name, value, unit, range, time)`); })); });
    it.forEach((q, i) => {
      const iw = `${w} ${q.id}`;
      if (q.id !== `${c.id}-i${i+1}`) err(iw, `item ${i+1} id must be ${c.id}-i${i+1}`);
      if (q.stage !== i + 1) err(iw, 'item stage must match its position');
      if (q.cjmm !== CJ[i]) err(iw, `item ${i+1} must test ${CJ[i]} (case steps run in order)`);
      if (!CN.includes(q.clientNeeds)) err(iw, 'clientNeeds');
      if (!['easy','medium','hard'].includes(q.difficulty)) err(iw, 'difficulty');
      if (!TYPES.includes(q.type)) err(iw, 'type'); if (!q.stem) err(iw, 'stem');
      if (!Array.isArray(q.sources) || !q.sources.length || q.sources.some(s => !s.fact || !s.cite)) err(iw, 'sources');
      const R = q.rationales || {};
      if (q.type === 'mc' || q.type === 'sata') {
        const keys = (q.options||[]).map(o => o.key);
        if (keys.join('') !== 'ABCDEFGH'.slice(0, keys.length)) err(iw, 'option keys must run A, B, C...');
        if (q.type === 'mc' && (keys.length < 4 || q.answer?.length !== 1)) err(iw, 'mc needs 4+ options and one answer');
        if (q.type === 'sata' && (keys.length < 5 || !q.answer?.length)) err(iw, 'sata needs 5+ options');
        if (!Array.isArray(q.answer) || q.answer.some(a => !keys.includes(a))) err(iw, 'answer');
        for (const k of keys) if (!R[k]) err(iw, 'rationale missing for ' + k);
      }
      if (q.type === 'matrix') {
        const cols = (q.columns||[]).map(x => x.key), rows = q.rows || [];
        if (cols.length < 2 || rows.length < 3) err(iw, 'matrix needs 2+ columns and 3+ rows');
        for (const r of rows) { const a = q.answer?.[r.key];
          if (!Array.isArray(a) || !a.length || a.some(k => !cols.includes(k))) err(iw, `row ${r.key} answer`);
          else if (!q.multi && a.length !== 1) err(iw, `row ${r.key} needs exactly one answer (or set multi)`);
          if (!R[r.key]) err(iw, 'rationale missing for ' + r.key); }
      }
      if (q.type === 'dropdown' || q.type === 'dropdown-rationale') {
        const B = q.blanks || {}, inT = [...(q.template||'').matchAll(/\{\{(\w+)\}\}/g)].map(m => m[1]);
        if (!inT.length || inT.join() !== Object.keys(B).join()) err(iw, 'template blanks and blanks object must match, in order');
        for (const [k, b] of Object.entries(B)) { const ks = (b.options||[]).map(o => o.key);
          if (ks.length < 3) err(iw, `blank ${k} needs 3+ options`); if (!ks.includes(b.answer)) err(iw, `blank ${k} answer`);
          if (!R[k]) err(iw, 'rationale missing for ' + k); }
        if (q.type === 'dropdown-rationale' && !(q.linked||[]).length) err(iw, 'dropdown-rationale needs linked blanks');
        for (const g of q.linked||[]) for (const k of g) if (!B[k]) err(iw, `linked blank ${k} does not exist`);
      }
      // The answer key itself must score full marks with scoring.js (catches key/format mismatches).
      try { const key = q.type === 'mc' || q.type === 'sata' ? q.answer : q.type === 'matrix' ? q.answer
          : Object.fromEntries(Object.entries(q.blanks || {}).map(([k, b]) => [k, b.answer]));
        if (!score(q, key).full) err(iw, 'the answer key does not score full marks'); } catch (e) { err(iw, 'scoring failed: ' + e.message); }
    });
  }
}
console.log(bad ? `${bad} problem(s)` : `OK: ${n} case(s)`); process.exit(bad ? 1 : 0);
