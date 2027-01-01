begin;

-- Only the creator may change teaching staff. Keep the initial owner insert
-- used by create_tracer_class and the student join flow intact.
create policy teacher_insert_guard on public.class_memberships as restrictive
for insert to authenticated with check (
  role <> 'teacher' or (user_id = auth.uid() and exists (
    select from public.classes c where c.id = class_id and c.created_by = auth.uid()
  ))
);
create policy teacher_update_guard on public.class_memberships as restrictive
for update to authenticated using (role <> 'teacher') with check (role <> 'teacher');
create policy teacher_delete_guard on public.class_memberships as restrictive
for delete to authenticated using (role <> 'teacher' or (
  user_id <> auth.uid() and exists (
    select from public.classes c where c.id = class_id and c.created_by = auth.uid()
  )
));

-- Look up a verified teacher without exposing the auth directory.
create function private.add_class_teacher(target_class uuid, teacher_email text)
returns void language plpgsql security definer set search_path = '' as $$
declare target_user uuid;
begin
  if auth.uid() is null or not private.is_class_teacher(target_class)
    or not exists (select from public.classes where id = target_class
      and created_by = auth.uid() and archived_at is null) then
    raise insufficient_privilege;
  end if;
  select u.id into target_user from auth.users u
    join public.user_roles r on r.user_id = u.id
    where lower(u.email) = lower(trim(teacher_email)) and u.email_confirmed_at is not null
      and u.deleted_at is null and r.role in ('teacher','super');
  if target_user is null then
    raise exception 'Teacher account required' using errcode = '22023';
  end if;
  insert into public.class_memberships(class_id,user_id,role,status,joined_at)
    values(target_class,target_user,'teacher','active',now());
end;
$$;
create function public.add_class_teacher(target_class uuid, teacher_email text)
returns void language sql security invoker set search_path = '' as $$
  select private.add_class_teacher(target_class, teacher_email);
$$;
revoke all on function private.add_class_teacher(uuid,text), public.add_class_teacher(uuid,text) from public, anon;
grant execute on function private.add_class_teacher(uuid,text), public.add_class_teacher(uuid,text) to authenticated;

-- A former teacher must not retain access to attempts on their own assignments.
create or replace function private.can_manage_assignment(target_assignment_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select from public.assignments a
    where a.id = target_assignment_id and private.is_class_teacher(a.class_id));
$$;
create or replace function private.can_grade_attempt(target_attempt_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select from public.attempts t
    where t.id = target_attempt_id and private.can_manage_assignment(t.assignment_id));
$$;

-- Enforce availability on the assignment and immutable snapshot (including
-- asset reads). Another open assignment may independently share that version.
create or replace function private.can_read_assignment(target_assignment_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select private.can_manage_assignment(target_assignment_id)
    or exists (select from public.assignments a
      join public.assignment_recipients r on r.assignment_id = a.id
      where a.id = target_assignment_id and a.status = 'published'
        and r.student_id = auth.uid() and r.status = 'assigned'
        and private.is_class_member(a.class_id)
        and (a.available_at is null or a.available_at <= now())
        and (a.closes_at is null or now() < a.closes_at));
$$;
create or replace function private.can_read_set_version(target_version_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and (
    exists (select from public.set_versions v join public.sets s on s.id = v.set_id
      where v.id = target_version_id and (s.owner_id = auth.uid() or s.visibility = 'public'))
    or exists (select from public.assignments a where a.set_version_id = target_version_id
      and private.can_read_assignment(a.id))
  );
$$;
commit;
