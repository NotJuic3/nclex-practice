// Validates questions.json (and any incoming/*.json) against SCHEMA.md. Usage: node validate.mjs [file...]
import fs from 'fs'; import path from 'path';
const dir = path.dirname(new URL(import.meta.url).pathname);
const CN = ["Management of Care","Safety and Infection Prevention and Control","Health Promotion and Maintenance","Psychosocial Integrity","Basic Care and Comfort","Pharmacological and Parenteral Therapies","Reduction of Risk Potential","Physiological Adaptation"];
const CJ = ["Recognize Cues","Analyze Cues","Prioritize Hypotheses","Generate Solutions","Take Action","Evaluate Outcomes"];
const files = process.argv.slice(2).length ? process.argv.slice(2) : [path.join(dir,'questions.json')];
let bad = 0; const ids = new Set();
for (const f of files) {
  const arr = JSON.parse(fs.readFileSync(f,'utf8'));
  if (!Array.isArray(arr)) { console.log(f,': not an array'); bad++; continue; }
  for (const q of arr) {
    const e = []; const keys = (q.options||[]).map(o=>o.key);
    if (!/^b[\w]+-q\d+$/.test(q.id||'')) e.push('id format');
    if (ids.has(q.id)) e.push('duplicate id'); ids.add(q.id);
    if (!['live','pulled','draft'].includes(q.status)) e.push('status');
    if (!['mc','sata'].includes(q.type)) e.push('type');
    if (!q.stem) e.push('stem');
    if (q.type==='mc' && keys.length!==4) e.push('mc needs 4 options');
    if (q.type==='sata' && (keys.length<5||keys.length>6)) e.push('sata needs 5-6 options');
    if (keys.join('')!=='ABCDEF'.slice(0,keys.length)) e.push('option keys must run A, B, C...');
    if (!Array.isArray(q.answer)||!q.answer.length||q.answer.some(a=>!keys.includes(a))) e.push('answer');
    if (q.type==='mc' && q.answer?.length!==1) e.push('mc has exactly one answer');
    for (const k of keys) if (!q.rationales?.[k]) e.push('rationale missing for '+k);
    if (/^[A-F] \((correct|wrong)\)/.test(Object.values(q.rationales||{}).join('\n'))) e.push('strip "X (correct)." lead-ins');
    if (!CN.includes(q.clientNeeds)) e.push('clientNeeds: '+q.clientNeeds);
    if (!CJ.includes(q.cjmm)) e.push('cjmm: '+q.cjmm);
    if (!['easy','medium','hard'].includes(q.difficulty)) e.push('difficulty');
    if (!Array.isArray(q.topics)) e.push('topics');
    if (!Array.isArray(q.sources)||!q.sources.length||q.sources.some(s=>!s.fact||!s.cite)) e.push('sources');
    if (e.length) { bad++; console.log(`${path.basename(f)} ${q.id}: ${e.join('; ')}`); }
  }
}
console.log(bad ? `${bad} problem question(s)` : `OK: ${ids.size} questions`); process.exit(bad?1:0);
