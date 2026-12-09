# NCLEX Practice

A free NCLEX-RN style practice tool for nursing students. 184 reviewed questions, each with a rationale for every answer choice, the priority framework it tests, and the textbook sources behind it.

**Use it:** https://notjuic3.github.io/nclex-practice/ (live once GitHub Pages is turned on)

## What it does

- Filter by NCLEX client-needs category or topic, or practice a random mix
- Serves questions you haven't seen first
- Answers and rationales at the end of a set, like the real exam, or after each question if you prefer
- Strengths and weak spots by category, a day streak, and "retry the ones I missed"
- A timed mock NCLEX (75 or 40 questions) in the test plan's category mix
- A **weekly class challenge**: the same 20 questions for everyone in a class each week, graded on the server, with a class leaderboard. Join with a class code and a nickname; no account. See [`supabase/README.md`](supabase/README.md#weekly-class-challenge).
- **Report this question** on every item, plus a **Send feedback** button. Both open a short Google Form. No sign-in, no contact info needed.

Your progress is saved only in your own browser on your own device. Switching phones or clearing your browser data starts you over.

**Anonymous answer data.** To find questions that are too hard, too easy, or keyed wrong, the app can share each answer anonymously: which question, what you picked, whether it was right, how long it took, and a random ID made by your browser. No name, email or account. You can turn this off or delete your shared answers from the **Your data** card on the home page. Details: [`supabase/README.md`](supabase/README.md).

## How the questions are made

Questions are drafted with AI (Claude), checked by a separate AI review step against a written item-writing rubric, and reviewed by a nursing student. Facts are checked against the free [OpenStax](https://openstax.org) nursing textbooks, FDA drug labels (DailyMed), and the NCSBN 2026 NCLEX-RN test plan.

**This is a study aid, not official NCLEX material.** It is not affiliated with NCSBN. Never use it for patient-care decisions. If you find an error, please report it with the button in the app.

## Files

| File | What it is |
|---|---|
| `index.html` | The whole app: one page, no build step |
| `questions.json` | The approved question bank (live questions only) |
| `tools/SCHEMA.md` | The format every question follows |
| `tools/validate.mjs` | Checks `questions.json` against that format: `node tools/validate.mjs questions.json` |
| `config.js` | Answer-log settings (blank = no logging) |
| `supabase/` | Database setup, difficulty report, and how the answer log and weekly challenge work |
| `weeks.json` | The 20 question IDs for each challenge week (made by `tools/weeks.mjs`) |
| `.github/workflows/validate.yml` | Runs that check automatically on every pull request |

To take a question out of practice without deleting it, change its `"status"` from `"live"` to `"pulled"`.

To run it on your own computer: `python3 -m http.server` in this folder, then open http://localhost:8000. (Opening `index.html` straight from your files won't load the questions.)

## Licensing

This project uses two licenses, one for the questions and one for the code.

| Part | License | What it means |
|---|---|---|
| Questions (`questions.json`) and docs | [CC BY-NC-SA 4.0](LICENSE) | Free to use and share with credit. Not for sale. Adaptations must use the same license. |
| App code (`index.html`, `config.js`, `tools/`, `supabase/`, workflows) | [AGPL-3.0-or-later](LICENSE-CODE) | Anyone can use, change and host the app, but if they run a changed version for others, they must share their code under the same license. |

**Why the split:** the questions build on OpenStax textbooks (© Rice University, CC BY-NC-SA 4.0), so they keep that license and stay free. The code uses the AGPL so that any improved version someone hosts stays open for everyone to learn from and build on.
