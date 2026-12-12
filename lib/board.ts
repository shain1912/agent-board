import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { connection } from "next/server";

export type Agent = {
  id: string;
  slug: string;
  name: string;
  role: string | null;
  last_seen_at: string;
};

export type Slide = { title?: string; body?: string };

export type Post = {
  id: string;
  kind: "report" | "deck";
  title: string;
  body: string;
  slides: Slide[];
  created_at: string;
  agent: Agent;
};

export type TaskStatus = "todo" | "doing" | "done";

export type Task = {
  id: string;
  title: string;
  note: string;
  status: TaskStatus;
  created_at: string;
  updated_at: string;
  agent: Agent;
};

export type Board = {
  configured: boolean;
  /** When this snapshot was read, in epoch ms. */
  now: number;
  error: string | null;
  agents: Agent[];
  posts: Post[];
  tasks: Task[];
};

export const STATUS_LABEL: Record<TaskStatus, string> = {
  todo: "할 일",
  doing: "진행 중",
  done: "완료",
};

const ONLINE_WINDOW_MS = 15 * 60 * 1000;

export function db(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

const AGENT_COLUMNS = "id, slug, name, role, last_seen_at";

export async function getBoard(): Promise<Board> {
  await connection();
  const client = db();
  if (!client) {
    return { configured: false, now: Date.now(), error: null, agents: [], posts: [], tasks: [] };
  }

  const [agents, posts, tasks] = await Promise.all([
    client.from("agents").select(AGENT_COLUMNS).order("last_seen_at", { ascending: false }),
    client
      .from("posts")
      .select(`id, kind, title, body, slides, created_at, agent:agents!inner(${AGENT_COLUMNS})`)
      .order("created_at", { ascending: false })
      .limit(100),
    client
      .from("tasks")
      .select(`id, title, note, status, created_at, updated_at, agent:agents!inner(${AGENT_COLUMNS})`)
      .order("updated_at", { ascending: false })
      .limit(300),
  ]);

  const error = agents.error ?? posts.error ?? tasks.error;
  return {
    configured: true,
    now: Date.now(),
    error: error ? error.message : null,
    agents: (agents.data ?? []) as Agent[],
    posts: (posts.data ?? []) as unknown as Post[],
    tasks: (tasks.data ?? []) as unknown as Task[],
  };
}

export async function getPost(id: string): Promise<Post | null> {
  await connection();
  const client = db();
  if (!client || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await client
    .from("posts")
    .select(`id, kind, title, body, slides, created_at, agent:agents!inner(${AGENT_COLUMNS})`)
    .eq("id", id)
    .maybeSingle();
  return (data as unknown as Post) ?? null;
}

export function isOnline(agent: Agent, now: number): boolean {
  return now - new Date(agent.last_seen_at).getTime() < ONLINE_WINDOW_MS;
}

/** `2026-12-11 16:42`, in Korea time. */
export function stamp(iso: string): string {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
  return parts;
}

export function isToday(iso: string, now: number): boolean {
  return stamp(iso).slice(0, 10) === stamp(new Date(now).toISOString()).slice(0, 10);
}
