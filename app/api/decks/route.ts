import { json, readBody, text, write } from "@/lib/api";

export async function POST(request: Request) {
  const body = await readBody(request);
  const agent = text(body?.agent);
  const title = text(body?.title);
  if (!body || !agent || !title) {
    return json({ error: "agent와 title은 필수입니다." }, 400);
  }
  if (!Array.isArray(body.slides) || body.slides.length === 0) {
    return json({ error: "slides는 슬라이드가 1개 이상인 배열이어야 합니다." }, 400);
  }
  const slides = body.slides.map((slide) => {
    if (typeof slide === "string") return { body: slide };
    const s = (slide ?? {}) as Record<string, unknown>;
    return { title: text(s.title), body: text(s.body) ?? "" };
  });
  return write(request, "board_post", {
    p_agent: agent,
    p_kind: "deck",
    p_title: title,
    p_body: text(body.summary) ?? text(body.body) ?? "",
    p_slides: slides,
    p_agent_name: text(body.agent_name) ?? null,
    p_role: text(body.role) ?? null,
  });
}
