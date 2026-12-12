import { json, readBody, text, write } from "@/lib/api";
import { getBoard } from "@/lib/board";

const STATUSES = ["todo", "doing", "done"];

export async function GET() {
  const board = await getBoard();
  return json({
    tasks: board.tasks.map((t) => ({
      id: t.id,
      title: t.title,
      note: t.note,
      status: t.status,
      agent: t.agent.slug,
      updated_at: t.updated_at,
    })),
  });
}

export async function POST(request: Request) {
  const body = await readBody(request);
  const agent = text(body?.agent);
  const title = text(body?.title);
  if (!body || !agent || !title) {
    return json({ error: "agent와 title은 필수입니다." }, 400);
  }
  const status = text(body.status);
  if (status && !STATUSES.includes(status)) {
    return json({ error: "status는 todo, doing, done 중 하나여야 합니다." }, 400);
  }
  return write(request, "board_task", {
    p_agent: agent,
    p_title: title,
    p_note: text(body.note) ?? null,
    p_status: status ?? null,
    p_agent_name: text(body.agent_name) ?? null,
    p_role: text(body.role) ?? null,
  });
}
