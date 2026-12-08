"use client";

import { setLang, useLang } from "@/lib/i18n";

export function LangToggle({ tone = "light" }: { tone?: "light" | "dark" }) {
  const lang = useLang();
  const next = lang === "am" ? "en" : "am";
  const tones =
    tone === "dark"
      ? "border-paper/30 text-paper hover:bg-paper/10"
      : "border-ink/20 text-ink hover:bg-ink/5";
  return (
    <button
      type="button"
      lang={next}
      onClick={() => setLang(next)}
      className={`h-9 cursor-pointer rounded-full border px-4 text-sm font-semibold transition-colors ${tones}`}
    >
      {next === "am" ? "አማርኛ" : "English"}
    </button>
  );
}
