"use client";

import { useMemo, useState } from "react";
import type { Voice } from "@/lib/types";
import { plain } from "@/lib/format";
import { FILTERS, voiceTags } from "@/lib/voice-meta";

/** Tìm giọng theo chữ và lọc theo nhãn (Nữ, Miền Bắc…). Trả về danh sách đã lọc. */
export function useVoiceFilter(voices: Voice[]) {
  const [query, setQuery] = useState("");
  const [activeFilters, setActiveFilters] = useState<string[]>([]);

  const shown = useMemo(() => {
    const search = plain(query.trim()); // bỏ dấu để gõ "mien bac" vẫn tìm được "Miền Bắc"
    const filters = FILTERS.filter((filter) => activeFilters.includes(filter.label));

    return voices.filter((voice) => {
      const matchesSearch = !search || plain([voice.name, ...voiceTags(voice)].join(" ")).includes(search);
      const matchesFilters = filters.every((filter) => filter.test(voice));
      return matchesSearch && matchesFilters;
    });
  }, [voices, query, activeFilters]);

  /** Bật hoặc tắt một nhãn lọc. */
  const toggleFilter = (label: string) => {
    setActiveFilters((old) => (old.includes(label) ? old.filter((item) => item !== label) : [...old, label]));
  };
  const isFilterOn = (label: string) => activeFilters.includes(label);

  return { query, setQuery, shown, toggleFilter, isFilterOn };
}
