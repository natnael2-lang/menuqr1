"use client";

import { LogOut, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { LangToggle } from "@/components/LangToggle";
import { Logo } from "@/components/Logo";
import { Notice, Splash } from "@/components/Notice";
import { IconButton } from "@/components/ui";
import { logout, useAuth } from "@/lib/auth-context";
import { useT } from "@/lib/i18n";

const tabs = [
  { href: "/admin", key: "navRestaurants" },
  { href: "/admin/library", key: "navLibrary" },
] as const;

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user, isAdmin, loading } = useAuth();
  const { t } = useT();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);

  if (loading || !user) return <Splash />;
  if (!isAdmin) {
    return (
      <Notice
        icon={<ShieldAlert size={28} aria-hidden="true" />}
        title={t("notAdminTitle")}
        body={t("notAdminBody")}
      />
    );
  }

  return (
    <div className="min-h-screen">
      <header className="bg-ink text-paper">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-3">
          <Logo href="/admin" light />
          <div className="flex items-center gap-1.5">
            <LangToggle tone="dark" />
            <IconButton
              label={t("logout")}
              onClick={() => logout()}
              className="text-paper/80 hover:bg-paper/10 hover:text-paper"
            >
              <LogOut size={19} />
            </IconButton>
          </div>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-6 px-5">
          {tabs.map((tab) => {
            const active = pathname === tab.href;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`border-b-[3px] py-3 text-[15px] font-semibold transition-colors ${
                  active ? "border-turmeric text-paper" : "border-transparent text-paper/60 hover:text-paper"
                }`}
              >
                {t(tab.key)}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-8">{children}</main>
    </div>
  );
}
