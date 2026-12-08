"use client";

import { ArrowLeft, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Plate } from "@/components/Plate";
import { inputCls } from "@/components/ui";
import { useT } from "@/lib/i18n";
import { loadLibrary, searchLibrary } from "@/lib/library";
import { LIBRARY_CATEGORIES, type FoodLibraryItem, type LibraryCategory } from "@/lib/types";

export function LibraryPicker({
  initialQuery,
  onPick,
  onBack,
}: {
  initialQuery: string;
  onPick: (item: FoodLibraryItem) => void;
  onBack: () => void;
}) {
  const { t, pick } = useT();
  const [items, setItems] = useState<FoodLibraryItem[] | null>(null);
  const [q, setQ] = useState(initialQuery);
  const [category, setCategory] = useState<LibraryCategory | "all">("all");

  useEffect(() => {
    loadLibrary()
      .then(setItems)
      .catch(() => setItems([]));
  }, []);

  const results = useMemo(
    () => (items ? searchLibrary(items, q, category === "all" ? undefined : category) : []),
    [items, q, category],
  );

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-muted hover:text-ink"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        {t("back")}
      </button>

      <h3 className="font-display text-xl">{t("libraryTitle")}</h3>

      <div className="relative mt-4">
        <Search
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
        />
        <input
          autoFocus
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("librarySearchPlaceholder")}
          aria-label={t("search")}
          className={`${inputCls} pl-11`}
        />
      </div>

      <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1">
        {(["all", ...LIBRARY_CATEGORIES] as const).map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={category === c}
            onClick={() => setCategory(c)}
            className={`h-9 shrink-0 cursor-pointer rounded-full px-4 text-sm font-semibold transition-colors ${
              category === c ? "bg-ink text-paper" : "bg-white text-ink hover:bg-ink/5"
            }`}
          >
            {c === "all" ? t("all") : t(`cat_${c}`)}
          </button>
        ))}
      </div>

      <div className="mt-5">
        {items === null ? (
          <p className="py-10 text-center text-muted">{t("loading")}</p>
        ) : results.length === 0 ? (
          <p className="py-10 text-center text-muted">{t("libraryEmpty")}</p>
        ) : (
          <ul className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4">
            {results.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onPick(item)}
                  title={t("libraryUse")}
                  className="group flex w-full cursor-pointer flex-col items-center gap-2 text-center"
                >
                  <Plate
                    src={item.thumb}
                    className="size-20 transition-transform group-hover:scale-105 sm:size-24"
                  />
                  <span className="line-clamp-2 text-sm font-semibold leading-snug">
                    {pick(item.name, item.nameAm)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
