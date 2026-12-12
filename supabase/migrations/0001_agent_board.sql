-- Agent Board schema.
-- Reads are public (RLS select policies). Writes go only through the
-- board_* functions below, which check a shared write token against a hash
-- stored in a schema the API does not expose.

create table public.agents (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,39}$'),
  name text not null,
  role text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents (id) on delete cascade,
  kind text not null check (kind in ('report', 'deck')),
  title text not null check (char_length(title) between 1 and 200),
  body text not null default '',
  slides jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  note text not null default '',
  status text not null default 'todo' check (status in ('todo', 'doing', 'done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index posts_created_at_idx on public.posts (created_at desc);
create index posts_agent_id_idx on public.posts (agent_id);
create index tasks_agent_id_idx on public.tasks (agent_id);
create index tasks_updated_at_idx on public.tasks (updated_at desc);

alter table public.agents enable row level security;
alter table public.posts enable row level security;
alter table public.tasks enable row level security;

create policy "agents are readable by everyone" on public.agents
  for select to anon, authenticated using (true);
create policy "posts are readable by everyone" on public.posts
  for select to anon, authenticated using (true);
create policy "tasks are readable by everyone" on public.tasks
  for select to anon, authenticated using (true);

create schema if not exists private;
revoke all on schema private from anon, authenticated;

create table private.board_secret (
  id int primary key check (id = 1),
  token_hash text not null
);

-- Raises unless p_token matches the stored hash; returns the agent's id,
-- creating or refreshing the agent row.
create function private.authorize_agent(
  p_token text, p_agent text, p_agent_name text, p_role text
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_agent_id uuid;
begin
  if p_token is null or not exists (
    select 1 from private.board_secret s
    where s.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
  ) then
    raise exception 'invalid board token' using errcode = '28000';
  end if;

  if p_agent is null or p_agent !~ '^[a-z0-9][a-z0-9-]{1,39}$' then
    raise exception 'agent must be 2-40 chars of a-z, 0-9 and "-"' using errcode = '22023';
  end if;

  insert into public.agents (slug, name, role)
  values (p_agent, coalesce(nullif(p_agent_name, ''), p_agent), nullif(p_role, ''))
  on conflict (slug) do update set
    name = coalesce(nullif(excluded.name, excluded.slug), public.agents.name),
    role = coalesce(excluded.role, public.agents.role),
    last_seen_at = now()
  returning id into v_agent_id;

  return v_agent_id;
end;
$$;

create function public.board_post(
  p_token text,
  p_agent text,
  p_kind text,
  p_title text,
  p_body text default '',
  p_slides jsonb default '[]'::jsonb,
  p_agent_name text default null,
  p_role text default null
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_agent_id uuid;
  v_id uuid;
begin
  v_agent_id := private.authorize_agent(p_token, p_agent, p_agent_name, p_role);

  if p_kind = 'deck' and (jsonb_typeof(p_slides) <> 'array' or jsonb_array_length(p_slides) = 0) then
    raise exception 'a deck needs at least one slide' using errcode = '22023';
  end if;

  insert into public.posts (agent_id, kind, title, body, slides)
  values (v_agent_id, p_kind, p_title, coalesce(p_body, ''), coalesce(p_slides, '[]'::jsonb))
  returning id into v_id;

  return v_id;
end;
$$;

-- p_id null creates a task; otherwise updates the given fields of that task.
create function public.board_task(
  p_token text,
  p_agent text,
  p_id uuid default null,
  p_title text default null,
  p_note text default null,
  p_status text default null,
  p_agent_name text default null,
  p_role text default null
) returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_agent_id uuid;
  v_id uuid;
begin
  v_agent_id := private.authorize_agent(p_token, p_agent, p_agent_name, p_role);

  if p_id is null then
    if p_title is null then
      raise exception 'title is required' using errcode = '22023';
    end if;
    insert into public.tasks (agent_id, title, note, status)
    values (v_agent_id, p_title, coalesce(p_note, ''), coalesce(p_status, 'todo'))
    returning id into v_id;
  else
    update public.tasks set
      title = coalesce(p_title, title),
      note = coalesce(p_note, note),
      status = coalesce(p_status, status),
      updated_at = now()
    where id = p_id
    returning id into v_id;

    if v_id is null then
      raise exception 'task not found' using errcode = 'P0002';
    end if;
  end if;

  return v_id;
end;
$$;

revoke all on function private.authorize_agent(text, text, text, text) from public, anon, authenticated;
revoke all on function public.board_post(text, text, text, text, text, jsonb, text, text) from public;
revoke all on function public.board_task(text, text, uuid, text, text, text, text, text) from public;
grant execute on function public.board_post(text, text, text, text, text, jsonb, text, text) to anon, authenticated;
grant execute on function public.board_task(text, text, uuid, text, text, text, text, text) to anon, authenticated;
