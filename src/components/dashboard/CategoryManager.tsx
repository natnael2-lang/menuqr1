"use client";

import { doc, updateDoc } from "firebase/firestore";
import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button, ErrorNote, IconButton, inputCls } from "@/components/ui";
import { db } from "@/lib/firebase";
import { useT } from "@/lib/i18n";
import type { Category, Restaurant } from "@/lib/types";

export function CategoryManager({
  restaurant,
  usedIds,
  onClose,
}: {
  restaurant: Restaurant;
  usedIds: Set<string>;
  onClose: () => void;
}) {
  const { t } = useT();
  const [cats, setCats] = useState<Category[]>(restaurant.categories);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const patch = (i: number, change: Partial<Category>) =>
    setCats((prev) => prev.map((c, idx) => (idx === i ? { ...c, ...change } : c)));

  const move = (i: number, dir: -1 | 1) =>
    setCats((prev) => {
      const j = i + dir;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const add = () =>
    setCats((prev) => [...prev, { id: `c${Math.random().toString(36).slice(2, 8)}`, name: "", nameAm: "" }]);

  async function save() {
    setBusy(true);
    setFailed(false);
    try {
      const clean = cats
        .filter((c) => c.name.trim() || (c.nameAm ?? "").trim())
        .map((c) => ({
          id: c.id,
          name: c.name.trim() || (c.nameAm ?? "").trim(),
          nameAm: (c.nameAm ?? "").trim(),
        }));
      await updateDoc(doc(db(), "restaurants", restaurant.uid), { categories: clean });
      onClose();
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {cats.map((c, i) => {
          const inUse = usedIds.has(c.id);
          return (
            <li key={c.id} className="flex items-center gap-2 rounded-2xl bg-white p-3">
              <div className="flex flex-col">
                <IconButton label={t("moveUp")} disabled={i === 0} onClick={() => move(i, -1)} className="size-8">
                  <ChevronUp size={18} />
                </IconButton>
                <IconButton
                  label={t("moveDown")}
                  disabled={i === cats.length - 1}
                  onClick={() => move(i, 1)}
                  className="size-8"
                >
                  <ChevronDown size={18} />
                </IconButton>
              </div>
              <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                <input
                  className={`${inputCls} h-11`}
                  value={c.name}
                  placeholder={t("categoryName")}
                  aria-label={t("categoryName")}
                  onChange={(e) => patch(i, { name: e.target.value })}
                />
                <input
                  className={`${inputCls} h-11`}
                  lang="am"
                  value={c.nameAm ?? ""}
                  placeholder={t("categoryNameAm")}
                  aria-label={t("categoryNameAm")}
                  onChange={(e) => patch(i, { nameAm: e.target.value })}
                />
              </div>
              <IconButton
                label={inUse ? t("categoryInUse") : t("delete")}
                disabled={inUse}
                onClick={() => setCats((prev) => prev.filter((_, idx) => idx !== i))}
              >
                <Trash2 size={18} />
              </IconButton>
            </li>
          );
        })}
      </ul>

      <Button variant="outline" onClick={add}>
        <Plus size={17} aria-hidden="true" />
        {t("addCategory")}
      </Button>

      {failed && <ErrorNote>{t("errGeneric")}</ErrorNote>}

      <div className="flex justify-end gap-2 pt-1">
        <Button variant="ghost" onClick={onClose}>
          {t("cancel")}
        </Button>
        <Button disabled={busy} onClick={save} className="px-7">
          {busy ? t("saving") : t("save")}
        </Button>
      </div>
    </div>
  );
}
