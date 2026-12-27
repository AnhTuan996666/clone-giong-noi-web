"use client";

import { type DragEvent, useState } from "react";

/** Kéo thả file vào một vùng. `blocked`: đang bận thì không nhận file. Gắn `dropProps` vào vùng thả. */
export function useFileDrop(onFile: (file: File) => void, blocked: boolean) {
  const [dragging, setDragging] = useState(false);

  const dropProps = {
    onDragOver: (event: DragEvent) => {
      event.preventDefault(); // cần có thì trình duyệt mới cho thả
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      setDragging(false);
      const file = event.dataTransfer.files?.[0];
      if (file && !blocked) onFile(file);
    },
  };

  return { dragging, dropProps };
}
