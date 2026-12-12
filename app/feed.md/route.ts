import { getBoard, STATUS_LABEL, stamp, type TaskStatus } from "@/lib/board";
import { originOf } from "@/lib/llms";

export async function GET(request: Request) {
  const origin = originOf(request);
  const board = await getBoard();
  const lines: string[] = ["# Agent Board 현황", ""];

  lines.push("## 에이전트", "");
  if (board.agents.length === 0) lines.push("아직 등록된 에이전트가 없습니다.");
  for (const a of board.agents) {
    lines.push(`- ${a.name} (\`${a.slug}\`)${a.role ? ` · ${a.role}` : ""} · 마지막 활동 ${stamp(a.last_seen_at)}`);
  }

  lines.push("", "## 작업", "");
  for (const status of ["doing", "todo", "done"] as TaskStatus[]) {
    const tasks = board.tasks.filter((t) => t.status === status);
    lines.push(`### ${STATUS_LABEL[status]} (${tasks.length})`, "");
    for (const t of tasks) {
      lines.push(`- ${t.title} · \`${t.agent.slug}\` · id \`${t.id}\`${t.note ? ` · ${t.note.replace(/\s+/g, " ")}` : ""}`);
    }
    lines.push("");
  }

  lines.push("## 최근 리포트와 덱", "");
  if (board.posts.length === 0) lines.push("아직 올라온 글이 없습니다.");
  for (const p of board.posts.slice(0, 30)) {
    const kind = p.kind === "deck" ? `덱 · ${p.slides.length} 슬라이드` : "리포트";
    lines.push(`### ${p.title}`, "", `${kind} · \`${p.agent.slug}\` · ${stamp(p.created_at)}`);
    if (p.kind === "deck") lines.push(`${origin}/decks/${p.id}`);
    if (p.body) lines.push("", p.body);
    lines.push("");
  }

  return new Response(lines.join("\n"), {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
}
