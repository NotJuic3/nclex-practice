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
| `../.github/workflows/keep-awake.yml` | Pings the database every 4 hours so the free project doesn't pause. |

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

# Weekly class challenge

Everyone in a class gets the same 20 questions each week (Monday 12:00 AM to Sunday 11:59 PM, Eastern).
Points: easy 1, medium 2, hard 3, times the share earned (select-all partial credit, same rule as `scoring.js`).
Only the first answer to each question counts. Finishing a mock (either length) adds 5 points, once a week.
The board shows every player in the class, for this week and for the season.

## How it is protected

| Who | Can |
|---|---|
| The website (publishable key) | Join a class with a code, then, with its recovery code: read this week's question IDs and its own answers, answer each question once, claim the weekly mock bonus, read its class board, delete itself. Nothing else; no table is readable directly. |
| The "Sync challenge" Action (secret key, stored as a GitHub secret) | Replace the answer key and the weekly lists |
| The maintainer, signed in to Supabase | Everything (add classes, remove a player, read the data) |

- Answers are graded **in the database**, against the key copied from `questions.json`, so a score can't be faked from the browser.
  Someone can still look answers up in this public repo; the app says the challenge is for fun and not graded.
- No accounts. A player is a nickname plus a recovery code like `maple-tiger-4821`. The database stores only a hash of the code.
  Clearing the browser without the code makes a new player, so retakes are visible on the board (a new nickname), not blocked.
- Class codes are never in this repo. Only people you give a code to can join.

## One-time setup (about 10 minutes)

1. **Create the tables.** Supabase dashboard > SQL Editor > New query > paste all of `challenge.sql` > Run.
2. **Add your class.** In a new query (change the code and name; don't save this anywhere public):
   ```sql
   insert into public.ch_classes (code, name) values ('YOUR-CODE', 'Class of 2027');
   ```
   Codes are 4 to 20 letters, numbers or dashes, and are not case-sensitive. For a private test class, run it again with another code.
3. **Let GitHub sync the answer key.** Supabase > Project Settings > API Keys > Secret keys: create or copy a secret key.
   Then GitHub repo > Settings > Secrets and variables > Actions > New repository secret:
   name `SUPABASE_SECRET_KEY`, value = that key. (Secrets are hidden from everyone, including in logs.)
4. **Run the sync.** GitHub > Actions > Sync challenge > Run workflow. The log should end with something like
   `Supabase answered 200 {"key": 184, "weeks": 16}`. After that it runs by itself whenever `questions.json` or `weeks.json` changes on main.

## Weeks

`weeks.json` lists the 20 question IDs for each week, by season. Make or extend it with:

```
node tools/weeks.mjs --season spring-2027 --from 2027-01-11 --weeks 16
```

Weeks already in the file are kept. Add `--repick-future` to re-pick weeks that haven't started (for example after
new questions go live, so later weeks use them). The season board adds up only weeks of the current week's season.
For practice weeks before a season (a "preseason"), add weeks with another `--season` name; they never count toward the real season.

## Common jobs (SQL Editor)

```sql
-- Who is playing
select c.name, p.nickname, p.created_at, p.last_seen from ch_players p join ch_classes c on c.id = p.class_id order by p.created_at;
-- Remove a player and their scores (for example an inappropriate nickname)
delete from ch_players where nickname = 'Nickname here';
-- Change a class code (players stay in the class)
update ch_classes set code = 'NEW-CODE' where code = 'OLD-CODE';
-- Remove a test class and everyone in it
delete from ch_classes where code = 'TEST-CODE';
```

Challenge answers also go to the anonymous answer log (mode `challenge`) when the player has sharing on,
so the weekly 20 build up first-attempt data on the same questions quickly.
