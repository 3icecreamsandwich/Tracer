-- Publish and apply the window in a single transaction so future materials
-- are never briefly visible to students. Use the existing teacher RLS.
create function public.assign_scheduled_class_item(
  requested_class_id uuid, requested_local_set_id uuid, requested_client_request_id uuid,
  requested_kind text, requested_set_title text, requested_assignment_title text,
  requested_description text, requested_content jsonb, requested_assets jsonb,
  requested_available_at timestamptz, requested_closes_at timestamptz
)
returns table (assignment_id uuid, set_id uuid, set_version_id uuid, assigned_at timestamptz)
language plpgsql security invoker set search_path = '' as $$
declare result record;
begin
  if requested_available_at >= requested_closes_at then
    raise exception 'Invalid availability window' using errcode = '22023';
  end if;
  select * into strict result from public.assign_tracer_class_item(
    requested_class_id, requested_local_set_id, requested_client_request_id,
    requested_kind, requested_set_title, requested_assignment_title,
    requested_description, requested_content, requested_assets
  );
  update public.assignments a
    set available_at = requested_available_at, closes_at = requested_closes_at
    where a.id = result.assignment_id and a.class_id = requested_class_id
      and a.created_by = auth.uid() and a.client_request_id = requested_client_request_id;
  if not found then raise insufficient_privilege; end if;
  return query select result.assignment_id, result.set_id, result.set_version_id, result.assigned_at;
end;
$$;
revoke all on function public.assign_scheduled_class_item from public, anon;
grant execute on function public.assign_scheduled_class_item to authenticated;
