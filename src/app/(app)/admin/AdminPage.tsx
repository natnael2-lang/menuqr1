"use client";

import { ExternalLink, KeyRound, MapPin, Phone, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ResetPassword } from "@/components/admin/ResetPassword";
import { ScanCount } from "@/components/admin/ScanCount";
import { VisitorStats } from "@/components/admin/VisitorStats";
import { Button, buttonClass, inputCls, Modal } from "@/components/ui";
import { useT } from "@/lib/i18n";
import type { Restaurant, RestaurantStatus } from "@/lib/types";
import { usePoll } from "@/lib/use-poll";

type AdminRow = Restaurant & { scans?: number };

const FILTERS = ["pending", "approved", "suspended", "all"] as const;
type Filter = (typeof FILTERS)[number];

const badge: Record<RestaurantStatus, string> = {
  pending: "bg-turmeric-soft text-[#6b4a00]",
  approved: "bg-leaf-soft text-leaf",
  suspended: "bg-chili/10 text-chili",
};

export default function AdminPage() {
  const { t, lang, pick } = useT();
  const { data, reload } = usePoll<{ rows: AdminRow[] }>("/api/admin/restaurants", 60_000);
  // console.log(data)
  const rows = data?.rows ?? null;
  const [filter, setFilter] = useState<Filter>("pending");
  const [q, setQ] = useState("");
  const [resetFor, setResetFor] = useState<Restaurant | null>(null);

  const counts = useMemo(() => {
    const c = { pending: 0, approved: 0, suspended: 0, all: rows?.length ?? 0 };
    rows?.forEach((r) => {
      if (r.status in c) c[r.status] += 1;
    });
    return c;
  }, [rows]);

  const visible = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return (rows ?? [])
      .filter((r) => filter === "all" || r.status === filter)
      .filter((r) => {
        const hay = `${r.name} ${r.nameAm ?? ""} ${r.username} ${r.location} ${r.phone ?? ""}`.toLowerCase();
        return words.every((w) => hay.includes(w));
      })
      .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  }, [rows, filter, q]);

  const setStatus = async (r: Restaurant, status: RestaurantStatus) => {
    try {
      await fetch(`/api/admin/restaurants/${r.uid}/status`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status }),
      });
    } finally {
      await reload();
    }
  };

  const filterLabel = (f: Filter) =>
    f === "all"
      ? t("all")
      : f === "pending"
        ? t("statusPending")
        : f === "approved"
          ? t("statusApproved")
          : t("statusSuspended");

  return (
    <div>
      <h1 className="font-display text-3xl">{t("navRestaurants")}</h1>

      <div className="mt-6">
        <VisitorStats />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`h-10 cursor-pointer rounded-full px-4 text-sm font-semibold transition-colors ${
                filter === f ? "bg-ink text-paper" : "bg-white text-ink hover:bg-ink/5"
              }`}
            >
              {filterLabel(f)} <span className="opacity-60">{counts[f]}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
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
            placeholder={t("adminSearch")}
            aria-label={t("adminSearch")}
          />
        </div>
      </div>

      {rows === null ? (
        <p className="mt-16 text-center text-muted">{t("loading")}</p>
      ) : visible.length === 0 ? (
        <p className="mt-16 text-center text-muted">{t("adminEmpty")}</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {visible.map((r) => (
            <li key={r.uid} className="rounded-2xl border border-mist bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-xl">{pick(r.name, r.nameAm)}</h2>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge[r.status] ?? ""}`}>
                      {t(
                        r.status === "pending"
                          ? "statusPending"
                          : r.status === "approved"
                            ? "statusApproved"
                            : "statusSuspended",
                      )}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-muted">@{r.username}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {r.status === "approved" && (
                    <Link
                      href={`/r/${r.username}?preview=1`}
                      target="_blank"
                      className={buttonClass("ghost", "h-10 px-4 text-sm")}
                    >
                      <ExternalLink size={16} aria-hidden="true" />
                      {t("qrOpen")}
                    </Link>
                  )}
                  <Button variant="ghost" className="h-10 px-4 text-sm" onClick={() => setResetFor(r)}>
                    <KeyRound size={16} aria-hidden="true" />
                    {t("resetPassword")}
                  </Button>
                  {r.status === "pending" && (
                    <Button variant="turmeric" className="h-10 px-5 text-sm" onClick={() => setStatus(r, "approved")}>
                      {t("approve")}
                    </Button>
                  )}
                  {r.status === "approved" && (
                    <Button variant="danger" className="h-10 px-4 text-sm" onClick={() => setStatus(r, "suspended")}>
                      {t("suspend")}
                    </Button>
                  )}
                  {r.status === "suspended" && (
                    <Button variant="outline" className="h-10 px-4 text-sm" onClick={() => setStatus(r, "approved")}>
                      {t("reactivate")}
                    </Button>
                  )}
                </div>
              </div>

              <p className="mt-3 max-w-prose text-[15px]">{pick(r.description, r.descriptionAm)}</p>
              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={15} aria-hidden="true" />
                  {r.location}
                </span>
                {r.phone && (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone size={15} aria-hidden="true" />
                    {r.phone}
                  </span>
                )}
                {r.createdAt && (
                  <span>
                    {t("registeredOn", {
                      date: new Date(r.createdAt).toLocaleDateString(lang === "am" ? "am-ET" : "en-GB", {
                        dateStyle: "medium",
                      }),
                    })}
                  </span>
                )}
                <ScanCount total={r.scans ?? 0} />
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal open={resetFor !== null} onClose={() => setResetFor(null)} title={t("resetPassword")}>
        {resetFor && <ResetPassword restaurant={resetFor} onClose={() => setResetFor(null)} />}
      </Modal>
    </div>
  );
}