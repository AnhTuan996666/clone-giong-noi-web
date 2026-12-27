import type { ReactNode } from "react";

// Mọi biểu tượng SVG của giao diện, nét 24×24.
/** Biểu tượng vẽ bằng nét. sharp: góc nhọn thay vì góc bo tròn. */
const line = (d: ReactNode, width = 2, sharp = false) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round"
    strokeLinejoin={sharp ? undefined : "round"} aria-hidden="true">{d}</svg>
);
const thin = (d: ReactNode, width = 2) => line(d, width, true); // nét góc nhọn
const solid = (d: ReactNode) => <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{d}</svg>;
const skip = (forward: boolean) => line(
  <>
    <path d={forward ? "M20 12a8 8 0 1 1-2.4-5.7L20 8.5" : "M4 12a8 8 0 1 0 2.4-5.7L4 8.5"} />
    <path d={forward ? "M20 4v4.5h-4.5" : "M4 4v4.5h4.5"} />
    <text x="12" y="15.5" textAnchor="middle" fontSize="7" fill="currentColor" stroke="none" fontWeight="700">10</text>
  </>, 1.8);

export const Icon = {
  play: solid(<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />),
  pause: solid(<><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></>),
  sparkle: solid(<path d="M12 2l1.8 5.6L19.5 9.5l-5.7 1.9L12 17l-1.8-5.6L4.5 9.5l5.7-1.9zM19 15l.9 2.6 2.6.9-2.6.9L19 22l-.9-2.6-2.6-.9 2.6-.9z" />),
  back: skip(false),
  forward: skip(true),
  download: line(<path d="M12 4v11M7 10l5 5 5-5M5 20h14" />),
  trash: line(<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />),
  restore: thin(<path d="M4 6h12M4 11h12M4 16h7M17 14v6M14 17h6" />),
  eraser: line(<path d="M20 20H9L4 15l10-10 7 7-6 6M7 12l6 6" />),
  close: thin(<path d="M6 6l12 12M18 6 6 18" />),
  search: thin(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>),
  swap: thin(<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />),
  globe: thin(<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" /></>),
  info: line(<><circle cx="12" cy="12" r="9" /><path d="M12 8h.01M11 12h1v4h1" /></>),
  inbox: line(<><path d="M4 13l2.5-7h11L20 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" /><path d="M4 13h4.5l1 2h5l1-2H20" /><path d="M12 4v6M9.5 7.5 12 10l2.5-2.5" /></>),
  mic: line(<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>),
  page: thin(<><rect x="5" y="3" width="14" height="18" rx="3" /><path d="M9 9h6M9 13h4" /></>, 1.5),
  logo: line(<path d="M4 10v4M8 7v10M12 4v16M16 7v10M20 10v4" />),
  navSpeak: line(<><path d="M4 6h16M4 12h10M4 18h7" /><path d="M18 13v6M15.5 15.5v1M20.5 15v2" /></>),
  folder: line(<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />),
  folderOpen: line(<><path d="M3 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v1" /><path d="M3 18l2.6-7h16.4L19.4 18z" /></>),
  gear: line(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>, 1.6),
  check: line(<path d="M5 12.5l4.5 4.5L19 7.5" />),
  navLibrary: line(<path d="M5 4v16M9 4v16M14 4l5 16" />),
};
