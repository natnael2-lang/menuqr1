"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function usePoll<T>(url: string, ms = 30_000) {
  const [data, setData] = useState<T | null>(null);
  const alive = useRef(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch(url, { cache: "no-store" });
      if (!alive.current) return;
      if (res.ok) setData((await res.json()) as T);
      else setData((prev) => prev ?? ({ rows: [] } as T));
    } catch {
      if (alive.current) setData((prev) => prev ?? ({ rows: [] } as T));
    }
  }, [url]);

  useEffect(() => {
    alive.current = true;
    void load();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, ms);
    const onVisible = () => {
      if (!document.hidden) void load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive.current = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load, ms]);

  return { data, reload: load };
}