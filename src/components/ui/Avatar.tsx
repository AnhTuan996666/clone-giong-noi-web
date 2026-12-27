const COLORS = ["#8b6bff", "#ff6fa8", "#ff9f43", "#22b8a7", "#4c8dff", "#e05d9b", "#5b3df5", "#f7b733"];

interface AvatarProps {
  name: string;
  size?: "lg" | "xl";
}

// Ảnh đại diện tạo từ tên giọng: cùng tên luôn ra cùng màu.
export function Avatar({ name, size }: AvatarProps) {
  const hash = [...name].reduce((h, c) => (h * 31 + (c.codePointAt(0) ?? 0)) >>> 0, 7);
  const a = COLORS[hash % COLORS.length];
  const b = COLORS[(hash >>> 3) % COLORS.length];
  return (
    <span className={`avatar ${size ?? ""}`} aria-hidden="true"
      style={{ background: `radial-gradient(circle at 30% 25%, rgba(255,255,255,.55), transparent 45%), linear-gradient(135deg, ${a}, ${b === a ? "#5b3df5" : b})` }}>
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
