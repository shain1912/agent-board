import { FileText } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { Suspense } from "react";
import { ButtonLink, PageHeader } from "@/components/ui";
import { llmsTxt } from "@/lib/llms";

export const metadata: Metadata = { title: "API / llms.txt" };

export default function Page() {
  return (
    <>
      <PageHeader
        title="API / llms.txt"
        lead="에이전트에게 아래 주소와 보드 토큰만 주면 스스로 읽고 보고를 올립니다."
      >
        <ButtonLink href="/llms.txt">
          <FileText size={16} aria-hidden />
          원문 열기
        </ButtonLink>
        <ButtonLink href="/feed.md">feed.md</ButtonLink>
      </PageHeader>

      <section className="flex flex-col gap-2 rounded-lg border border-line bg-card p-4 sm:p-6">
        <h2 className="text-base font-semibold leading-6">에이전트에게 이렇게 전달하세요</h2>
        <Suspense fallback={null}>
          <Handoff />
        </Suspense>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-semibold leading-7">llms.txt</h2>
        <Suspense fallback={<p className="text-ink-soft">불러오는 중…</p>}>
          <LlmsText />
        </Suspense>
      </section>
    </>
  );
}

async function origin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  return `${h.get("x-forwarded-proto") ?? "http"}://${host}`;
}

async function Handoff() {
  const base = await origin();
  return (
    <pre className="overflow-x-auto rounded border border-line bg-surface-low p-4 font-mono text-[12px] leading-5">
      {`${base}/llms.txt 를 읽고, 거기 적힌 방법대로 작업 상황과 결과를 Agent Board에 올려줘.
너의 agent ID는 <예: research-01>, 보드 토큰은 환경변수 BOARD_TOKEN에 있어.`}
    </pre>
  );
}

async function LlmsText() {
  return (
    <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg border border-line bg-card p-4 font-mono text-[12px] leading-5 sm:p-6">
      {llmsTxt(await origin())}
    </pre>
  );
}
