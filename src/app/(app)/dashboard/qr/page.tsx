"use client";

import { addDoc, collection, deleteDoc, doc, onSnapshot } from "firebase/firestore";
import { Check, Copy, Download, ExternalLink, Plus, Trash2 } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, IconButton, inputCls, buttonClass } from "@/components/ui";
import { useAuth } from "@/lib/auth-context";
import { db, siteUrl } from "@/lib/firebase";
import { useT } from "@/lib/i18n";
import { downloadCard, drawCard, loadFonts, TEMPLATES, type TemplateId } from "@/lib/qr-templates";
import type { QrCodeEntry } from "@/lib/types";

function menuLink(username: string, label?: string) {
  const base = `${siteUrl()}/r/${username}`;
  return label ? `${base}?t=${encodeURIComponent(label)}` : base;
}

function QrCard({
  entry,
  title,
  username,
  template,
  onDelete,
}: {
  entry?: QrCodeEntry;
  title: string;
  username: string;
  template: TemplateId;
  onDelete?: () => void;
}) {
  const { t } = useT();
  const qrRef = useRef<HTMLCanvasElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const [copied, setCopied] = useState(false);
  const label = entry?.label ?? "";
  const link = menuLink(username, entry?.label);
  const openLink = `${link}${entry ? "&" : "?"}preview=1`;

  // Redraw the preview whenever the template, name or label changes.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await loadFonts();
      if (cancelled || !qrRef.current || !previewRef.current) return;
      drawCard(previewRef.current, template, { qr: qrRef.current, name: title, label });
    })();
    return () => {
      cancelled = true;
    };
  }, [template, title, label, link]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard can be blocked */
    }
  }

  return (
    <li className="rounded-3xl border border-mist bg-white p-5">
      {/* Hidden source QR, drawn into the template */}
      <QRCodeCanvas
        ref={qrRef}
        value={link}
        size={720}
        level="M"
        marginSize={1}
        fgColor="#12261e"
        style={{ display: "none" }}
      />
      <canvas
        ref={previewRef}
        aria-label={label || t("mainCode")}
        className="mx-auto h-auto w-full max-w-[260px] rounded-2xl ring-1 ring-mist"
        style={{ aspectRatio: "3 / 4" }}
      />
      <p className="mt-4 text-center font-display text-xl">{entry?.label ?? t("mainCode")}</p>
      <p className="mt-1 break-all text-center text-xs text-muted">{link}</p>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <Button
          variant="primary"
          className="h-10 px-4 text-sm"
          onClick={() => qrRef.current && downloadCard(template, { qr: qrRef.current, name: title, label })}
        >
          <Download size={16} aria-hidden="true" />
          {t("qrDownload")}
        </Button>
        <Button variant="outline" className="h-10 px-4 text-sm" onClick={copy}>
          {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
          {copied ? t("copied") : t("copyLink")}
        </Button>
        <a href={openLink} target="_blank" rel="noreferrer" className={buttonClass("ghost", "h-10 px-4 text-sm")}>
          <ExternalLink size={16} aria-hidden="true" />
          {t("qrOpen")}
        </a>
        {onDelete && (
          <IconButton label={t("delete")} onClick={onDelete}>
            <Trash2 size={18} />
          </IconButton>
        )}
      </div>
    </li>
  );
}

export default function QrPage() {
  const { restaurant } = useAuth();
  const { t, pick } = useT();
  const uid = restaurant?.uid;
  const [codes, setCodes] = useState<QrCodeEntry[] | null>(null);
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState(false);
  const [template, setTemplate] = useState<TemplateId>("chalkboard");

  useEffect(() => {
    if (!uid) return;
    return onSnapshot(
      collection(db(), "restaurants", uid, "qrcodes"),
      (snap) =>
        setCodes(
          snap.docs
            .map((d) => ({ ...(d.data() as Omit<QrCodeEntry, "id">), id: d.id }))
            .sort((a, b) => a.createdAt - b.createdAt),
        ),
      () => setCodes([]),
    );
  }, [uid]);

  if (!restaurant || !uid) return null;
  const title = pick(restaurant.name, restaurant.nameAm);

  async function create(e: FormEvent) {
    e.preventDefault();
    const clean = label.trim();
    if (!clean || !uid) return;
    setBusy(true);
    try {
      await addDoc(collection(db(), "restaurants", uid, "qrcodes"), {
        label: clean,
        createdAt: Date.now(),
      });
      setLabel("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h1 className="font-display text-3xl">{t("qrTitle")}</h1>
      <p className="mt-2 max-w-xl text-muted">{t("qrSub")}</p>



      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Template">
        {TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            aria-pressed={template === tpl.id}
            onClick={() => setTemplate(tpl.id)}
            className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
              template === tpl.id ? "bg-ink text-paper" : "bg-white text-ink hover:bg-ink/5"
            }`}
          >
            <span
              aria-hidden="true"
              className="size-4 rounded-full ring-1 ring-black/20"
              style={{ background: tpl.swatch }}
            />
            {tpl.name}
          </button>
        ))}
      </div>

      <ul className="mt-6 grid gap-5 sm:grid-cols-2">
        <QrCard title={title} username={restaurant.username} template={template} />
        {(codes ?? []).map((entry) => (
          <QrCard
            key={entry.id}
            entry={entry}
            title={title}
            template={template}
            username={restaurant.username}
            onDelete={() => {
              if (confirm(t("qrConfirmDelete"))) deleteDoc(doc(db(), "restaurants", uid, "qrcodes", entry.id));
            }}
          />
        ))}
      </ul>
      {codes !== null && codes.length === 0 && <p className="mt-6 text-muted">{t("qrEmpty")}</p>}
    </div>
  );
}