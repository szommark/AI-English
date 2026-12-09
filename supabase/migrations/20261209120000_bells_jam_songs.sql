-- Songs for the secret jam (/bells): YouTube recordings the room can play instead of the built-in
-- Carol of the Bells. The video is the main part; the tap-in instruments follow the song's beat
-- (meter, bpm, first_beat = seconds into the video where bar 1 begins) and its chord chart.
-- Admins manage the list on the admin overview (service role); browsers read it through
-- list_jam_songs(), and only with a working jam code, so the list stays secret too.

create table public.jam_songs (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  artist text not null default '' check (char_length(artist) <= 80),
  youtube_id text not null check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  -- 6/8 and 12/8 count dotted quarters, so bpm is the felt beat.
  meter text not null default '4/4' check (meter in ('2/4', '3/4', '4/4', '6/8', '12/8')),
  bpm numeric(5,1) not null check (bpm between 30 and 240),
  first_beat numeric(6,2) not null default 0 check (first_beat between 0 and 600),
  key_name text not null default '' check (char_length(key_name) <= 12),
  -- One chord per bar, e.g. "Gm F Eb D"; [ ... ]x4 repeats, "%" repeats the bar before,
  -- "-" is a bar without chord, "C,G" splits a bar. The chart loops when it runs out.
  chords text not null default '' check (char_length(chords) <= 4000),
  active boolean not null default true,
  sort_order int not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- No policies: only the service role (admin API) reads or writes the table directly.
alter table public.jam_songs enable row level security;

create or replace function public.list_jam_songs(p_code text)
returns table (
  id uuid,
  title text,
  artist text,
  youtube_id text,
  meter text,
  bpm numeric,
  first_beat numeric,
  key_name text,
  chords text
)
language sql
security definer
stable
set search_path = public
as $$
  select s.id, s.title, s.artist, s.youtube_id, s.meter, s.bpm, s.first_beat, s.key_name, s.chords
  from public.jam_songs s
  where s.active
    and public.check_jam_code(p_code) is not null
  order by s.sort_order, s.created_at
$$;

revoke all on function public.list_jam_songs(text) from public;
grant execute on function public.list_jam_songs(text) to anon, authenticated, service_role;

-- The two songs the menu starts with. Tempo, key and chords are first estimates from published
-- sheet music and chord charts; fix them on the admin overview after listening.
insert into public.jam_songs (title, artist, youtube_id, meter, bpm, first_beat, key_name, chords, sort_order) values
  ('Carol of the Bells', 'John Williams', 'RGqVS6ONO4Y', '3/4', 151, 0, 'G#m', 'G#m F# E D#5', 1),
  ('Snowman', 'Sia (a cappella)', 'oolYy2v5rQY', '6/8', 69, 0, 'Db', '[Ebm Ab Db Db]x2 [F Bbm Gb Db]x2', 2);
