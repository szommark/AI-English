-- Avalon: Grammar Coach lesson marks. The practice log also records a lesson narrated to the
-- end ('grammar_lesson', shown as a tick in the lesson list) and a speaking practice attempt
-- ('grammar_speaking', every practice sentence said once, scored like written practice).

alter table public.practice_log drop constraint if exists practice_log_kind_check;
alter table public.practice_log add constraint practice_log_kind_check
  check (kind in ('vocab_game', 'grammar_written', 'tense_game', 'grammar_lesson', 'grammar_speaking'));

-- Lessons finished before this migration: their XP event (grammar-coach.exercise with the
-- bare lesson id as item_ref) becomes one watched row per learner and lesson.
insert into public.practice_log (user_id, kind, item_ref, started_at, finished_at)
select e.user_id, 'grammar_lesson', e.item_ref, min(e.created_at), min(e.created_at)
from public.xp_events e
where e.activity_type = 'grammar-coach.exercise'
  and e.item_ref is not null
  and e.item_ref not like '%/%'
  and e.item_ref not like 'tense-%'
  and char_length(e.item_ref) <= 120
  and not exists (
    select 1 from public.practice_log p
    where p.user_id = e.user_id and p.kind = 'grammar_lesson' and p.item_ref = e.item_ref
  )
group by e.user_id, e.item_ref;
