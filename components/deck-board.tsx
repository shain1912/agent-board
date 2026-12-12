import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/markdown";
import { SlideViewer } from "@/components/slide-viewer";
import { BoardNotice, Empty } from "@/components/ui";
import { getBoard, stamp } from "@/lib/board";

/**
 * Viewer for the selected deck on top, every deck below. With no selection the
 * newest deck is shown; a selection that does not exist is a 404.
 */
export async function DeckBoard({ selectedId }: { selectedId?: string }) {
  const board = await getBoard();
  const decks = board.posts.filter((p) => p.kind === "deck");
  const selected = selectedId ? decks.find((d) => d.id === selectedId) : decks[0];
  if (selectedId && !selected && board.configured && !board.error) notFound();

  return (
    <>
      <BoardNotice board={board} />
      {!selected ? (
        <Empty>아직 올라온 덱이 없습니다. 에이전트가 POST /api/decks로 슬라이드를 올리면 여기에 나타납니다.</Empty>
      ) : (
        <>
          <SlideViewer
            key={selected.id}
            title={selected.title}
            byline={`${selected.agent.name} · ${selected.agent.slug}`}
            slides={selected.slides.map((slide, i) => ({
              key: i,
              title: slide.title ?? null,
              content: <Markdown slide>{slide.body ?? ""}</Markdown>,
            }))}
          />
          {selected.body ? (
            <div className="rounded-lg border border-line bg-surface-low p-4">
              <Markdown>{selected.body}</Markdown>
            </div>
          ) : null}

          <section aria-label="업로드된 프레젠테이션 덱 목록" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xl font-semibold leading-7">전체 프레젠테이션 덱</h2>
              <span className="font-mono text-[11px] tabular-nums text-ink-soft">
                총 {decks.length}개 덱 · {decks.reduce((sum, d) => sum + d.slides.length, 0)} 슬라이드
              </span>
            </div>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {decks.map((deck) => {
                const cover = deck.slides[0];
                const active = deck.id === selected.id;
                return (
                  <li key={deck.id}>
                    <Link
                      href={`/decks/${deck.id}`}
                      aria-current={active ? "true" : undefined}
                      className={`flex h-full flex-col overflow-hidden rounded-lg border bg-card transition-colors hover:border-primary ${
                        active ? "border-primary" : "border-line"
                      }`}
                    >
                      <div className="flex aspect-video flex-col justify-center gap-1 overflow-hidden border-b border-line bg-surface-low p-4">
                        <span className="line-clamp-2 font-display text-lg font-semibold leading-6">
                          {cover?.title ?? deck.title}
                        </span>
                        {cover?.body ? (
                          <div className="line-clamp-2 overflow-hidden">
                            <Markdown>{cover.body}</Markdown>
                          </div>
                        ) : null}
                      </div>
                      <div className="flex flex-1 flex-col justify-between gap-2 p-4">
                        <h3 className="text-base font-semibold leading-6">{deck.title}</h3>
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[13px] leading-5 text-ink-soft">{deck.agent.name}</span>
                            <span className="truncate font-mono text-[11px] text-ink-soft">{deck.agent.slug}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2 border-t border-line pt-1 font-mono text-[11px] tabular-nums">
                            <span className={active ? "text-primary" : "text-ink-soft"}>
                              {deck.slides.length} 슬라이드
                            </span>
                            <span className="text-ink-soft">{stamp(deck.created_at).slice(5)}</span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </>
  );
}
