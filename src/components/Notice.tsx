"use client";

import type { ReactNode } from "react";
import { LangToggle } from "./LangToggle";
import { Logo } from "./Logo";
import { Button } from "./ui";
import { logout } from "@/lib/auth-context";
import { useT } from "@/lib/i18n";

export function Splash() {
  const { t } = useT();
  return (
    <div className="flex min-h-screen items-center justify-center text-muted">{t("loading")}</div>
  );
}

export function Notice({
  icon,
  title,
  body,
}: {
  icon: ReactNode;
  title: string;
  body: string;
}) {
  const { t } = useT();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <LangToggle />
      </header>
      <main className="flex flex-1 items-center justify-center px-5 pb-24">
        <div className="max-w-md text-center">
          <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-turmeric-soft text-ink">
            {icon}
          </span>
          <h1 className="mt-6 font-display text-3xl">{title}</h1>
          <p className="mt-3 text-muted">{body}</p>
          <Button variant="outline" className="mt-8" onClick={() => logout()}>
            {t("logout")}
          </Button>
        </div>
      </main>
    </div>
  );
}
