# NCLEX practice app: question schema v1

The app loads `questions.json` from the repository root: one JSON array, one object per question.
Only questions with `"status": "live"` are served. Anything else (draft, pulled) is ignored by the app.

New questions arrive by pull request. Run `node tools/validate.mjs questions.json` before opening one; the "Check questions" workflow runs it on every PR too. Only approved questions go in this public file: no drafts, and no `authorNote` field.

```json
{
  "id": "b1-q1",                       // unique, stable forever. "<batch>-q<n>". Never reuse an id.
  "batch": "b1",
  "status": "live",                    // live | pulled | draft
  "approved": "2026-12-01",            // date the question passed review
  "type": "mc",                        // mc (one answer) | sata (select all that apply)
  "stem": "A client with bipolar disorder ...",
  "options": [ { "key": "A", "text": "..." }, ... ],   // 4 for mc, 5-6 for sata
  "answer": ["C"],                     // always an array; sata may hold several keys
  "rationales": { "A": "...", "B": "...", "C": "...", "D": "..." },   // one per option, approved wording, WITHOUT the "C (correct)." lead-in: the app adds the label
  "note": "",                          // optional extra rationale text shown under the options (e.g. a shared mechanism line)
  "authorNote": "",                    // private working copy ONLY: drafting notes. Stripped before questions reach this repo. "note" IS shown to students.
  "framework": "Safety",               // priority framework named in the rationale, or "" if none
  "clientNeeds": "Pharmacological and Parenteral Therapies",   // exactly one of the 8 NCSBN subcategories below
  "cjmm": "Evaluate Outcomes",         // Recognize Cues | Analyze Cues | Prioritize Hypotheses | Generate Solutions | Take Action | Evaluate Outcomes
  "difficulty": "easy",                // easy | medium | hard
  "topics": ["Psych pharm", "Lithium", "Negative stem"],     // free tags; reuse existing ones where possible
  "sources": [ { "fact": "...", "cite": "Pharmacology for Nurses 13.3 Mood Stabilizers" } ]   // verified rows only
}
```

Scoring (scoring.js, shared by every mode): `mc` is 0/1. `sata` uses NCLEX +/- partial credit: +1 per correct option picked, -1 per wrong option picked, floor 0, worth as many points as it has correct options. So every option in a SATA item must be right or wrong on its own, or a partial score means nothing.

The 8 NCSBN client-needs subcategories (exact spelling):
Management of Care · Safety and Infection Prevention and Control · Health Promotion and Maintenance · Psychosocial Integrity ·
Basic Care and Comfort · Pharmacological and Parenteral Therapies · Reduction of Risk Potential · Physiological Adaptation

Topic tags in use: Psych pharm, Pediatrics, Maternal-newborn, Blood products, Neuro, Respiratory, Immune, Negative stem, Priority.
The app groups the 8 subcategories under their 4 parent categories itself.
