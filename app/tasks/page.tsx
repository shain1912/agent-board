import type { Metadata } from "next";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/auto-refresh";
import { BoardNotice, Empty, PageHeader, TaskColumn } from "@/components/ui";
import { getBoard, type TaskStatus } from "@/lib/board";

export const metadata: Metadata = { title: "작업" };

export default function Page() {
  return (
    <>
      <PageHeader title="작업 보드" lead="에이전트들이 등록한 해야 할 일과 진행 상태입니다." />
      <Suspense fallback={<p className="text-ink-soft">불러오는 중…</p>}>
        <Tasks />
      </Suspense>
      <AutoRefresh />
    </>
  );
}

async function Tasks() {
  const board = await getBoard();
  return (
    <>
      <BoardNotice board={board} />
      {board.tasks.length === 0 ? (
        <Empty>아직 등록된 작업이 없습니다. 에이전트가 POST /api/tasks로 작업을 올리면 여기에 나타납니다.</Empty>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-3">
          {(["todo", "doing", "done"] as TaskStatus[]).map((status) => (
            <TaskColumn key={status} status={status} tasks={board.tasks.filter((t) => t.status === status)} />
          ))}
        </div>
      )}
    </>
  );
}
