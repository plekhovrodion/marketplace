/** Префикс сайта: на GitHub Pages сайт живёт в подпапке (/имя-репозитория). */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const asset = (p: string) => `${BASE}${p}`;

export const CATALOG_PATH = "/catalog/";
export const clubHref = (slug: string) => slug.startsWith("local-") ? "/club/?id=" + encodeURIComponent(slug) : `/catalog/orgs/${slug}/`;

export function normalizeQuery(value: string) {
  return value.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\s+/g, " ").trim();
}

export function catalogHref(params = new URLSearchParams()) {
  const rest = new URLSearchParams(params);
  const query = normalizeQuery(rest.get("query") ?? rest.get("q") ?? "");
  rest.delete("q");
  rest.delete("query");
  if (rest.get("page") === "1") rest.delete("page");
  if (query) {
    return `/?${new URLSearchParams([["query", query], ...rest])}`;
  }
  return rest.size ? `${CATALOG_PATH}?${rest}` : CATALOG_PATH;
}

export const searchHref = (query: string) => catalogHref(new URLSearchParams({ query }));
export const bookHref = (id: string, kind: "lead" | "trial" = "lead") =>
  `/kruzhok/${kind === "lead" ? "zayavka" : "zapis"}/?id=${encodeURIComponent(id)}`;
export const doneHref = (id: string) => `/kruzhok/zapis/gotovo/?id=${id}`;
