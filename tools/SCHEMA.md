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

# Next Gen case studies: cases.json

`cases.json` is a JSON array of unfolding case studies. The app shows a case card on the home screen for each `"status": "live"` case (drafts only with `?preview=cases` in the URL, for checking a case before it is approved). Check with `node tools/validate-cases.mjs`; the "Check questions" workflow runs it on every PR. Like questions.json, only approved cases go in this public file: no drafts, no `authorNote`.

```json
{
  "id": "c1", "status": "live", "approved": "2027-01-05", "title": "Adult admitted with a persistent cough ...",
  "client": { "age": 54, "sex": "male", "setting": "medical-surgical unit", "admitReason": "...", "history": "...", "allergies": "..." },
  "stages": [   // exactly 6, times move forward (24-hour HHMM). Each stage lists only what is NEW; the app shows everything so far.
    { "n": 1, "time": "0800", "label": "Admission",
      "chart": { "nursesNotes": ["0800 ..."], "vitals": [{ "time": "0800", "T": "38.6 C (101.5 F)", "HR": 104, "RR": 24, "BP": "118/74", "SpO2": "90% on room air", "pain": "3/10" }],
                 "labs": [{ "time": "0855", "name": "WBC", "value": "15,200", "unit": "cells/mm3", "range": "4,500-11,000" }], "orders": ["..."] } }
  ],
  "items": [    // exactly 6, one per stage, in Clinical Judgment order (Recognize Cues ... Evaluate Outcomes)
    { "id": "c1-i1", "stage": 1, "cjmm": "Recognize Cues", "clientNeeds": "...", "difficulty": "medium", "type": "matrix", "stem": "...",
      "sources": [{ "fact": "...", "cite": "Medical-Surgical_Nursing.txt:19386-19389" }], "rationales": { "r1": "..." } }
  ]
}
```

Item types and their answer format (scoring.js scores them with the NCSBN rules):
- `mc`, `sata`: as in questions.json (`options`, `answer` array). mc 0/1, sata +/-.
- `matrix`: `columns` [{key,text}], `rows` [{key,text}], `answer` {rowKey: [colKey]}, optional `"multi": true` for several answers per row. One per row = 0/1 per row; multi = +/- across the item. One rationale per row. The app shuffles rows.
- `dropdown`: `template` with `{{b1}}` blanks, `blanks` {b1: {options: [{key,text}], answer: "A"}}, one rationale per blank. 0/1 per blank.
- `dropdown-rationale`: as dropdown plus `linked` [["b1","b2"]]: a linked group earns one point only if every blank in it is right.

The validator also checks that each item's own answer key scores full marks.
Case answers stay on the device for now (`S.cases`); they are not sent to the answer log, whose question-id check only accepts `b#-q#` ids.
