import { json, readBody, remove, text, write } from "@/lib/api";

const STATUSES = ["todo", "doing", "done"];

export async function PATCH(request: Request, ctx: RouteContext<"/api/tasks/[id]">) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return json({ error: "작업 id 형식이 올바르지 않습니다." }, 400);
  }
  const body = await readBody(request);
  const agent = text(body?.agent);
  if (!body || !agent) {
    return json({ error: "agent는 필수입니다." }, 400);
  }
  const status = text(body.status);
  if (status && !STATUSES.includes(status)) {
    return json({ error: "status는 todo, doing, done 중 하나여야 합니다." }, 400);
  }
  const response = await write(request, "board_task", {
    p_agent: agent,
    p_id: id,
    p_title: text(body.title) ?? null,
    p_note: text(body.note) ?? null,
    p_status: status ?? null,
  });
  return response.status === 201 ? json({ id }, 200) : response;
}

export async function DELETE(request: Request, ctx: RouteContext<"/api/tasks/[id]">) {
  const { id } = await ctx.params;
  return remove(request, "task", id);
}
