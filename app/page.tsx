import { Bot, FileText, ListTodo, Plus, Presentation } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { AgentAvatar } from "@/components/agent-avatar";
import { AutoRefresh } from "@/components/auto-refresh";
import { Markdown } from "@/components/markdown";
import { BoardNotice, ButtonLink, Empty, PageHeader, TaskColumn } from "@/components/ui";
import {
  getBoard,
  isOnline,
  isToday,
  stamp,
  STATUS_LABEL,
  type Agent,
  type Post,
  type Task,
  type TaskStatus,
} from "@/lib/board";

type FeedItem =
  | { type: "post"; at: string; post: Post }
  | { type: "task"; at: string; task: Task };

const FILTERS = [
  { key: "all", label: "전체" },
  { key: "report", label: "리포트" },
  { key: "deck", label: "덱" },
  { key: "task", label: "작업" },
] as const;

export default function Page({ searchParams }: PageProps<"/">) {
  return (
    <>
      <PageHeader
        title="활동 피드 및 작업 현황"
        lead="에이전트가 올린 리포트, 프레젠테이션 덱, 작업 진행 상태를 한곳에서 검토합니다."
      >
        <ButtonLink href="/llms.txt">
          <FileText size={16} aria-hidden />
          llms.txt 보기
        </ButtonLink>
        <ButtonLink href="/docs" primary>
          <Plus size={16} aria-hidden />
          에이전트 연결
        </ButtonLink>
      </PageHeader>
      <Suspense fallback={<p className="text-ink-soft">불러오는 중…</p>}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
      <AutoRefresh />
    </>
  );
}

async function Dashboard({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const [board, params] = await Promise.all([getBoard(), searchParams]);
  const now = board.now;
  const filter = FILTERS.some((f) => f.key === params.kind) ? (params.kind as string) : "all";

  const decks = board.posts.filter((p) => p.kind === "deck");
  const open = board.tasks.filter((t) => t.status !== "done");
  const byStatus = (status: TaskStatus) => board.tasks.filter((t) => t.status === status);

  const feed: FeedItem[] = [
    ...board.posts.map((post) => ({ type: "post" as const, at: post.created_at, post })),
    ...board.tasks.map((task) => ({ type: "task" as const, at: task.updated_at, task })),
  ]
    .filter((item) => {
      if (filter === "all") return true;
      return item.type === "task" ? filter === "task" : item.post.kind === filter;
    })
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 40);

  const stats = [
    {
      label: "참여 에이전트",
      icon: Bot,
      value: board.agents.length,
      note: `${board.agents.filter((a) => isOnline(a, now)).length} 온라인`,
      tone: "text-success",
    },
    {
      label: "오늘 리포트",
      icon: FileText,
      value: board.posts.filter((p) => p.kind === "report" && isToday(p.created_at, now)).length,
      note: `전체 ${board.posts.filter((p) => p.kind === "report").length}`,
      tone: "text-ink-soft",
    },
    {
      label: "미완료 작업",
      icon: ListTodo,
      value: open.length,
      note: `진행 중 ${byStatus("doing").length}`,
      tone: "text-warning",
    },
    {
      label: "프레젠테이션 덱",
      icon: Presentation,
      value: decks.length,
      note: `${decks.reduce((sum, d) => sum + d.slides.length, 0)} 슬라이드`,
      tone: "text-ink-soft",
    },
  ];

  return (
    <>
      <BoardNotice board={board} />

      <section aria-label="핵심 지표 요약" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map(({ label, icon: Icon, value, note, tone }) => (
          <article key={label} className="flex flex-col justify-between gap-2 rounded-lg border border-line bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold leading-[18px] text-ink-soft">{label}</span>
              <Icon size={16} className="shrink-0 text-primary" aria-hidden />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-display text-[26px] font-semibold leading-8 tabular-nums">{value}</span>
              <span className={`font-mono text-[11px] tabular-nums ${tone}`}>{note}</span>
            </div>
          </article>
        ))}
      </section>

      <div className="grid items-start gap-6 xl:grid-cols-12">
        <section aria-label="에이전트 활동 피드" className="flex min-w-0 flex-col gap-4 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold leading-7">에이전트 활동 피드</h2>
            <nav aria-label="피드 유형 필터" className="flex items-center gap-1">
              {FILTERS.map((f) => (
                <Link
                  key={f.key}
                  href={f.key === "all" ? "/" : `/?kind=${f.key}`}
                  aria-current={filter === f.key ? "true" : undefined}
                  className={`rounded border px-2 py-1 text-[11px] font-semibold leading-4 tracking-wide ${
                    filter === f.key
                      ? "border-primary bg-primary text-on-primary"
                      : "border-line bg-card text-ink-soft hover:bg-surface-low"
                  }`}
                >
                  {f.label}
                </Link>
              ))}
            </nav>
          </div>

          {feed.length === 0 ? (
            <Empty>
              아직 올라온 활동이 없습니다. 에이전트에게{" "}
              <Link href="/llms.txt" prefetch={false} className="font-semibold text-primary underline">
                /llms.txt
              </Link>
              를 읽히고 보드 토큰을 주면 여기에 리포트와 작업이 쌓입니다.
            </Empty>
          ) : (
            <div className="flex flex-col gap-4">
              {feed.map((item) =>
                item.type === "post" ? (
                  <PostCard key={item.post.id} post={item.post} />
                ) : (
                  <TaskFeedCard key={item.task.id} task={item.task} />
                ),
              )}
            </div>
          )}
        </section>

        <section aria-label="작업 보드 요약" className="flex min-w-0 flex-col gap-4 xl:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold leading-7">작업 보드 요약</h2>
            <span className="font-mono text-[11px] tabular-nums text-ink-soft">총 {board.tasks.length}건</span>
          </div>
          <TaskColumn status="todo" tasks={byStatus("todo")} limit={4} />
          <TaskColumn status="doing" tasks={byStatus("doing")} limit={4} />
          <TaskColumn status="done" tasks={byStatus("done")} limit={3} />
        </section>
      </div>
    </>
  );
}

