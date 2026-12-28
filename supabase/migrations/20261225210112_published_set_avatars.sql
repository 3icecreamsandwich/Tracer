-- Return only validated DiceBear choices for public sets. Never expose profile URLs.
create function public.published_set_avatars(set_ids uuid[])
returns table(id uuid, avatar_path text)
language sql stable security definer set search_path = ''
as $$
  select s.id, p.avatar_path
  from public.published_sets s
  join public.profiles p on p.id = s.publisher_id
  where s.id = any(set_ids[1:100])
    and p.avatar_path ~ '^dicebear:([0-9]|1[0-2]):[0-5]$';
$$;
revoke all on function public.published_set_avatars(uuid[]) from public;
grant execute on function public.published_set_avatars(uuid[]) to anon, authenticated;
