"use client";
// Старые адреса прототипа (/kruzhki/?…, /kruzhok/?id=…) → новые ЧПУ.
// На статичном хостинге нет 301 — переадресуем в браузере; на проде это делает сервер (карта 301 в docs/seo.md).
import { useEffect } from "react";
import { loadData } from "@/lib/api";
import { BASE, catalogHref, orgHref } from "@/lib/base";
import { filtersFromParams, filtersToUrl } from "@/lib/catalog";

export function Redirect({ to }: { to: "catalog" | "club" | "book" | "done" }) {
  useEffect(() => {
    const sp = new URLSearchParams(location.search);
    const go = (path: string) => location.replace(`${BASE}${path}`);
    if (to === "catalog") return go(filtersToUrl(filtersFromParams(sp)));
    if (to === "book") return go(`/zapis/${location.search}`);
    if (to === "done") return go(`/zapis/gotovo/${location.search}`);
    loadData()
      .then((d) => {
        const c = d.getClub(sp.get("id") ?? "");
        go(c ? orgHref(c.slug) : catalogHref());
      })
      .catch(() => go(catalogHref()));
  }, [to]);
  return <main className="wrap page-loading" aria-busy="true" />;
}
