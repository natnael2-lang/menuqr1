"use client";

import { collection, doc, writeBatch } from "firebase/firestore";
import { ImagePlus } from "lucide-react";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Plate } from "@/components/Plate";
import { Button, ErrorNote, Field, inputCls, textareaCls } from "@/components/ui";
import type { Key } from "@/lib/dictionary";
import { db } from "@/lib/firebase";
import { useT } from "@/lib/i18n";
import { makeLibraryImages } from "@/lib/image";
import { invalidateLibrary } from "@/lib/library";
import { LIBRARY_CATEGORIES, TAGS, type FoodLibraryItem, type LibraryCategory, type Tag } from "@/lib/types";

export function LibraryForm({ entry, onClose }: { entry?: FoodLibraryItem; onClose: () => void }) {
  const { t } = useT();
  const [name, setName] = useState(entry?.name ?? "");
  const [nameAm, setNameAm] = useState(entry?.nameAm ?? "");
  const [description, setDescription] = useState(entry?.description ?? "");
  const [descriptionAm, setDescriptionAm] = useState(entry?.descriptionAm ?? "");
  const [category, setCategory] = useState<LibraryCategory | "">(entry?.category ?? "");
  const [tags, setTags] = useState<Tag[]>(entry?.tags ?? []);
  const [images, setImages] = useState<{ image: string; thumb: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Key | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    try {
      setImages(await makeLibraryImages(file));
    } catch {
      setError("errImage");
    }
  }

  const toggleTag = (tag: Tag) =>
    setTags((prev) => (prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const finalName = name.trim() || nameAm.trim();
    if (!finalName) return setError("errRequired");
    if (!entry && !images) return setError("errPhotoRequired");

    setBusy(true);
    try {
      const id = entry?.id ?? doc(collection(db(), "foodLibrary")).id;
      const batch = writeBatch(db());
      batch.set(doc(db(), "foodLibrary", id), {
        name: finalName,
        nameAm: nameAm.trim(),
        description: description.trim(),
        descriptionAm: descriptionAm.trim(),
        category,
        tags,
        thumb: images?.thumb ?? entry?.thumb ?? "",
        createdAt: entry?.createdAt ?? Date.now(),
      });
      if (images) batch.set(doc(db(), "foodImages", id), { image: images.image });
      await batch.commit();
      invalidateLibrary();
      onClose();
    } catch {
      setError("errGeneric");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="flex items-center gap-4">
        <Plate src={images?.thumb ?? entry?.thumb} className="size-24" />
        <div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
          <Button variant="outline" className="h-10 px-4 text-sm" onClick={() => fileRef.current?.click()}>
            <ImagePlus size={17} aria-hidden="true" />
            {entry || images ? t("replacePhoto") : t("uploadPhoto")}
          </Button>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label={t("libName")}>
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label={t("libNameAm")} optional>
          <input className={inputCls} lang="am" value={nameAm} onChange={(e) => setNameAm(e.target.value)} />
        </Field>
      </div>

      <Field label={t("libCategory")} optional>
        <select
          className={inputCls}
          value={category}
          onChange={(e) => setCategory(e.target.value as LibraryCategory | "")}
        >
          <option value="" />
          {LIBRARY_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {t(`cat_${c}`)}
            </option>
          ))}
        </select>
      </Field>

      <Field label={t("libDesc")} optional>
        <textarea className={textareaCls} value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <Field label={t("libDescAm")} optional>
        <textarea
          className={textareaCls}
          lang="am"
          value={descriptionAm}
          onChange={(e) => setDescriptionAm(e.target.value)}
        />
      </Field>

      <div>
        <span className="mb-2 flex items-baseline gap-2 text-sm font-semibold">
          {t("libTags")}
          <span className="font-normal text-muted">{t("optional")}</span>
        </span>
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

      {error && <ErrorNote>{t(error)}</ErrorNote>}

      <div className="flex justify-end gap-2 pt-1">
        <Button variant="ghost" onClick={onClose}>
          {t("cancel")}
        </Button>
        <Button type="submit" disabled={busy} className="px-7">
          {busy ? t("saving") : entry ? t("save") : t("libSaveNew")}
        </Button>
      </div>
    </form>
  );
}
