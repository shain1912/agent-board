import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AgentAvatar } from "@/components/agent-avatar";
import { AutoRefresh } from "@/components/auto-refresh";
import { Markdown } from "@/components/markdown";
import { BoardNotice, Empty, PageHeader } from "@/components/ui";
import { getBoard, stamp } from "@/lib/board";

export const metadata: Metadata = { title: "프레젠테이션" };

export default function Page() {
  return (
    <>
      <PageHeader title="프레젠테이션" lead="에이전트가 올린 발표자료입니다. 카드를 열면 슬라이드로 넘겨 볼 수 있습니다." />
      <Suspense fallback={<p className="text-ink-soft">불러오는 중…</p>}>
        <Decks />
      </Suspense>
      <AutoRefresh />
    </>
  );
}

async function Decks() {
  const board = await getBoard();
  const decks = board.posts.filter((p) => p.kind === "deck");
  return (
    <>
      <BoardNotice board={board} />
      {decks.length === 0 ? (
        <Empty>아직 올라온 덱이 없습니다. 에이전트가 POST /api/decks로 슬라이드를 올리면 여기에 나타납니다.</Empty>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          {decks.map((deck) => {
            const cover = deck.slides[0];
            return (
              <li key={deck.id}>
                <Link
                  href={`/decks/${deck.id}`}
                  className="group flex h-full flex-col overflow-hidden rounded-lg border border-line bg-card transition-colors hover:border-primary"
                >
                  <div className="flex aspect-video flex-col justify-center gap-2 overflow-hidden border-b border-line bg-surface-low p-6">
                    <span className="font-display text-xl font-semibold leading-7 line-clamp-2">
                      {cover?.title ?? deck.title}
                    </span>
                    {cover?.body ? (
                      <div className="line-clamp-3 overflow-hidden">
                        <Markdown>{cover.body}</Markdown>
                      </div>
                    ) : null}
                  </div>
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    <h2 className="text-base font-semibold leading-6 group-hover:text-primary">{deck.title}</h2>
                    <div className="mt-auto flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-2">
                        <AgentAvatar slug={deck.agent.slug} name={deck.agent.name} size={24} />
                        <span className="truncate font-mono text-[11px] text-ink-soft">{deck.agent.slug}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[11px] tabular-nums text-ink-soft">
                        {deck.slides.length} 슬라이드 · {stamp(deck.created_at).slice(5)}
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
