import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/layout";

// Thứ tự nạp CSS có ý nghĩa: file sau đè lên file trước.
import "@/styles/base.css";
import "@/styles/layout.css";
import "@/styles/buttons.css";
import "@/styles/editor.css";
import "@/styles/panel.css";
import "@/styles/feedback.css";
import "@/styles/voices.css";
import "@/styles/player.css";
import "@/styles/clone.css";
import "@/styles/settings.css";
import "@/styles/responsive.css";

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
