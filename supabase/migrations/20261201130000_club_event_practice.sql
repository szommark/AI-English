-- Club events, part 2: pictures for the new conversations and the participants' shadowing
-- practice page (/club/events/:eventId/practice). Runs after 20261201120000_club_events.sql.
--
-- photo_path: the conversation's picture in the public course-images bucket (the mini course
-- image creator), "<conversation id>/<12 hex>.jpg|png|webp", or null. It is not part of the
-- lock on published conversations: the printed cards don't show it.
alter table public.club_conversations
  add column if not exists photo_path text check (photo_path is null or photo_path ~ '^club-[a-z0-9]{10}/[0-9a-f]{12}\.(jpg|png|webp)$'),
  add column if not exists photo_prompt text check (photo_prompt is null or char_length(photo_prompt) <= 400);

-- The shadowing part of an event for its practice page: signed-in users only, and only for an
-- event that has ever been published (printed QR codes keep working after an unpublish or an
-- archive). Returns no row otherwise; never the rest of the plan.
create or replace function public.club_event_practice(p_event_id uuid)
returns table (event_date date, theme text, shadowing jsonb)
language sql
security definer
stable
set search_path = public
as $$
  select e.event_date, e.theme, coalesce(e.content -> 'shadowing', '{}'::jsonb)
  from public.club_events e
  where e.id = p_event_id
    and e.first_published_at is not null
    and auth.uid() is not null;
$$;

revoke all on function public.club_event_practice(uuid) from public;
revoke all on function public.club_event_practice(uuid) from anon;
grant execute on function public.club_event_practice(uuid) to authenticated;
