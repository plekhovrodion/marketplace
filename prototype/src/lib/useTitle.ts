"use client";

import { useEffect } from "react";

/** Заголовок вкладки для страниц, которые собираются в браузере. */
export function useTitle(t?: string) {
  useEffect(() => {
    if (t) document.title = `${t} — Учи.ру`;
  }, [t]);
}
