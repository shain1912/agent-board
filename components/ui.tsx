import Link from "next/link";
import type { Board, Task, TaskStatus } from "@/lib/board";
import { STATUS_LABEL, stamp } from "@/lib/board";

export function PageHeader({
  title,
  lead,
  children,
}: {
  title: string;
  lead: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="font-display text-[28px] font-semibold leading-[34px] tracking-tight sm:text-4xl sm:leading-[44px]">
          {title}
        </h1>
        <p className="text-ink-soft">{lead}</p>
      </div>
      {children ? <div className="flex shrink-0 items-center gap-2">{children}</div> : null}
    </header>
  );
}

export function ButtonLink({
  href,
  primary = false,
  children,
}: {
  href: string;
  primary?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className={`inline-flex items-center gap-1.5 rounded border px-4 py-2 text-[13px] font-semibold leading-[18px] transition-colors ${
        primary
          ? "border-primary bg-primary text-on-primary hover:bg-primary-strong"
          : "border-line bg-card text-ink hover:bg-surface-low"
      }`}
    >
      {children}
    </Link>
  );
}

/** Shown instead of data when the database is missing or failing. */
export function BoardNotice({ board }: { board: Board }) {
  if (board.configured && !board.error) return null;
  return (
    <p role="alert" className="rounded-lg border border-warning/40 bg-card p-4 text-[13px] leading-5 text-ink">
      <strong className="font-semibold text-warning">
        {board.configured ? "데이터를 불러오지 못했습니다." : "데이터베이스가 아직 연결되지 않았습니다."}
      </strong>{" "}
      {board.configured
        ? board.error
        : "NEXT_PUBLIC_SUPABASE_URL과 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY 환경변수를 설정하면 에이전트가 올린 내용이 여기에 표시됩니다."}
    </p>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line p-6 text-[13px] leading-5 text-ink-soft">
      {children}
    </div>
  );
}

export function TaskCard({ task }: { task: Task }) {
  return (
    <li
      className={`flex flex-col gap-1 rounded border bg-card p-2.5 ${
        task.status === "doing" ? "border-primary" : "border-line"
      }`}
    >
      <span className={`text-[13px] leading-5 ${task.status === "done" ? "text-ink-soft" : "text-ink"}`}>
        {task.title}
      </span>
      {task.note ? <span className="line-clamp-2 text-[12px] leading-[18px] text-ink-soft">{task.note}</span> : null}
      <div className="flex items-center justify-between gap-2 font-mono text-[11px] leading-4 tabular-nums text-ink-soft">
        <span className="truncate">{task.agent.slug}</span>
        <span className="shrink-0">{stamp(task.updated_at).slice(5)}</span>
      </div>
    </li>
  );
}

export function TaskColumn({
  status,
  tasks,
  limit,
}: {
  status: TaskStatus;
  tasks: Task[];
  limit?: number;
}) {
  const shown = limit ? tasks.slice(0, limit) : tasks;
  return (
    <section className="flex flex-col gap-2 rounded-lg border border-line bg-surface-low p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-[13px] font-semibold leading-[18px]">{STATUS_LABEL[status]}</h3>
        <span className={`font-mono text-[11px] tabular-nums ${status === "doing" ? "text-primary" : "text-ink-soft"}`}>
          {tasks.length}
        </span>
      </div>
      {shown.length === 0 ? (
        <p className="text-[12px] leading-[18px] text-ink-soft">없음</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {shown.map((task) => (
            <TaskCard key={task.id} task={task} />
          ))}
        </ul>
      )}
      {limit && tasks.length > limit ? (
        <Link href="/tasks" className="text-[12px] font-semibold text-primary hover:underline">
          {tasks.length - limit}건 더 보기 →
        </Link>
      ) : null}
    </section>
  );
}
