import type { ReactNode } from "react";
import { LangToggle } from "./LangToggle";
import { Logo } from "./Logo";

export function AuthShell({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5">
        <Logo />
        <LangToggle />
      </header>
      <main className="flex flex-1 items-start justify-center px-5 pb-16 pt-4 sm:pt-10">
        <div
          className={`w-full rounded-3xl bg-white p-6 shadow-[0_1px_0_rgb(18_38_30/0.06),0_24px_48px_-32px_rgb(18_38_30/0.35)] sm:p-9 ${
            wide ? "max-w-2xl" : "max-w-md"
          }`}
        >
          {children}
        </div>
      </main>
    </div>
  );
}
