"use client";

import { Check, QrCode, Store, UtensilsCrossed } from "lucide-react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { InjeraPlate } from "@/components/InjeraPlate";
import { LangToggle } from "@/components/LangToggle";
import { Logo } from "@/components/Logo";
import { buttonClass } from "@/components/ui";
import { useT } from "@/lib/i18n";

export default function Home() {
  const { t } = useT();

  const steps = [
    { icon: Store, title: t("step1Title"), body: t("step1Body") },
    { icon: UtensilsCrossed, title: t("step2Title"), body: t("step2Body") },
    { icon: QrCode, title: t("step3Title"), body: t("step3Body") },
  ];
  const features = [
    t("featAmharic"),
    t("featFasting"),
    t("featSoldOut"),
    t("featTables"),
    t("featLibrary"),
  ];

  return (
    <div className="min-h-screen bg-paper">
      <section className="relative overflow-hidden bg-ink text-paper">
        <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <Logo light />
          <div className="flex items-center gap-2">
            <LangToggle tone="dark" />
            <Link href="/explore" className={buttonClass("ghost", "h-9 px-4 text-sm text-paper hover:bg-paper/10")}>
              {t("navExplore")}
            </Link>
            <Link href="/login" className={buttonClass("darkOutline", "h-9 px-4 text-sm")}>
              {t("login")}
            </Link>
          </div>
        </header>

        <div className="relative mx-auto grid max-w-6xl items-center gap-6 px-5 pb-16 pt-8 md:grid-cols-[1.05fr_1fr] md:pb-28 md:pt-16">
          <div className="relative z-10">
            <h1 className="font-display text-[2.6rem] leading-[1.12] md:text-7xl md:leading-[1.08]">
              {t("heroTitle")}
            </h1>
            <p className="mt-6 max-w-xl text-lg text-paper/80">{t("heroSub")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className={buttonClass("turmeric", "h-12 px-7")}>
                {t("registerCta")}
              </Link>
              <Link href="/login" className={buttonClass("darkOutline", "h-12 px-7")}>
                {t("login")}
              </Link>
            </div>
          </div>

          <div className="relative h-[330px] md:h-[500px]">
            <InjeraPlate className="plate-in absolute -right-20 top-0 size-[330px] md:-right-28 md:size-[520px]" />
            <div className="absolute bottom-2 left-1 w-[188px] -rotate-3 rounded-3xl bg-white p-4 text-ink shadow-2xl md:bottom-6 md:left-0">
              <QRCodeSVG
                value="https://menuqr.app/r/sample"
                size={156}
                level="M"
                fgColor="#12261e"
                className="h-auto w-full"
              />
              <p className="mt-3 text-sm font-semibold leading-snug">{t("scanToSee")}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16 md:py-24">
        <h2 className="font-display text-3xl md:text-4xl">{t("howTitle")}</h2>
        <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-8">
          {steps.map(({ icon: Icon, title, body }) => (
            <div key={title}>
              <span className="flex size-14 items-center justify-center rounded-full bg-turmeric-soft text-ink">
                <Icon size={26} aria-hidden="true" />
              </span>
              <h3 className="mt-5 font-display text-xl">{title}</h3>
              <p className="mt-2 max-w-sm text-muted">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-leaf-soft">
        <div className="mx-auto max-w-6xl px-5 py-14 md:py-20">
          <h2 className="font-display text-3xl md:text-4xl">{t("featuresTitle")}</h2>
          <ul className="mt-8 grid gap-x-10 gap-y-4 sm:grid-cols-2">
            {features.map((f) => (
              <li key={f} className="flex items-center gap-3 text-lg">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-turmeric">
                  <Check size={16} strokeWidth={3} aria-hidden="true" />
                </span>
                {f}
              </li>
            ))}
          </ul>
          <Link href="/register" className={buttonClass("primary", "mt-10 h-12 px-7")}>
            {t("registerCta")}
          </Link>
        </div>
      </section>

      <footer className="mx-auto max-w-6xl px-5 py-8 text-sm text-muted">
        © {t("footerNote")}
      </footer>
    </div>
  );
}
