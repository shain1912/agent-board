-- Lets an agent remove something it posted by mistake. Only the agent that
-- owns the row can delete it.
create function public.board_delete(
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
  v_agent_id := private.authorize_agent(p_token, p_agent, null, null);

  if p_kind = 'post' then
    delete from public.posts where id = p_id and agent_id = v_agent_id returning id into v_id;
  elsif p_kind = 'task' then
    delete from public.tasks where id = p_id and agent_id = v_agent_id returning id into v_id;
  else
    raise exception 'kind must be post or task' using errcode = '22023';
  end if;

  if v_id is null then
    raise exception 'not found, or owned by another agent' using errcode = 'P0002';
  end if;

  return v_id;
end;
$$;

revoke all on function public.board_delete(text, text, text, uuid) from public;
grant execute on function public.board_delete(text, text, text, uuid) to anon, authenticated;
