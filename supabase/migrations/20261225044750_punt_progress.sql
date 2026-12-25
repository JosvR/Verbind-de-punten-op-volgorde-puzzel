create table public.punt_progress (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  mode smallint not null check (mode between 0 and 2),
  level smallint not null check (level between 0 and 4),
  num integer not null check (num > 0),
  completed integer not null check (completed between num - 1 and num),
  path jsonb check (jsonb_typeof(path) = 'array' and pg_column_size(path) < 8192),
  updated bigint not null check (updated >= 0),
  primary key (user_id, mode, level)
);

alter table public.punt_progress enable row level security;
revoke all on public.punt_progress from public, anon, authenticated;
grant select, insert, update on public.punt_progress to authenticated;

create policy punt_read_own on public.punt_progress for select to authenticated
  using ((select auth.uid()) = user_id);
create policy punt_insert_own on public.punt_progress for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy punt_update_own on public.punt_progress for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create function public.punt_sync_progress(incoming jsonb)
returns table (mode smallint, level smallint, num integer, completed integer, path jsonb, updated bigint)
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if auth.uid() is null or jsonb_typeof(incoming) is distinct from 'array' or jsonb_array_length(incoming) > 15 then
    raise exception 'Invalid progress sync request';
  end if;

  insert into public.punt_progress as stored (mode, level, num, completed, path, updated)
    select r.mode, r.level, r.num, r.completed, r.path, r.updated
    from jsonb_to_recordset(incoming) as r(mode smallint, level smallint, num integer, completed integer, path jsonb, updated bigint)
    order by r.mode, r.level
  on conflict on constraint punt_progress_pkey do update set
    completed = greatest(stored.completed, excluded.completed),
    num = excluded.num,
    path = case when (excluded.num, excluded.updated) > (stored.num, stored.updated) then excluded.path else stored.path end,
    updated = case when (excluded.num, excluded.updated) > (stored.num, stored.updated) then excluded.updated else stored.updated end
  where (excluded.num, excluded.updated) > (stored.num, stored.updated)
     or (excluded.num = stored.num and excluded.completed > stored.completed);

  return query
    select p.mode, p.level, p.num, p.completed, p.path, p.updated
    from public.punt_progress p where p.user_id = auth.uid();
end;
$$;

revoke all on function public.punt_sync_progress(jsonb) from public, anon, authenticated;
grant execute on function public.punt_sync_progress(jsonb) to authenticated;
