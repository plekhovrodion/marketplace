import { asset, catalogHref, searchHref } from "./base";
// Общие типы и справочники — используются и на сервере, и в браузере.

export type Club = {
  id: string;
  /** ЧПУ страницы: /catalog/orgs/{slug}/ (scripts/add-slugs.py) */
  slug: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  cats: string[];
  hours: string | null;
  phone: string | null;
  site: string | null;
  vk: string | null;
  tg: string | null;
  wa: string | null;
  ageMin: number;
  ageMax: number;
  /** цена одного занятия, ₽ */
  price: number;
  trial: boolean;
  /** оценка Учи.ру */
  rating: number;
  online: boolean;
  photoSet: string;
  /** фото галереи, первое — на метке карты (scripts/assign-photos.py) */
  photos?: string[];
};

/** Кружок в списке: без контактов, но с фото и временем в пути. */
export type ClubItem = Pick<Club, "id" | "slug" | "name" | "address" | "lat" | "lng" | "cats" | "ageMin" | "ageMax" | "price" | "trial" | "rating"> & {
  photos: string[];
  km: number | null;
  walk: number | null;
  car: number | null;
};

/** Точка на карте: [id, lat, lng, фото, slug]. */
export type MapPoint = [string, number, number, string, string];

export const FMTS = ["group", "individual", "offline", "online"] as const;
export type Fmt = (typeof FMTS)[number];
export const FMT_NAME: Record<Fmt, string> = { group: "В группах", individual: "Индивидуально", offline: "Очно", online: "Онлайн" };
/** Формат — два независимых выбора: «в группах / индивидуально» и «очно / онлайн». */
export const FMT_PAIRS: [Fmt, Fmt][] = [["group", "individual"], ["offline", "online"]];
/** Выбрать или снять формат: из каждой пары остаётся не больше одного. */
export function toggleFmt(cur: Fmt[] | undefined, k: Fmt): Fmt[] | undefined {
  const pair = FMT_PAIRS.find((p) => p.includes(k))!;
  const next = cur?.includes(k) ? cur.filter((x) => x !== k) : [...(cur ?? []).filter((x) => !pair.includes(x)), k];
  return next.length ? FMTS.filter((x) => next.includes(x)) : undefined;
}

export type Filters = {
  q?: string;
  cat?: string;
  /** возраст ребёнка «от–до» (пересечение с возрастом кружка) */
  ageFrom?: number;
  ageTo?: number;
  priceMax?: number;
  trial?: boolean;
  rating?: number;
  fmt?: Fmt[];
  /** не дальше N минут пешком от адреса */
  walk?: number;
  sort?: "near" | "rating" | "price" | "expensive";
  lat?: number;
  lng?: number;
};

export type Category = { slug: string; name: string; /** иллюстрация для плитки на главной */ ill?: string; words: string };

// порядок плиток «Направления» на главной — как в макете
export const CATEGORIES: Category[] = [
  { slug: "sport", name: "Спорт", ill: "sport", words: "спорт секция физкультура" },
  { slug: "tvorchestvo", name: "Творчество", ill: "tvorchestvo", words: "творчество рисование изо живопись лепка керамика рукоделие арт художественн" },
  { slug: "tantsy", name: "Танцы", ill: "tantsy", words: "танцы танец хореограф балет хип-хоп брейк" },
  { slug: "razvitie", name: "Центры развития", ill: "razvitie", words: "развитие развивающ подготовка к школе" },
  { slug: "dosug", name: "Досуг и развлечения", ill: "dosug", words: "досуг развлечения праздник" },
  { slug: "inostrannye-yazyki", name: "Иностранные языки", ill: "inostrannye-yazyki", words: "английский язык языки немецкий китайский english" },
  { slug: "muzyka", name: "Музыка", ill: "muzyka", words: "музыка вокал пение фортепиано гитара барабан музыкальн" },
  { slug: "intellektualnoe-razvitie", name: "Интеллектуальное развитие", ill: "intellektualnoe-razvitie", words: "интеллект ментальная арифметика скорочтение логика математика" },
  { slug: "futbol", name: "Футбол", words: "футбол мини-футбол" },
  { slug: "robototekhnika", name: "Робототехника", words: "робот робототехника лего lego конструир arduino инженер" },
  { slug: "programmirovanie", name: "Программирование", words: "программирование python питон it айти компьютер scratch разработка игр" },
  { slug: "shakhmaty", name: "Шахматы", words: "шахматы шашки" },
  { slug: "teatr", name: "Театр", words: "театр актёр актер актерское сцена" },
  { slug: "plavanie", name: "Плавание", words: "плавание бассейн" },
  { slug: "edinoborstva", name: "Единоборства", words: "единоборства карате дзюдо бокс самбо тхэквондо борьба айкидо" },
  { slug: "gimnastika", name: "Гимнастика и акробатика", words: "гимнастика акробатика растяжка стретчинг" },
  { slug: "tennis", name: "Теннис", words: "теннис" },
  { slug: "basketbol-voleybol", name: "Баскетбол и волейбол", words: "баскетбол волейбол" },
  { slug: "khokkey", name: "Хоккей и фигурное катание", words: "хоккей фигурное катание коньки" },
];

/** Подкатегории спорта: «Спорт» на главной включает их все. */
export const SPORT_GROUP = ["sport", "futbol", "plavanie", "edinoborstva", "gimnastika", "tennis", "khokkey", "basketbol-voleybol"];

