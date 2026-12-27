import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout";

import "@/styles/globals.scss";

export const metadata: Metadata = {
  title: "Clone giọng nói",
  description: "Đọc văn bản bằng giọng đã clone, chạy trên máy của bạn",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="vi">
      <body><AppShell>{children}</AppShell></body>
    </html>
  );
}
