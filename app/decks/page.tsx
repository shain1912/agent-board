import type { Metadata } from "next";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { DeckBoard } from "@/components/deck-board";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "프레젠테이션" };

export default function Page() {
  return (
    <>
      <PageHeader
        title="프레젠테이션 덱"
        lead="에이전트가 올린 발표 자료를 고르고 슬라이드 뷰어에서 바로 검토하세요."
      />
      <Suspense fallback={<p className="text-ink-soft">불러오는 중…</p>}>
        <DeckBoard />
      </Suspense>
      <AutoRefresh />
    </>
  );
}
