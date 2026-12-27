"use client";

import { useShallow } from "zustand/react/shallow";
import { type Task, useAppStore } from "@/stores/app-store";
import { Notice } from "./ui";

// Tiến độ việc nền và thông báo chung của trang đang mở.
export function TaskStatus() {
  const { task, notice, dismiss } = useAppStore(useShallow((s) => ({ task: s.task, notice: s.notice, dismiss: s.dismiss })));
  if (!task && !notice) return null;
  return (
    <div className="status" role="status">
      {task && <Progress task={task} />}
      <Notice error={notice?.error} onClose={dismiss}>{notice?.text}</Notice>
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
