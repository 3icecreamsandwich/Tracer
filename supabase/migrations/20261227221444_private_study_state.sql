create table public.private_study_state (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('flashcard_progress','practice_progress','chats')),
  id text not null,
  set_id text not null,
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  modified_at timestamptz not null,
  last_opened_at timestamptz,
  deleted boolean not null default false,
  primary key (owner_id, kind, id),
  check (kind = 'chats' or id = set_id)
);
create index private_study_by_set on public.private_study_state(owner_id, set_id, kind);
alter table public.private_study_state enable row level security;
revoke all on public.private_study_state from public, anon, authenticated;
grant select, insert, update on public.private_study_state to authenticated;
create policy own_study_state on public.private_study_state for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create function public.save_private_study_state(account uuid, items jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  entry jsonb;
  record_data jsonb;
begin
  if account is distinct from auth.uid() or account is null then
    raise exception 'Account changed';
  end if;
  for entry in select jsonb_array_elements(items) loop
    record_data := entry->'payload';
    insert into public.private_study_state as existing(owner_id,kind,id,set_id,payload,modified_at,last_opened_at)
      values (account,entry->>'kind',coalesce(record_data->>'id',record_data->>'set_id'),
        record_data->>'set_id',record_data,(record_data->>'updated_at')::timestamptz,
        (record_data->>'last_opened_at')::timestamptz)
    on conflict (owner_id,kind,id) do update
      set payload = excluded.payload, modified_at = excluded.modified_at
        , last_opened_at = greatest(existing.last_opened_at, excluded.last_opened_at)
      where not existing.deleted and existing.modified_at < excluded.modified_at;
  end loop;
end $$;
revoke execute on function public.save_private_study_state(uuid,jsonb) from public, anon;
grant execute on function public.save_private_study_state(uuid,jsonb) to authenticated;
