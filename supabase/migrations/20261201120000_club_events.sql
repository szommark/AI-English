-- Club event editor (admin only, /admin/club-events): one plan per on-site club session, plus
-- the new conversations ("situations") written for it, which are playable on the platform
-- because the printed role cards link to them by QR code.
--
-- club_events: every section of the plan lives in `content` (jsonb, shape in
-- src/lib/clubEvents.ts). Admin reads and writes go through api/teacher-tools.ts with the
-- service role (admin role checked there), so the table has RLS on and no client policies.
-- `first_published_at` is set on the first publish and never cleared: things that were
-- printed (the practice QR) keep working after an unpublish. An event that has ever been
-- published is archived (archived_at) instead of deleted.
--
-- club_conversations: a new situation's playable conversation, id `club-` + 10 characters so
-- it can never clash with a static scenario id. Signed-in users can read published ones.
-- Once published, the conversation's content is locked (printed cards must match the app);
-- the editor makes a copy with a new id instead. Deleting an event never deletes a published
-- conversation (event_id is set to null).

create table if not exists public.club_events (
  id uuid primary key default gen_random_uuid(),
  event_date date not null,
  theme text not null default '' check (char_length(theme) <= 120),
  level text not null default 'B1' check (level in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  expected_participants integer not null default 12 check (expected_participants between 1 and 16),
  status text not null default 'draft' check (status in ('draft', 'published')),
  content jsonb not null default '{}'::jsonb,
  first_published_at timestamptz,
  archived_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint club_events_published_once check (status = 'draft' or first_published_at is not null)
);

create index if not exists club_events_date_idx on public.club_events (event_date desc);

alter table public.club_events enable row level security;

create table if not exists public.club_conversations (
  id text primary key check (id ~ '^club-[a-z0-9]{10}$'),
  event_id uuid references public.club_events (id) on delete set null,
  title text not null check (char_length(title) between 1 and 80),
  level text not null check (level in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  voice_gender text not null check (voice_gender in ('female', 'male')),
  role_a jsonb not null,
  role_b jsonb not null,
  lines jsonb not null check (jsonb_typeof(lines) = 'array'),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists club_conversations_event_idx on public.club_conversations (event_id);

alter table public.club_conversations enable row level security;

drop policy if exists "Signed-in users read published club conversations" on public.club_conversations;
create policy "Signed-in users read published club conversations"
  on public.club_conversations for select
  to authenticated
  using (published_at is not null);

-- Published conversations are locked: printed cards show their dialogue.
create or replace function public.club_conversations_lock()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.published_at is not null and (
    new.title is distinct from old.title
    or new.level is distinct from old.level
    or new.voice_gender is distinct from old.voice_gender
    or new.role_a is distinct from old.role_a
    or new.role_b is distinct from old.role_b
    or new.lines is distinct from old.lines
    or new.published_at is null
  ) then
    raise exception 'club conversation % is published and locked', old.id;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists club_conversations_lock on public.club_conversations;
create trigger club_conversations_lock
  before update on public.club_conversations
  for each row execute function public.club_conversations_lock();

-- Admin-selectable model for the event editor's "Draft with AI".
-- Previous definition: 20261109120000_model_settings_generators.sql.
alter table public.model_settings drop constraint if exists model_settings_feature_check;
alter table public.model_settings add constraint model_settings_feature_check
  check (feature in ('rehearsal', 'grammarCoach', 'tutorBot', 'vocabulary', 'courses', 'examTasks', 'compTests', 'clubEvents'));

-- Usage log for the drafts (also the daily draft count).
-- Previous definition: 20261103120000_course_revamp.sql.
alter table public.groq_usage_log drop constraint if exists groq_usage_log_call_type_check;
alter table public.groq_usage_log add constraint groq_usage_log_call_type_check
  check (call_type in ('chat', 'feedback', 'tutor_chat', 'grammar_lesson', 'grammar_exercises', 'vocab_enrich', 'vocab_generate', 'lyrics_gaps', 'tense_game', 'exam_task_gen', 'comp_test_gen', 'course_gen', 'course_feedback', 'course_fix', 'course_roleplay', 'course_check', 'club_event_draft'));
