"use client";
// Результаты внутреннего поиска живут на главной: /?query=… (по ТЗ). Главная собрана заранее,
// поэтому выдачу под запрос показываем уже в браузере, а без запроса — обычную главную.
import { useEffect, useState, type ReactNode } from "react";
import { Catalog } from "./Catalog";

export function HomeSearch({ children }: { children: ReactNode }) {
  const [query, setQuery] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setQuery(new URLSearchParams(location.search).get("query"));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  useEffect(() => {
    if (!query) return;
    document.title = `Кружки по запросу «${query}» — Учи.ру`;
    // выдача поиска не индексируется
    const m = document.createElement("meta");
    m.name = "robots";
    m.content = "noindex, follow";
    document.head.appendChild(m);
    return () => m.remove();
  }, [query]);
  if (query) return <Catalog initial={{}} searchMode />;
  return <>{children}</>;
}