export const catName = (slug: string) => CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;

/** Возрастные посадочные «категория + возраст»: диапазоны, по которым ищут родители. */
export const AGE_BANDS = [
  { slug: "3-4-goda", from: 3, to: 4, label: "3–4 года", of: "3–4 лет" },
  { slug: "5-6-let", from: 5, to: 6, label: "5–6 лет", of: "5–6 лет" },
  { slug: "7-10-let", from: 7, to: 10, label: "7–10 лет", of: "7–10 лет" },
  { slug: "11-14-let", from: 11, to: 14, label: "11–14 лет", of: "11–14 лет" },
] as const;
export type AgeBand = (typeof AGE_BANDS)[number];
/** Для каких направлений есть возрастные страницы: узкие направления, по ним ищут с возрастом. Широкие «Спорт», «Развитие», «Досуг» — без. */
export const BAND_CATS = CATEGORIES.map((c) => c.slug).filter((s) => !["sport", "razvitie", "dosug"].includes(s));
export const bandOf = (f: { ageFrom?: number; ageTo?: number }) => AGE_BANDS.find((b) => b.from === f.ageFrom && b.to === f.ageTo);

const normName = (s: string) => s.toLowerCase().replace(/ё/g, "е").trim();
/** запрос, совпадающий с названием направления («Футбол»), — это направление, а не поиск */
export const catByName = (q?: string) => (q ? CATEGORIES.find((k) => normName(k.name) === normName(q))?.slug : undefined);

/**
 * Адрес страницы по фильтрам: направление и возраст — сегменты пути (/catalog/moscow/futbol/7-10-let/),
 * остальное — параметры (цена, рейтинг, сортировка не создают отдельных страниц).
 * Поисковый запрос — /?query=…; фильтры поверх поиска остаются параметрами.
 */
export function filtersToUrl(f: Filters): string {
  const qcat = catByName(f.q);
  const cat = f.cat ?? qcat;
  const q = qcat ? undefined : f.q;
  if (q) {
    const rest = filtersToParams({ ...f, q: undefined }).toString();
    return `${searchHref(q)}${rest ? `&${rest}` : ""}`;
  }
  const band = cat && BAND_CATS.includes(cat) ? bandOf(f) : undefined;
  const rest = filtersToParams({ ...f, q: undefined, cat: undefined, ...(band ? { ageFrom: undefined, ageTo: undefined } : {}) }).toString();
  return `${catalogHref(cat, band?.slug)}${rest ? `?${rest}` : ""}`;
}

export const CITY = { name: "Москва", prep: "в Москве", lat: 55.7558, lng: 37.6173 };

/** Фото на страницах — WebP (в 2–3 раза легче); JPG-оригиналы остаются для превью в соцсетях. */
export const photoUrl = (file: string) => asset(`/photos/${file.replace(/\.jpe?g$/i, ".webp")}`);

/** Фильтры ↔ строка запроса */
export function filtersFromParams(p: URLSearchParams): Filters {
  const num = (k: string) => {
    const v = p.get(k);
    if (v == null || v === "") return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
  };
  const sort = p.get("sort");
  const fmt = p.get("fmt");
  return {
    q: (p.get("query") ?? p.get("q"))?.trim() || undefined,
    cat: p.get("cat") || undefined,
    ageFrom: num("ageFrom"),
    ageTo: num("ageTo"),
    priceMax: num("priceMax"),
    trial: p.get("trial") === "1" || undefined,
    rating: num("rating"),
    fmt: (fmt ?? "").split(",").reduce<Fmt[] | undefined>((acc, x) => ((FMTS as readonly string[]).includes(x) && !acc?.includes(x as Fmt) ? toggleFmt(acc, x as Fmt) : acc), undefined),
    walk: num("walk"),
    sort: sort === "near" || sort === "rating" || sort === "price" || sort === "expensive" ? sort : undefined,
    lat: num("lat"),
    lng: num("lng"),
  };
}

export function filtersToParams(f: Filters, withPoint = false): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.cat) p.set("cat", f.cat);
  if (f.ageFrom != null) p.set("ageFrom", String(f.ageFrom));
  if (f.ageTo != null) p.set("ageTo", String(f.ageTo));
  if (f.priceMax != null) p.set("priceMax", String(f.priceMax));
  if (f.trial) p.set("trial", "1");
  if (f.rating != null) p.set("rating", String(f.rating));
  if (f.fmt?.length) p.set("fmt", f.fmt.join(","));
  if (f.walk != null) p.set("walk", String(f.walk));
  if (f.sort) p.set("sort", f.sort);
  if (withPoint && f.lat != null && f.lng != null) {
    p.set("lat", f.lat.toFixed(5));
    p.set("lng", f.lng.toFixed(5));
  }
  return p;
}

export function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/**
 * Время в пути «по-умному, но приблизительно»: расстояние по прямой × коэффициент извилистости дорог.
 * Пешком 4,5 км/ч, на машине 22 км/ч по городу + 4 минуты на парковку.
 */
export function travel(distKm: number) {
  const walk = Math.max(1, Math.round(((distKm * 1.3) / 4.5) * 60));
  const car = Math.max(3, Math.round(((distKm * 1.4) / 22) * 60 + 4));
  return { walk, car };
}
