-- Only the organiser (owner) of a vacation may invite new people.
create or replace function public.create_invite(p_vacation uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_code text;
  v_expires timestamptz;
begin
  if auth.uid() is null or not public.is_member(p_vacation) then
    raise exception 'not_a_member' using errcode = '42501';
  end if;
  if not public.is_owner(p_vacation) then
    raise exception 'not_owner' using errcode = '42501';
  end if;
  perform public.require_terms();
  loop
    v_code := public.random_invite_code();
    begin
      insert into public.vacation_invites (vacation_id, code, created_by)
      values (p_vacation, v_code, auth.uid())
      returning expires_at into v_expires;
      exit;
    exception when unique_violation then
      -- try another code
    end;
  end loop;
  return jsonb_build_object('code', v_code, 'expires_at', v_expires);
end $$;
