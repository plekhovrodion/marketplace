"use client";

import { useSearchParams } from "next/navigation";
import { catName, filtersFromParams } from "@/lib/catalog";
import { useTitle } from "@/lib/useTitle";
import { Catalog } from "./Catalog";

/** старые ссылки ?cat=… превращаем в запрос с названием направления */
const withQ = <T extends { q?: string; cat?: string }>(f: T): T => (f.cat ? { ...f, q: f.q ?? catName(f.cat), cat: undefined } : f);

export function CatalogFromUrl() {
  const sp = useSearchParams();
  const f = withQ(filtersFromParams(new URLSearchParams(sp.toString())));
  useTitle(f.q ? `${f.q} — кружки в Москве` : undefined);
  return <Catalog initial={{ ...f, lat: undefined, lng: undefined }} />;
}
