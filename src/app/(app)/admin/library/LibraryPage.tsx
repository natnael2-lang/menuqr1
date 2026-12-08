"use client";

import { collection, doc, onSnapshot, orderBy, query, writeBatch } from "firebase/firestore";
import { Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { LibraryForm } from "@/components/admin/LibraryForm";
import { Plate } from "@/components/Plate";
import { Button, IconButton, inputCls, Modal } from "@/components/ui";
import { db } from "@/lib/firebase";
import { useT } from "@/lib/i18n";
import { invalidateLibrary, searchLibrary } from "@/lib/library";
import type { FoodLibraryItem } from "@/lib/types";

export default function AdminLibraryPage() {
  const { t, pick } = useT();
  const [items, setItems] = useState<FoodLibraryItem[] | null>(null);
  const [editing, setEditing] = useState<FoodLibraryItem | "new" | null>(null);
  const [q, setQ] = useState("");

  useEffect(
    () =>
      onSnapshot(
        query(collection(db(), "foodLibrary"), orderBy("name")),
        (snap) =>
          setItems(
            snap.docs.map((d) => ({ ...(d.data() as Omit<FoodLibraryItem, "id">), id: d.id }) as FoodLibraryItem),
          ),
        () => setItems([]),
      ),
    [],
  );

  const visible = useMemo(() => (items ? searchLibrary(items, q) : []), [items, q]);

  async function remove(item: FoodLibraryItem) {
    if (!confirm(t("libConfirmDelete"))) return;
    const batch = writeBatch(db());
    batch.delete(doc(db(), "foodLibrary", item.id));
    batch.delete(doc(db(), "foodImages", item.id));
    await batch.commit();
    invalidateLibrary();
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl">{t("navLibrary")}</h1>
          <p className="mt-2 max-w-xl text-muted">{t("libSub")}</p>
        </div>
        <Button variant="turmeric" onClick={() => setEditing("new")}>
          <Plus size={18} aria-hidden="true" />
          {t("libAddTitle")}
        </Button>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            className={`${inputCls} h-11 pl-11`}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("librarySearchPlaceholder")}
            aria-label={t("search")}
          />
        </div>
        {items && <p className="text-sm text-muted">{t("libCount", { n: items.length })}</p>}
      </div>

      {items === null ? (
        <p className="mt-16 text-center text-muted">{t("loading")}</p>
      ) : items.length === 0 ? (
        <div className="mt-10 rounded-3xl border-2 border-dashed border-mist px-6 py-16 text-center">
          <p className="text-muted">{t("libNone")}</p>
        </div>
      ) : visible.length === 0 ? (
        <p className="mt-16 text-center text-muted">{t("libraryEmpty")}</p>
      ) : (
        <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {visible.map((item) => (
            <li key={item.id} className="group relative flex flex-col items-center text-center">
              <button
                type="button"
                onClick={() => setEditing(item)}
                className="flex w-full cursor-pointer flex-col items-center gap-3"
              >
                <Plate src={item.thumb} className="size-28 transition-transform group-hover:scale-105" />
                <span className="font-semibold leading-snug">{pick(item.name, item.nameAm)}</span>
                {item.category && <span className="text-sm text-muted">{t(`cat_${item.category}`)}</span>}
              </button>
              <IconButton
                label={t("delete")}
                onClick={() => remove(item)}
                className="absolute right-0 top-0 bg-white/90 shadow-sm"
              >
                <Trash2 size={17} />
              </IconButton>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing && editing !== "new" ? t("libEditTitle") : t("libAddTitle")}
      >
        {editing !== null && (
          <LibraryForm entry={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} />
        )}
      </Modal>
    </div>
  );
}
