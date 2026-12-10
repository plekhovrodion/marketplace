/** Префикс сайта: на GitHub Pages сайт живёт в подпапке (/имя-репозитория). */
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const asset = (p: string) => `${BASE}${p}`;

/** Ссылки на кружок: статичный сайт не может собрать 6 тысяч страниц, поэтому id — в адресе. */
export const clubHref = (id: string) => `/kruzhok/?id=${id}`;
export const bookHref = (id: string, tab?: "lead") => `/kruzhok/zapis/?id=${id}${tab ? `&tab=${tab}` : ""}`;
export const doneHref = (id: string) => `/kruzhok/zapis/gotovo/?id=${id}`;
