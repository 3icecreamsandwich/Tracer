begin;
-- Signup roles are self-selected. A shared student code can request, but
-- cannot confer, access to student records.
create table private.teacher_requests (
  class_id uuid references public.classes(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  email text not null,
  requested_at timestamptz not null default now(),
  primary key (class_id, user_id)
);
create index teacher_requests_user_idx on private.teacher_requests(user_id);
alter table private.teacher_requests enable row level security;
revoke all on private.teacher_requests from public, anon, authenticated;

create function private.request_teacher_access(requested_code text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  address text;
  target uuid;
begin
  select u.email into address from auth.users u join public.user_roles r on r.user_id=u.id
    where u.id=actor and u.email_confirmed_at is not null and u.deleted_at is null
      and r.role in ('teacher','super');
  if address is null then raise insufficient_privilege; end if;
  select id into target from public.classes
    where join_code = upper(regexp_replace(requested_code,'[^A-Za-z0-9]','','g'))
      and archived_at is null;
  if target is null then raise no_data_found; end if;
  if private.is_class_teacher(target) then return 'member'; end if;
  if exists (select from public.class_memberships where class_id=target and user_id=actor)
    then raise exception 'Already enrolled' using errcode = '23505'; end if;
  insert into private.teacher_requests(class_id,user_id,email) values(target,actor,address)
    on conflict (class_id,user_id) do update set email=excluded.email, requested_at=now();
  return 'pending';
end;
$$;

create function private.review_teacher_requests(target_class uuid, applicant uuid, approve boolean)
returns table(user_id uuid,email text) language plpgsql security definer set search_path = '' as $$
declare address text;
begin
  if auth.uid() is null or not private.is_class_teacher(target_class)
    or not exists (select from public.classes where id=target_class
      and created_by=auth.uid() and archived_at is null) then
    raise insufficient_privilege;
  end if;
  if applicant is not null then
    if approve is null then raise invalid_parameter_value; end if;
    delete from private.teacher_requests q where q.class_id=target_class and q.user_id=applicant
      returning q.email into strict address;
    if approve then
      insert into public.class_memberships(class_id,user_id,role,status,joined_at)
        select target_class,u.id,'teacher','active',now()
        from auth.users u join public.user_roles r on r.user_id=u.id
        where u.id=applicant and u.email=address and u.email_confirmed_at is not null
          and u.deleted_at is null and r.role in ('teacher','super');
      if not found then raise insufficient_privilege; end if;
    end if;
  end if;
  return query select q.user_id,q.email from private.teacher_requests q
    where q.class_id=target_class order by q.requested_at;
end;
$$;

-- Direct email additions also resolve outstanding requests.
create function private.clear_teacher_request() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from private.teacher_requests where user_id=new.user_id and class_id=new.class_id;
  return new;
end;
$$;
revoke all on function private.clear_teacher_request() from public,anon,authenticated;
create trigger clear_teacher_request after insert on public.class_memberships
  for each row execute function private.clear_teacher_request();

create function public.request_teacher_access(requested_code text)
returns text language sql security invoker set search_path = '' as $$
  select private.request_teacher_access(requested_code);
$$;
create function public.review_teacher_requests(target_class uuid, applicant uuid, approve boolean)
returns table(user_id uuid,email text) language sql security invoker set search_path = '' as $$
  select * from private.review_teacher_requests(target_class,applicant,approve);
$$;
revoke all on function public.request_teacher_access, private.request_teacher_access,
  public.review_teacher_requests, private.review_teacher_requests from public,anon;
grant execute on function public.request_teacher_access, private.request_teacher_access,
  public.review_teacher_requests, private.review_teacher_requests to authenticated;
commit;
