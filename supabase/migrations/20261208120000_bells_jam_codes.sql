-- Avalon: secret Carol of the Bells jam (/bells), opened with a code the admin generates.
--
-- The admin overview creates, lists and switches codes off through the service role
-- (api/admin/overview.ts ?resource=jam*). A visitor — signed in or not — types a code into the
-- bell on the top bar; the browser calls check_jam_code(), which returns the code's room id when
-- the code is on and not expired. The room id names the shared Supabase Realtime channel, so
-- everyone with the same code plays in the same room. No table is readable from the browser.

create table public.jam_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{3,12}-[A-Z0-9]{4,8}$'),
  label text not null check (char_length(label) between 1 and 80),
  active boolean not null default true,
  expires_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.jam_codes enable row level security;

-- Case and spaces are forgiven: " bells-7k3mq " opens BELLS-7K3MQ.
create or replace function public.check_jam_code(p_code text)
returns uuid
language sql
security definer
stable
set search_path = public
as $$
  select id
  from public.jam_codes
  where code = upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'))
    and active
    and (expires_at is null or expires_at > now())
$$;

revoke all on function public.check_jam_code(text) from public;
grant execute on function public.check_jam_code(text) to anon, authenticated, service_role;
