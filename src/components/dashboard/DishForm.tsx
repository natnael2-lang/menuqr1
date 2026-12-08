"use client";

import { addDoc, collection, doc, getDoc, setDoc } from "firebase/firestore";
import { Images, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Plate } from "@/components/Plate";
import { Button, ErrorNote, Field, inputCls, Switch, textareaCls } from "@/components/ui";
import type { Key } from "@/lib/dictionary";
import { db } from "@/lib/firebase";
import { useT } from "@/lib/i18n";
import { loadLibrary, searchLibrary } from "@/lib/library";
import { TAGS, type FoodLibraryItem, type MenuItem, type Restaurant, type Tag } from "@/lib/types";
import { LibraryPicker } from "./LibraryPicker";

export function DishForm({
  restaurant,
  item,
  onClose,
}: {
  restaurant: Restaurant;
  item?: MenuItem;
  onClose: () => void;
}) {
  const { t, pick } = useT();
  const [view, setView] = useState<"form" | "library">("form");

  const [name, setName] = useState(item?.name ?? "");
  const [nameAm, setNameAm] = useState(item?.nameAm ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [descriptionAm, setDescriptionAm] = useState(item?.descriptionAm ?? "");
  const [price, setPrice] = useState(item ? String(item.price) : "");
  const [categoryId, setCategoryId] = useState(item?.categoryId ?? restaurant.categories[0]?.id ?? "");
  const [image, setImage] = useState(item?.image ?? "");
  const [thumb, setThumb] = useState(item?.thumb ?? "");
  const [libraryId, setLibraryId] = useState(item?.libraryId ?? "");
  const [tags, setTags] = useState<Tag[]>(item?.tags ?? []);
  const [available, setAvailable] = useState(item?.available ?? true);

  const [library, setLibrary] = useState<FoodLibraryItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [busyKey, setBusyKey] = useState<Key>("saving");
  const [error, setError] = useState<Key | null>(null);

  useEffect(() => {
    loadLibrary()
      .then(setLibrary)
      .catch(() => {});
  }, []);

  // While typing a dish name with no photo yet, offer matching library photos right away.
  const suggestions = useMemo(
    () => (image || name.trim().length < 2 ? [] : searchLibrary(library, name).slice(0, 6)),
    [library, name, image],
  );

  async function applyLibraryPhoto(entry: FoodLibraryItem) {
    setError(null);
    setBusyKey("libraryFetching");
    setBusy(true);
    try {
      const snap = await getDoc(doc(db(), "foodImages", entry.id));
      setImage(snap.exists() ? (snap.data().image as string) : entry.thumb);
      setLibraryId(entry.id);
      setThumb(entry.thumb);
      if (!name.trim()) setName(entry.name);
      if (!nameAm.trim() && entry.nameAm) setNameAm(entry.nameAm);
      if (!description.trim() && entry.description) setDescription(entry.description);
      if (!descriptionAm.trim() && entry.descriptionAm) setDescriptionAm(entry.descriptionAm);
      if (tags.length === 0 && entry.tags.length) setTags(entry.tags);
      setView("form");
    } catch {
      setError("errGeneric");
    } finally {
      setBusy(false);
    }
  }

  const toggleTag = (tag: Tag) =>
    setTags((prev) => (prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const finalName = name.trim() || nameAm.trim();
    if (!finalName) return setError("errRequired");
    const value = Number(price.replace(",", "."));
    if (price.trim() === "" || !Number.isFinite(value) || value < 0) return setError("errPrice");

    setBusyKey("saving");
    setBusy(true);
    try {
      const data = {
        name: finalName,
        nameAm: nameAm.trim(),
        description: description.trim(),
        descriptionAm: descriptionAm.trim(),
        price: value,
        categoryId,
        image,
        thumb: image ? thumb : "",
        libraryId,
        tags,
        available,
        createdAt: item?.createdAt ?? Date.now(),
      };
      const menu = collection(db(), "restaurants", restaurant.uid, "menu");
      if (item) await setDoc(doc(menu, item.id), data);
      else await addDoc(menu, data);
      onClose();
    } catch {
      setError("errGeneric");
      setBusy(false);
    }
  }

  if (view === "library") {
    return (
      <LibraryPicker
        initialQuery={name}
        onPick={applyLibraryPhoto}
        onBack={() => setView("form")}
      />
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <span className="mb-2 block text-sm font-semibold">{t("dishPhoto")}</span>
        <div className="flex items-center gap-4">
          <Plate src={image || undefined} className="size-24" />
          <div className="flex flex-col items-start gap-1">
            <Button variant="outline" className="h-10 px-4 text-sm" onClick={() => setView("library")}>
              <Images size={17} aria-hidden="true" />
              {t("chooseFromLibrary")}
            </Button>
            {image && (
              <Button
                variant="danger"
                className="h-10 px-4 text-sm"
                onClick={() => {
                  setImage("");
                  setThumb("");
                  setLibraryId("");
                }}
              >
                <Trash2 size={16} aria-hidden="true" />
                {t("removePhoto")}
              </Button>
            )}
          </div>
        </div>

        {suggestions.length > 0 && (
          <div className="mt-4 rounded-2xl bg-white p-3">
            <p className="mb-2 text-sm font-semibold text-muted">{t("librarySuggest")}</p>
            <ul className="flex gap-3 overflow-x-auto pb-1">
              {suggestions.map((s) => (
                <li key={s.id} className="w-20 shrink-0">
                  <button
                    type="button"
                    onClick={() => applyLibraryPhoto(s)}
                    title={t("libraryUse")}
                    className="flex w-full cursor-pointer flex-col items-center gap-1.5 text-center"
                  >
                    <Plate src={s.thumb} className="size-16" />
                    <span className="line-clamp-2 text-xs font-semibold leading-tight">
                      {pick(s.name, s.nameAm)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("dishName")}>
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label={t("dishNameAm")} optional>
          <input className={inputCls} lang="am" value={nameAm} onChange={(e) => setNameAm(e.target.value)} />
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={`${t("dishPrice")} (${restaurant.currency})`}>
          <input
            className={inputCls}
            inputMode="decimal"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </Field>
        <Field label={t("dishCategory")}>
          <select className={inputCls} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            {restaurant.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {pick(c.name, c.nameAm)}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label={t("dishDesc")} optional>
        <textarea className={textareaCls} value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <Field label={t("dishDescAm")} optional>
        <textarea
          className={textareaCls}
          lang="am"
          value={descriptionAm}
          onChange={(e) => setDescriptionAm(e.target.value)}
        />
      </Field>

      <div>
        <span className="mb-2 block text-sm font-semibold">{t("dishTags")}</span>
        <div className="flex flex-wrap gap-2">
          {TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              aria-pressed={tags.includes(tag)}
              onClick={() => toggleTag(tag)}
              className={`h-9 cursor-pointer rounded-full border px-4 text-sm font-semibold transition-colors ${
                tags.includes(tag)
                  ? "border-ink bg-ink text-paper"
                  : "border-mist bg-white text-ink hover:border-ink/30"
              }`}
            >
              {t(`tag_${tag}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl bg-white px-4 py-3">
        <span className="font-semibold">{t("available")}</span>
        <Switch checked={available} onChange={setAvailable} label={t("available")} />
      </div>

      {error && <ErrorNote>{t(error)}</ErrorNote>}

      <div className="flex justify-end gap-2 pt-1">
        <Button variant="ghost" onClick={onClose}>
          {t("cancel")}
        </Button>
        <Button type="submit" disabled={busy} className="px-7">
          {busy ? t(busyKey) : t("save")}
        </Button>
      </div>
    </form>
  );
}