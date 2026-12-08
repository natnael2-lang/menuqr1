"use client";

import { BarChart3 } from "lucide-react";
import { useT } from "@/lib/i18n";

/** Total scans for one restaurant, shown inline. The number comes from the admin API. */
export function ScanCount({ total }: { total: number | null }) {
  const { t } = useT();

  return (
    <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
      <BarChart3 size={15} aria-hidden="true" />
      {total === null ? "…" : total.toLocaleString("en-US")}
      <span className="font-normal text-muted">{t("scansTotal")}</span>
    </span>
  );
}