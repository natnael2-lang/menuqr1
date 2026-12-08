"use client";

import { usePoll } from "@/lib/use-poll";
import { useT } from "@/lib/i18n";
import type { Restaurant } from "@/lib/types";

interface Row {
  id: string;
  label: string;
  scans: number;
  lastAt: number;
}

export function ScanStats({ restaurant }: { restaurant: Restaurant }) {
  const { t } = useT();
  const { data } = usePoll<{ rows: Row[] }>(`/api/scans?uid=${restaurant.uid}`, 30_000);
  const rows = data?.rows ?? null;

  if (rows === null) return <p className="py-6 text-center text-muted">{t("loading")}</p>;

  const total = rows.reduce((sum, r) => sum + (Number(r.scans) || 0), 0);
  const ranking = [...rows].sort((a, b) => b.scans - a.scans);

  return (
    <div>
      <p className="flex items-baseline gap-3">
        <span className="font-display text-5xl">{total.toLocaleString("en-US")}</span>
        <span className="text-muted">{t("scansTotal")}</span>
      </p>
      {ranking.length === 0 ? (
        <p className="mt-4 text-muted">{t("scansNone")}</p>
      ) : (
        <ul className="mt-5 space-y-2">
          {ranking.map((s) => (
            <li key={s.id} className="flex items-center gap-3">
              <span className="w-32 shrink-0 truncate font-semibold sm:w-44">{s.label || t("mainCode")}</span>
              <span className="h-3 flex-1 overflow-hidden rounded-full bg-ink/10">
                <span
                  className="block h-full rounded-full bg-turmeric"
                  style={{ width: `${Math.max(4, (s.scans / ranking[0].scans) * 100)}%` }}
                />
              </span>
              <span className="w-12 shrink-0 text-right font-semibold tabular-nums">{s.scans}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}