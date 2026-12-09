/** Префикс сайта: на GitHub Pages сайт живёт в подпапке (/имя-репозитория). */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const asset = (p: string) => `${BASE}${p}`;

/** Абсолютный адрес сайта — для canonical, sitemap, Open Graph и разметки. */
export const ORIGIN = (process.env.NEXT_PUBLIC_SITE_ORIGIN ?? "https://plekhovrodion.github.io").replace(/\/$/, "");
export const abs = (path: string) => `${ORIGIN}${BASE}${path}`;

/**
 * Индексировать ли сайт. Прототип на GitHub Pages — тестовая среда: по ТЗ она закрыта от индекса,
 * поэтому правила index/noindex по типам страниц считаются, но наружу уходит noindex.
 * На проде — NEXT_PUBLIC_INDEX=1.
 */
export const INDEX = process.env.NEXT_PUBLIC_INDEX === "1";

export const CITY_SLUG = "moscow";

/** Страница кружка: /catalog/orgs/{slug}/ */
export const orgHref = (slug: string) => `/catalog/orgs/${slug}/`;
/** Каталог: город → категория → возраст → страница; первая страница — без /page/1/. */
export function catalogHref(cat?: string, band?: string, page = 1) {
  let p = `/catalog/${CITY_SLUG}/`;
  if (cat) p += `${cat}/`;
  if (cat && band) p += `${band}/`;
  if (page > 1) p += `page/${page}/`;
  return p;
}
/** Запись и вопрос клубу — служебные страницы, закрыты от индекса, поэтому id в параметре. */
export const bookHref = (id: string, tab?: "lead") => `/zapis/?id=${id}${tab ? `&tab=${tab}` : ""}`;
export const doneHref = (id: string) => `/zapis/gotovo/?id=${id}`;

/** Запрос внутреннего поиска: нижний регистр, без спецсимволов, одиночные пробелы. */
export const normQuery = (q: string) =>
  q
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^a-zа-я0-9\s-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
export const searchHref = (q: string) => `/?query=${encodeURIComponent(normQuery(q))}`;
