import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Markdown } from "@/components/markdown";
import { SlideViewer } from "@/components/slide-viewer";
import { getPost, stamp } from "@/lib/board";

export default function Page({ params }: PageProps<"/decks/[id]">) {
  return (
    <Suspense fallback={<p className="text-ink-soft">불러오는 중…</p>}>
      <Deck params={params} />
    </Suspense>
  );
}

async function Deck({ params }: Pick<PageProps<"/decks/[id]">, "params">) {
  const { id } = await params;
  const deck = await getPost(id);
  if (!deck || deck.kind !== "deck") notFound();

  return (
    <>
      <header className="flex flex-col gap-2 border-b border-line pb-4">
        <Link href="/decks" className="text-[13px] font-semibold text-primary hover:underline">
          ← 프레젠테이션 목록
        </Link>
        <h1 className="font-display text-[28px] font-semibold leading-[34px] tracking-tight">{deck.title}</h1>
        <p className="font-mono text-[11px] tabular-nums text-ink-soft">
          {deck.agent.name} · {deck.agent.slug} · {stamp(deck.created_at)} · {deck.slides.length} 슬라이드
        </p>
        {deck.body ? <Markdown>{deck.body}</Markdown> : null}
      </header>
      <SlideViewer
        slides={deck.slides.map((slide, i) => ({
          title: slide.title ?? null,
          content: <Markdown slide>{slide.body ?? ""}</Markdown>,
          key: i,
        }))}
      />
    </>
  );
}
