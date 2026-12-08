import Link from "next/link";

export function Logo({ light = false, href = "/" }: { light?: boolean; href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
        <circle cx="16" cy="16" r="16" fill="#f2b230" />
        <g fill="#12261e">
          <rect x="7" y="7" width="7" height="7" rx="2" />
          <rect x="18" y="7" width="7" height="7" rx="2" />
          <rect x="7" y="18" width="7" height="7" rx="2" />
          <circle cx="21.5" cy="21.5" r="3.5" />
        </g>
      </svg>
      <span className={`font-display text-xl ${light ? "text-paper" : "text-ink"}`}>MenuQR</span>
    </Link>
  );
}
