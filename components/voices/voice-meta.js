// Nhãn và bộ lọc của giọng.
export const voiceTags = (v) =>
  (v.preset ? [v.gender, v.region && `Giọng ${v.region}`, v.style] : ["Giọng đã clone"]).filter(Boolean);

export const FILTERS = [
  { label: "Nữ", test: (v) => v.gender === "Nữ" },
  { label: "Nam", test: (v) => v.gender === "Nam" },
  { label: "Miền Bắc", test: (v) => v.region === "Bắc" },
  { label: "Miền Trung", test: (v) => v.region === "Trung" },
  { label: "Miền Nam", test: (v) => v.region === "Nam" },
  { label: "Kể chuyện", test: (v) => /kể chuyện|đọc truyện/i.test(v.style) },
  { label: "Tin tức", test: (v) => /tin tức/i.test(v.style) },
];
