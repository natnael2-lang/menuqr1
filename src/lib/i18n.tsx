"use client";

import { useEffect, useSyncExternalStore } from "react";
import { am, en, type Key } from "./dictionary";
import { pick as pickText } from "./format";
import type { Lang } from "./types";

const STORAGE_KEY = "menuqr-lang";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function getSnapshot(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "am" || saved === "en") return saved;
  } catch {
    /* storage can be unavailable */
  }
  return navigator.language?.toLowerCase().startsWith("am") ? "am" : "en";
}

function getServerSnapshot(): Lang {
  return "en";
}

export function setLang(lang: Lang) {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* ignore */
  }
  listeners.forEach((fn) => fn());
}

export function useLang(): Lang {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useT() {
  const lang = useLang();
  const dict = lang === "am" ? am : en;
  const t = (key: Key, vars?: Record<string, string | number>) => {
    let s: string = dict[key];
    if (vars) {
      for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
    }
    return s;
  };
  return {
    lang,
    t,
    /** Choose English or Amharic content for the current language, falling back to whichever exists. */
    pick: (english?: string, amharic?: string) => pickText(lang, english, amharic),
  };
}

/** Keeps <html lang> in sync so screen readers and fonts pick the right language. */
export function LangSync() {
  const lang = useLang();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return null;
}
