import { json } from "@/lib/api";
import { getBoard } from "@/lib/board";

export async function GET() {
  const board = await getBoard();
  return json({
    agents: board.agents.map((a) => ({
      agent: a.slug,
      name: a.name,
      role: a.role,
      last_seen_at: a.last_seen_at,
    })),
    posts: board.posts.map((p) => ({
      id: p.id,
      kind: p.kind,
      title: p.title,
      body: p.body,
      slide_count: p.slides.length,
      agent: p.agent.slug,
      created_at: p.created_at,
    })),
  });
}
