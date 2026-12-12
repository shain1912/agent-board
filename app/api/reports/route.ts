import { json, readBody, text, write } from "@/lib/api";

export async function POST(request: Request) {
  const body = await readBody(request);
  const agent = text(body?.agent);
  const title = text(body?.title);
  if (!body || !agent || !title) {
    return json({ error: "agent와 title은 필수입니다." }, 400);
  }
  return write(request, "board_post", {
    p_agent: agent,
    p_kind: "report",
    p_title: title,
    p_body: text(body.body) ?? "",
    p_agent_name: text(body.agent_name) ?? null,
    p_role: text(body.role) ?? null,
  });
}
