"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { APP_NAME, ROUTES } from "@/lib/constants";
import { Icon } from "../ui";

type NavItem = { group: string } | { href: string; label: string; icon: ReactNode };

const NAV: NavItem[] = [
  { group: "Tạo giọng nói" },
  { href: ROUTES.SPEAK, label: "Đọc văn bản", icon: Icon.navSpeak },
  { href: ROUTES.LIBRARY, label: "Thư viện giọng", icon: Icon.navLibrary },
  { group: "Công cụ" },
  { href: ROUTES.CLONE, label: "Clone giọng", icon: Icon.mic },
  { href: ROUTES.SETTINGS, label: "Cài đặt", icon: Icon.gear },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="sidebar">
      <div className="brand"><span className="logo" aria-hidden="true">{Icon.logo}</span>{APP_NAME}</div>
      <nav className="nav" aria-label="Chức năng">
        {NAV.map((n) => ("group" in n ? <p key={n.group} className="nav-label">{n.group}</p> : (
          <Link key={n.href} href={n.href} className="button" aria-current={pathname === n.href ? "page" : undefined}>
            {n.icon}{n.label}
          </Link>
        )))}
      </nav>
      <div className="side-foot">
        <Link href={ROUTES.CLONE} className="button outline-accent wide">+ Clone giọng mới</Link>
        <p>Chạy hoàn toàn trên máy này. Giọng và file âm thanh không gửi đi đâu.</p>
      </div>
    </aside>
  );
}
