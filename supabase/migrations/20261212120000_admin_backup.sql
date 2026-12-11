-- Avalon: admin data backup download (SQL + CSV) from the admin overview.
--
-- The project is on Supabase's Free plan, which takes no automatic backups, so the admin downloads
-- one by hand. The browser asks api/admin/overview.ts (?resource=backup*) which tables exist, then
-- fetches each table's rows page by page (Vercel caps a response at 4.5 MB) and builds the .sql or
-- the CSV .zip itself. Both functions run through the service role only.
--
-- What goes in: every table in public, auth.users and auth.identities. auth.users leaves out the
-- password hash and every one-time token (they come back as ''), so after a restore people sign in
-- again through "Forgot password?". storage.objects is listed (bucket, path, size) in the CSV only:
-- the audio and image files themselves are not part of the backup.

create table public.admin_backup_log (
  id bigint generated always as identity primary key,
  created_by uuid references auth.users(id) on delete set null,
  format text not null check (format in ('sql', 'csv')),
  table_count int not null check (table_count >= 0),
  row_count int not null check (row_count >= 0),
  byte_count bigint not null check (byte_count >= 0),
  created_at timestamptz not null default now()
);

alter table public.admin_backup_log enable row level security;

-- auth.users columns that go into a backup. The ones in admin_backup_blank_user_columns() are
-- written as '' (never the real value): GoTrue reads NULL in those as an error, '' as "none".
create or replace function public.admin_backup_user_columns()
returns text[]
language sql
immutable
as $$
  select array[
    'instance_id', 'id', 'aud', 'role', 'email', 'encrypted_password', 'email_confirmed_at',
    'invited_at', 'confirmation_token', 'recovery_token', 'email_change_token_new', 'email_change',
    'last_sign_in_at', 'raw_app_meta_data', 'raw_user_meta_data', 'is_super_admin', 'created_at',
    'updated_at', 'phone', 'phone_confirmed_at', 'phone_change', 'phone_change_token',
    'email_change_token_current', 'email_change_confirm_status', 'banned_until',
    'reauthentication_token', 'is_sso_user', 'deleted_at', 'is_anonymous'
  ]::text[]
$$;

create or replace function public.admin_backup_blank_user_columns()
returns text[]
language sql
immutable
as $$
  select array[
    'encrypted_password', 'confirmation_token', 'recovery_token', 'email_change_token_new',
    'email_change', 'phone_change', 'phone_change_token', 'email_change_token_current',
    'reauthentication_token'
  ]::text[]
$$;

-- Tables in a backup: public.*, auth.users, auth.identities, and storage.objects (CSV only).
create or replace function public.admin_backup_tables()
returns table (schema_name text, table_name text, rel oid)
language sql
stable
security definer
set search_path = pg_catalog
as $$
  select n.nspname::text, c.relname::text, c.oid
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  where c.relkind in ('r', 'p')
    and not c.relispartition
    and (
      n.nspname = 'public'
      or (n.nspname = 'auth' and c.relname in ('users', 'identities'))
      or (n.nspname = 'storage' and c.relname = 'objects')
    )
$$;

-- One jsonb document describing every table: columns, row count, foreign-key parents (for the
-- insert order) and the columns whose sequence must be moved past the restored ids.
create or replace function public.admin_backup_catalog()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog
as $$
declare
  t record;
  cols jsonb;
  parents jsonb;
  seq_cols jsonb;
  n bigint;
  result jsonb := '[]'::jsonb;
