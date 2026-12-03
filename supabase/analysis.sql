-- NCLEX Practice: question difficulty report.
-- Run in the Supabase dashboard: SQL Editor > New query > paste > Run. Read-only; changes nothing.
--
-- Only FIRST attempts count (a repeat is partly memory). Only devices with 10+ first attempts
-- count toward discrimination, so one-question visitors don't skew it.
-- Don't trust a row until n_first is about 30 or more.
--
-- Columns:
--   p_correct      share of first attempts that were right. Below 0.30 = hard, above 0.85 = easy.
--   discrimination does getting this right go with doing well overall? (point-biserial, -1 to 1)
--                  0.30+ good; 0.10-0.30 fair; below 0.10 weak; NEGATIVE = strong students miss it
--                  more than weak ones: check the key or a second defensible answer first.
--   upper_lower    right-rate of the top 27% of devices minus the bottom 27%. Same idea, easier to read.
--   median_sec     median seconds to answer.
--   sure_wrong     of the "sure" answers, the share that were wrong: a misconception or a bad key.
--   guess_right    of the "guess" answers, the share that were right: the answer may be easy to guess.
--   picks          how often each option was chosen (first attempts). A wrong option nobody
--                  picks is not doing its job; a wrong option picked more than the key needs a look.
with first as (
  select * from public.answers where first_attempt
),
dev as (
  select device_id, count(*) n, sum(correct::int) r
  from first group by device_id having count(*) >= 10
),
scored as (
  select f.*, (d.r - f.correct::int)::float / (d.n - 1) as rest_score,
         ntile(100) over (order by d.r::float / d.n) as pctile
  from first f join dev d using (device_id)
),
disc as (
  select question_id,
         round(corr(correct::int::float, rest_score)::numeric, 2) as discrimination,
         round((avg(correct::int) filter (where pctile > 73)
              - avg(correct::int) filter (where pctile <= 27))::numeric, 2) as upper_lower
  from scored group by question_id
),
opt as (
  select question_id, string_agg(k || ':' || c, ' ' order by k) as picks
  from (select question_id, unnest(picked) k, count(*) c from first group by 1, 2) x
  group by question_id
),
base as (
  select question_id,
         count(*) as n_first,
         round(avg(correct::int)::numeric, 2) as p_correct,
         round((percentile_cont(0.5) within group (order by time_ms) / 1000)::numeric, 1) as median_sec,
         round(avg(case when confidence = 'sure' then (not correct)::int end)::numeric, 2) as sure_wrong,
         round(avg(case when confidence = 'guess' then correct::int end)::numeric, 2) as guess_right,
         count(distinct q_rev) as versions
  from first group by question_id
)
select b.*, d.discrimination, d.upper_lower, o.picks
from base b left join disc d using (question_id) left join opt o using (question_id)
order by d.discrimination nulls last, b.p_correct;

-- Overall: how many devices and answers so far.
-- select count(distinct device_id) devices, count(*) answers, count(*) filter (where first_attempt) first_attempts from public.answers;
