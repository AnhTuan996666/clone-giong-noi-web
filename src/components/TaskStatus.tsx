"use client";

import { type Task, useAppStore } from "@/stores/app-store";
import { usePick } from "@/hooks/use-pick";
import { Notice } from "./ui";

// Tiến độ việc nền và thông báo chung của trang đang mở.
export function TaskStatus() {
  const { task, notice, clearNotice } = usePick(useAppStore, "task", "notice", "clearNotice");
  if (!task && !notice) return null;
  return (
    <div className="status" role="status">
      {task && <Progress task={task} />}
      <Notice error={notice?.error} onClose={clearNotice}>{notice?.text}</Notice>
    </div>
  );
}

function Progress({ task }: { task: Task }) {
  let text = task.label;
  if (task.step) text = `${task.label} ${task.step}/${task.total}`;
  else if (task.mb != null) text += ` Lần đầu cần tải model, đã tải ${task.mb} MB.`;
  return (
    <div className="card">
      <div className="row"><p>{text}</p></div>
      <progress aria-label="Tiến độ" max={task.total ?? 1} value={task.step} />
    </div>
  );
}