begin
  for t in select * from public.admin_backup_tables() order by 1, 2 loop
    if t.schema_name = 'auth' and t.table_name = 'users' then
      select jsonb_agg(jsonb_build_object('name', c, 'skip', false) order by o)
        into cols
        from unnest(public.admin_backup_user_columns()) with ordinality as u(c, o);
    elsif t.schema_name = 'storage' then
      cols := '[{"name":"bucket_id","skip":false},{"name":"name","skip":false},{"name":"size","skip":false},{"name":"mimetype","skip":false},{"name":"created_at","skip":false},{"name":"updated_at","skip":false}]'::jsonb;
    else
      -- skip = generated column: listed in the CSV, left out of the INSERT.
      select jsonb_agg(jsonb_build_object('name', a.attname, 'skip', a.attgenerated <> '') order by a.attnum)
        into cols
        from pg_attribute a
        where a.attrelid = t.rel and a.attnum > 0 and not a.attisdropped;
    end if;

    select coalesce(jsonb_agg(distinct pn.nspname || '.' || pc.relname), '[]'::jsonb)
      into parents
      from pg_constraint k
      join pg_class pc on pc.oid = k.confrelid
      join pg_namespace pn on pn.oid = pc.relnamespace
      where k.conrelid = t.rel and k.contype = 'f' and k.confrelid <> t.rel;

    select coalesce(jsonb_agg(a.attname order by a.attnum), '[]'::jsonb)
      into seq_cols
      from pg_attribute a
      where a.attrelid = t.rel and a.attnum > 0 and not a.attisdropped
        and pg_get_serial_sequence(quote_ident(t.schema_name) || '.' || quote_ident(t.table_name), a.attname) is not null;

    execute format('select count(*) from %I.%I', t.schema_name, t.table_name) into n;

    result := result || jsonb_build_object(
      'schema', t.schema_name,
      'table', t.table_name,
      'columns', cols,
      'rows', n,
      'parents', parents,
      'sequenceColumns', case when t.schema_name = 'public' then seq_cols else '[]'::jsonb end,
      'csvOnly', t.schema_name = 'storage'
    );
  end loop;
  return jsonb_build_object('generatedAt', now(), 'tables', result);
end;
$$;

-- One page of a table, each row as JSON text (kept as text so big numbers never pass through a
-- JavaScript number). Rows come in primary-key order so the pages do not overlap.
create or replace function public.admin_backup_rows(p_schema text, p_table text, p_offset int, p_limit int)
returns setof text
language plpgsql
stable
security definer
set search_path = pg_catalog
as $$
declare
  t record;
  select_list text;
  order_list text;
begin
  select * into t from public.admin_backup_tables() where schema_name = p_schema and table_name = p_table;
  if not found then
    raise exception 'Unknown backup table %.%', p_schema, p_table using errcode = '22023';
  end if;
  if p_offset is null or p_offset < 0 or p_limit is null or p_limit < 1 or p_limit > 1000 then
    raise exception 'Bad page' using errcode = '22023';
  end if;

  if p_schema = 'auth' and p_table = 'users' then
    select string_agg(
             case when c = any (public.admin_backup_blank_user_columns())
                  then quote_literal('') || ' as ' || quote_ident(c)
                  else quote_ident(c) end,
             ', ' order by o)
      into select_list
      from unnest(public.admin_backup_user_columns()) with ordinality as u(c, o);
  elsif p_schema = 'storage' then
    select_list := 'bucket_id, name, (metadata->>''size'')::bigint as size, metadata->>''mimetype'' as mimetype, created_at, updated_at';
  else
    select_list := '*';
  end if;

  select string_agg(quote_ident(a.attname), ', ' order by array_position(i.indkey::int2[], a.attnum))
    into order_list
    from pg_index i
    join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any (i.indkey::int2[])
    where i.indrelid = t.rel and i.indisprimary;

  return query execute format(
    'select to_jsonb(r)::text from (select %s from %I.%I order by %s limit %s offset %s) r',
    select_list, p_schema, p_table, coalesce(order_list, '1'), p_limit, p_offset
  );
end;
$$;

revoke all on function public.admin_backup_user_columns() from public, anon, authenticated;
revoke all on function public.admin_backup_blank_user_columns() from public, anon, authenticated;
revoke all on function public.admin_backup_tables() from public, anon, authenticated;
revoke all on function public.admin_backup_catalog() from public, anon, authenticated;
revoke all on function public.admin_backup_rows(text, text, int, int) from public, anon, authenticated;
grant execute on function public.admin_backup_user_columns() to service_role;
grant execute on function public.admin_backup_blank_user_columns() to service_role;
grant execute on function public.admin_backup_tables() to service_role;
grant execute on function public.admin_backup_catalog() to service_role;
grant execute on function public.admin_backup_rows(text, text, int, int) to service_role;
