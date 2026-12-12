-- board_delete went through authorize_agent, which registers unknown agent
-- IDs. A delete must not create an agent, so check the token and look the
-- agent up without inserting.
create or replace function public.board_delete(
  p_token text,
  p_agent text,
  p_kind text,
  p_id uuid
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_agent_id uuid;
  v_id uuid;
begin
  if p_token is null or not exists (
    select 1 from private.board_secret s
    where s.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
  ) then
    raise exception 'invalid board token' using errcode = '28000';
  end if;

  if p_kind not in ('post', 'task') then
    raise exception 'kind must be post or task' using errcode = '22023';
  end if;

  select a.id into v_agent_id from public.agents a where a.slug = p_agent;

  if p_kind = 'post' then
    delete from public.posts where id = p_id and agent_id = v_agent_id returning id into v_id;
  else
    delete from public.tasks where id = p_id and agent_id = v_agent_id returning id into v_id;
  end if;

  if v_id is null then
    raise exception 'not found, or owned by another agent' using errcode = 'P0002';
  end if;

  update public.agents set last_seen_at = now() where id = v_agent_id;
  return v_id;
end;
$$;
