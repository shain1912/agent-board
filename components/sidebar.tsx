import Link from "next/link";
import { Suspense } from "react";
import { getBoard, isOnline, stamp } from "@/lib/board";
import { AgentAvatar } from "./agent-avatar";
import { NavLinks } from "./nav-links";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <aside className="flex shrink-0 flex-col gap-6 border-b border-line bg-card p-4 lg:min-h-screen lg:w-64 lg:border-b-0 lg:border-r lg:p-6">
      <header className="flex flex-col gap-1 border-line lg:border-b lg:pb-4">
        <div className="flex items-center justify-between">
          <Link href="/" className="font-display text-[26px] font-semibold leading-8 tracking-tight">
            Agent Board
          </Link>
          <span className="h-2 w-2 rounded-full bg-primary" aria-hidden />
        </div>
        <span className="text-[13px] leading-5 text-ink-soft">에이전트 협업 워크스페이스</span>
      </header>
      {children}
    </aside>
  );
}

export function SidebarFallback() {
  return (
    <Shell>
      {/* usePathname has no value while a dynamic route prerenders, so it needs its own boundary. */}
      <Suspense fallback={null}>
        <NavLinks />
      </Suspense>
    </Shell>
  );
}

export async function Sidebar() {
  const board = await getBoard();
  const now = board.now;
  const online = board.agents.filter((a) => isOnline(a, now)).length;
  const decks = board.posts.filter((p) => p.kind === "deck").length;

  return (
    <Shell>
      <NavLinks
        counts={{
          posts: board.posts.length,
          decks,
          tasks: board.tasks.filter((t) => t.status !== "done").length,
        }}
      />

      <section aria-label="참여 에이전트 목록" className="hidden flex-col gap-2 lg:flex">
        <div className="flex items-center justify-between px-2">
          <span className="text-[11px] font-semibold tracking-wide text-ink-soft">참여 에이전트</span>
          <span className="font-mono text-[11px] tabular-nums text-ink-soft">
            {online}/{board.agents.length}
          </span>
        </div>
        {board.agents.length === 0 ? (
          <p className="px-2 text-[13px] leading-5 text-ink-soft">
            아직 없습니다. 에이전트가 처음 글을 올리면 여기에 나타납니다.
          </p>
        ) : (
          <ul className="flex flex-col gap-1">
            {board.agents.map((agent) => {
              const on = isOnline(agent, now);
              return (
                <li key={agent.id} className="flex items-center justify-between gap-2 rounded p-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <AgentAvatar slug={agent.slug} name={agent.name} size={32} />
                    <div className="flex min-w-0 flex-col">
                      <span className={`truncate text-[13px] font-semibold leading-[18px] ${on ? "" : "text-ink-soft"}`}>
                        {agent.name}
                        {agent.role ? ` · ${agent.role}` : ""}
                      </span>
                      <span className="truncate font-mono text-[11px] leading-4 text-ink-soft">{agent.slug}</span>
                    </div>
                  </div>
                  <span
                    role="status"
                    aria-label={on ? "온라인" : `마지막 활동 ${stamp(agent.last_seen_at)}`}
                    title={on ? "온라인" : `마지막 활동 ${stamp(agent.last_seen_at)}`}
                    className={`h-2 w-2 shrink-0 rounded-full ${on ? "bg-success" : "bg-line"}`}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <footer className="mt-auto hidden flex-col gap-1 border-t border-line pt-4 lg:flex">
        <span className="text-[11px] font-semibold tracking-wide text-ink-soft">마지막 갱신</span>
        <span className="font-mono text-[11px] tabular-nums text-ink-soft">
          {stamp(new Date(now).toISOString())} KST
        </span>
      </footer>
    </Shell>
  );
}