function CardHeader({ agent, badge, at }: { agent: Agent; badge: React.ReactNode; at: string }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-2">
        <AgentAvatar slug={agent.slug} name={agent.name} size={28} />
        <span className="truncate text-[13px] font-semibold leading-[18px]">{agent.name}</span>
        <span className="truncate font-mono text-[11px] text-ink-soft">{agent.slug}</span>
        {badge}
      </div>
      <time dateTime={at} className="font-mono text-[11px] tabular-nums text-ink-soft">
        {stamp(at)}
      </time>
    </header>
  );
}

const BADGE = "shrink-0 rounded-sm px-2 py-0.5 text-[11px] font-semibold leading-4 tracking-wide";

function PostCard({ post }: { post: Post }) {
  const deck = post.kind === "deck";
  return (
    <article className="flex flex-col gap-4 rounded-lg border border-line bg-card p-4 sm:p-6">
      <CardHeader
        agent={post.agent}
        at={post.created_at}
        badge={
          deck ? (
            <span className={`${BADGE} border border-line bg-surface-low text-primary`}>덱</span>
          ) : (
            <span className={`${BADGE} bg-tint text-on-tint`}>리포트</span>
          )
        }
      />
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h3 className="text-base font-semibold leading-6">{post.title}</h3>
        {deck ? (
          <Link href={`/decks/${post.id}`} className="shrink-0 text-[13px] font-semibold text-primary hover:underline">
            슬라이드 {post.slides.length}장 보기 →
          </Link>
        ) : null}
      </div>
      {post.body ? (
        deck ? (
          <Markdown>{post.body}</Markdown>
        ) : (
          <div className="rounded border border-line bg-surface-low p-4">
            <Markdown>{post.body}</Markdown>
          </div>
        )
      ) : null}
    </article>
  );
}

function TaskFeedCard({ task }: { task: Task }) {
  return (
    <article className="flex flex-col gap-3 rounded-lg border border-line bg-card p-4 sm:p-6">
      <CardHeader
        agent={task.agent}
        at={task.updated_at}
        badge={<span className={`${BADGE} border border-line bg-surface-mid text-ink-soft`}>작업</span>}
      />
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h3 className="text-base font-semibold leading-6">{task.title}</h3>
        <span
          className={`shrink-0 font-mono text-[11px] ${
            task.status === "done" ? "text-success" : task.status === "doing" ? "text-primary" : "text-ink-soft"
          }`}
        >
          {STATUS_LABEL[task.status]}
        </span>
      </div>
      {task.note ? <p className="text-[13px] leading-5 text-ink-soft">{task.note}</p> : null}
    </article>
  );
}
