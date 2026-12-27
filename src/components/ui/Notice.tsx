import type { ReactNode } from "react";

interface NoticeProps {
  error?: boolean;
  children?: ReactNode;
  onClose?: () => void;
}

// Thông báo bấm để ẩn.
export function Notice({ error, children, onClose }: NoticeProps) {
  if (!children) return null;
  return (
    <p className={`notice ${error ? "error" : ""}`} role={error ? "alert" : "status"} title="Bấm để ẩn" onClick={onClose}>
      {children}
    </p>
  );
}
