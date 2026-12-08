"use client";

import { ChevronDown, MapPin, Phone, Search, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { LangToggle } from "@/components/LangToggle";
import { Logo } from "@/components/Logo";
import { Plate } from "@/components/Plate";
import { buttonClass, TagChip } from "@/components/ui";
import { am, en } from "@/lib/dictionary";
import { formatPrice, mapsLink, telUrl } from "@/lib/format";
import { trackScan } from "@/lib/track";
import { useT } from "@/lib/i18n";
import type { Category, MenuItem, Restaurant } from "@/lib/types";

function haystack(item: MenuItem): string {
  const tagWords = (item.tags ?? []).flatMap((tag) => [en[`tag_${tag}`], am[`tag_${tag}`]]);
  return [item.name, item.nameAm, item.description, item.descriptionAm, ...tagWords]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

interface Group {
  id: string;
  category: Category | null;
  items: MenuItem[];
}

export function MenuView({
  restaurant,
  items,
  table,
  preview = false,
}: {
  restaurant: Restaurant;
  items: MenuItem[];
  table?: string;
  preview?: boolean;
}) {
  const { t, lang, pick } = useT();

  // Count this visit unless the owner is previewing their own menu.
  useEffect(() => {
    if (!preview) void trackScan(restaurant.uid, table);
  }, [preview, restaurant.uid, table]);
  const [q, setQ] = useState("");
  // The card that is currently stretched open (one at a time).
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [active, setActive] = useState("");
  const railRef = useRef<HTMLDivElement>(null);

  // Photos only appear when at least one dish has one, so text-only menus stay compact.
  const showPhotos = items.some((i) => i.image);

  const groups = useMemo<Group[]>(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matches = (i: MenuItem) => words.every((w) => haystack(i).includes(w));
    const sorted = [...items].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
    const known = new Set(restaurant.categories.map((c) => c.id));

    const result: Group[] = restaurant.categories.map((c) => ({
      id: c.id,
      category: c,
      items: sorted.filter((i) => i.categoryId === c.id && matches(i)),
    }));
    result.push({
      id: "other",
      category: null,
      items: sorted.filter((i) => !known.has(i.categoryId) && matches(i)),
    });
    return result.filter((g) => g.items.length > 0);
  }, [items, restaurant.categories, q]);

  const current = active || groups[0]?.id || "";

  useEffect(() => {
    const els = groups
      .map((g) => document.getElementById(`cat-${g.id}`))
      .filter((el): el is HTMLElement => el !== null);
    if (els.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id.replace("cat-", ""));
      },
      { rootMargin: "-110px 0px -65% 0px" },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [groups]);

  // Keep the highlighted category chip in view as the page scrolls.
  useEffect(() => {
    railRef.current
      ?.querySelector('[aria-current="true"]')
      ?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [current]);

  function jumpTo(id: string) {
    setActive(id);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById(`cat-${id}`)
      ?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  const name = pick(restaurant.name, restaurant.nameAm);
  const about = pick(restaurant.description, restaurant.descriptionAm);
  const price = (n: number) => formatPrice(n, restaurant.currency, lang);

  const searchBox = (
    <div className="relative w-full sm:w-60 sm:shrink-0">
      <Search
        size={17}
        aria-hidden="true"
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
      />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t("menuSearch")}
        aria-label={t("menuSearch")}
        className="h-10 w-full rounded-full border border-mist bg-white pl-10 pr-10 text-base placeholder:text-muted/60 focus:border-leaf focus:outline-none"
      />
      {q && (
        <button
          type="button"
          onClick={() => setQ("")}
          aria-label={t("close")}
          className="absolute right-1.5 top-1/2 flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-ink/5"
        >
          <X size={15} />
        </button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-paper">
      <header className="bg-ink text-paper">
        <div className="mx-auto max-w-6xl px-4 pb-4 pt-3">
          <div className="flex items-start justify-between gap-3">
            <h1 className="min-w-0 font-display text-2xl leading-tight sm:text-3xl">{name}</h1>
            <div className="shrink-0">
              <LangToggle tone="dark" />
            </div>
          </div>
          {about && <p className="mt-1.5 line-clamp-2 max-w-prose text-sm text-paper/75">{about}</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={mapsLink(restaurant)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-paper/25 px-3 py-1 text-sm font-semibold hover:bg-paper/10"
            >
              <MapPin size={15} aria-hidden="true" />
              <span className="max-w-[12rem] truncate">{restaurant.location}</span>
            </a>
            {restaurant.phone && (
              <a
                href={telUrl(restaurant.phone)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-turmeric px-3 py-1 text-sm font-bold text-ink hover:bg-[#ffc44d]"
              >
                <Phone size={15} aria-hidden="true" />
                {t("call")} {restaurant.phone}
              </a>
            )}
            {table && (
              <span className="inline-flex min-h-9 items-center rounded-full bg-paper/10 px-3 py-1 text-sm font-semibold">
                {table}
              </span>
            )}
          </div>
        </div>
      </header>

      <div className="sticky top-0 z-20 border-b border-mist bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-2 sm:flex-row sm:items-center sm:gap-3">
          {searchBox}
          <div ref={railRef} className="-mx-4 flex min-w-0 flex-1 gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {groups.map((g) => {
              const isCurrent = g.id === current;
              return (
                <button
                  key={g.id}
                  type="button"
                  aria-current={isCurrent}
                  onClick={() => jumpTo(g.id)}
                  className={`h-9 shrink-0 cursor-pointer rounded-full px-3.5 text-sm font-semibold transition-colors ${isCurrent ? "bg-ink text-paper" : "bg-white text-ink hover:bg-ink/5"
                    }`}
                >
                  {g.category ? pick(g.category.name, g.category.nameAm) : t("otherCategory")}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 pb-10 pt-4">
        {items.length === 0 ? (
          <p className="py-16 text-center text-muted">{t("menuSettingUp")}</p>
        ) : groups.length === 0 ? (
          <p className="py-16 text-center text-muted">{t("noResults")}</p>
        ) : (
          groups.map((g) => (
            <section key={g.id} id={`cat-${g.id}`} className="mb-6 scroll-mt-28">
              <h2 className="mb-2 flex items-baseline gap-2 font-display text-xl">
                {g.category ? pick(g.category.name, g.category.nameAm) : t("otherCategory")}
                <span className="text-sm font-normal text-muted">{g.items.length}</span>
              </h2>
              {/* items-start: only the tapped card grows; its neighbours keep their height. */}
              <ul className="grid grid-cols-2 items-start gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {g.items.map((item) => {
                  const desc = pick(item.description, item.descriptionAm);
                  const allTags = item.tags ?? [];
                  const isOpen = expandedId === item.id;
                  const tags = isOpen ? allTags : allTags.slice(0, 2);
                  return (
                    <li key={item.id} className="min-w-0 ">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setExpandedId(isOpen ? null : item.id)}
                        className={`group flex w-full cursor-pointer flex-col rounded-2xl border bg-white  text-left shadow-sm transition-all duration-200 hover:shadow-md ${isOpen ? "border-ink/30 shadow-md" : "border-mist"
                          } ${item.available ? "" : "opacity-60"}`}
                      >
                        {/* Big photo on top, edge to edge inside the card */}
                        {showPhotos && (
                          <div className="relative  overflow-hidden rounded-t-xl">
                            {item.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.image}
                                alt=""
                                loading="lazy"
                                className={`aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105 ${item.available ? "" : "grayscale"
                                  }`}
                              />
                            ) : (
                              <Plate src={undefined} className="mx-auto aspect-[4/3] w-full" />
                            )}
                            {/* soft fade so overlays stay readable on any photo */}
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/25 to-transparent"
                            />
                            {!item.available && (
                              <span className="absolute left-2 top-2 rounded-full bg-chili px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
                                {t("soldOut")}
                              </span>
                            )}
                            {/* tags: top-right corner of the photo */}
                            {tags.length > 0 && (
                              <div className="absolute right-2 top-2 flex max-w-[70%] flex-col items-end gap-1">
                                {tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="rounded-full bg-white/90 shadow-sm backdrop-blur-sm"
                                  >
                                    <TagChip tag={tag} />
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        )}

                        <div className="p-2">
                          <div className="flex flex-1 flex-col px-1 pb-0.5 w-full">
                            {/* text-only menus: sold out left, tags right on the same top row */}
                            {!showPhotos && (!item.available || tags.length > 0) && (
                              <div className="mb-1.5 flex items-start justify-between gap-1">
                                {!item.available ? (
                                  <span className="rounded-full bg-chili/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-chili">
                                    {t("soldOut")}
                                  </span>
                                ) : (
                                  <span />
                                )}
                                <div className="flex flex-wrap justify-end gap-1">
                                  {tags.map((tag) => (
                                    <TagChip key={tag} tag={tag} />
                                  ))}
                                </div>
                              </div>
                            )}

                            <h3 className="font-display text-lg font-bold leading-tight ">
                              <span className={isOpen ? "" : "line-clamp-1"}>{pick(item.name, item.nameAm)}</span>
                            </h3>

                            {desc && (
                              <p
                                className={`mt-1 text-xs leading-snug text-muted ${isOpen ? "whitespace-pre-line" : "line-clamp-2"
                                  }`}
                              >
                                {desc}
                              </p>
                            )}

                            {/* Price on the left, round toggle on the right */}
                            <div className=" flex items-center justify-between gap-2 pt-1.3">
                              <span
                                className={`text-xs leading-none ${item.available ? "text-ink" : "text-ink/50 line-through"
                                  }`}
                              >
                                {price(item.price)}
                              </span>
                              {desc && (
                                <span className="flex size-7  shrink-0 items-center justify-center rounded-full bg-turmeric text-ink">
                                  <ChevronDown
                                    size={18}
                                    aria-hidden="true"
                                    className={`transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`}
                                  />
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </main>

      <footer className="border-t border-mist py-4 text-center text-sm text-muted">
        <Link href="/explore" className="mr-4 font-semibold hover:text-ink">
          {t("navExplore")}
        </Link>
        <Link href="/" className="hover:text-ink">
          {t("madeWith")}
        </Link>
      </footer>
    </div>
  );
}

export function MenuNotFound() {
  const { t } = useT();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between px-5 py-5">
        <Logo />
        <LangToggle />
      </header>
      <main className="flex flex-1 items-center justify-center px-5 pb-24">
        <div className="max-w-md text-center">
          <h1 className="font-display text-3xl">{t("notFoundTitle")}</h1>
          <p className="mt-3 text-muted">{t("notFoundBody")}</p>
          <Link href="/" className={buttonClass("outline", "mt-8")}>
            MenuQR
          </Link>
        </div>
      </main>
    </div>
  );
}

export function MenuSkeleton() {
  return (
    <div className="min-h-screen bg-paper" aria-busy="true">
      <div className="bg-ink">
        <div className="mx-auto max-w-6xl px-4 pb-4 pt-12">
          <div className="h-8 w-2/3 animate-pulse rounded-xl bg-paper/15" />
          <div className="mt-3 h-4 w-1/2 animate-pulse rounded bg-paper/10" />
        </div>
      </div>
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-2.5 px-4 py-6 sm:grid-cols-3 lg:grid-cols-4">
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <div key={i} className="h-36 animate-pulse rounded-2xl bg-ink/5" />
        ))}
      </div>
    </div>
  );
}