# Anonymous answer log

The app can log each answer anonymously so we can measure how hard each question really is,
instead of relying only on our easy/medium/hard tags. It is **off until `config.js` is filled in**.

## What gets stored

One row per answer: question ID, a fingerprint of the question's text (so edits can be told apart),
first attempt or not, option(s) picked, right or wrong, time to answer, the optional Sure/Guessing tap,
practice or retry mode, app version, and a random ID made by the browser. No names, emails, IP addresses
or accounts are stored in the table (Supabase keeps short-lived server request logs, as any web host does). Players see a notice the first time, can turn sharing off, and can delete their
rows from the **Your data** card.

## Who can do what

| Who | Can |
|---|---|
| The website (publishable key) | Add answer rows; delete rows for its own random ID; call `ping()` |
| Anyone with the key | The same, and nothing more. They cannot read anyone's data. |
| The maintainer, signed in to Supabase | Read everything, run `analysis.sql` |

The publishable key is designed to be public. The **secret** key must never go in this repo.

## Files

| File | What it is |
|---|---|
| `setup.sql` | Creates the table and the access rules. Run once in the SQL Editor. Safe to re-run. |
| `analysis.sql` | Per-question difficulty report (read-only). Run whenever you want numbers. |
| `../config.js` | Project URL and publishable key the app uses. Blank = logging off. |
| `../.github/workflows/keep-awake.yml` | Daily ping so the free project doesn't pause. |

## Reading the report

Only first attempts count. Wait for about 30 first attempts on a question before acting on its row.

- **p_correct**: share right on the first try. Under 0.30 is hard; over 0.85 is easy.
- **discrimination**: do strong players get it right more often than weak ones? 0.30+ good, under 0.10 weak.
  **Negative means strong players miss it more**: check the answer key and look for a second defensible answer first.
- **picks**: how often each option was chosen. A wrong option nobody picks isn't working.
  A wrong option picked more than the key needs a look.
- **sure_wrong**: of the "Sure" answers, the share that were wrong. High = a common misconception or a bad key.

## Partial credit (select-all questions)

Since app version `2026.12.2` the app gives select-all (SATA) questions NCLEX +/- partial credit (see `scoring.js`).
The log did not need a new column:

- `correct` still means **exactly right**, so rows from before and after partial credit mean the same thing
  and the difficulty report stays comparable.
- The partial score is a fixed calculation from `picked` and the answer key, so it can always be worked out
  later from data already stored. Storing it again would just be a second copy that could disagree.
- The weekly challenge will need the answer keys on the server anyway (so scores can't be faked); it will
  score with the same rule as `scoring.js` there.
