import { normalizeMetro } from "./metroStations";
import directions from "../../data/directions.json";
import { asset } from "./base";
// Общие типы и справочники — используются и на сервере, и в браузере.

export type Club = {
  id: string;
  slug: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  cats: string[];
  hours: string | null;
  /** Дата подтверждения организацией в формате YYYY-MM-DD. */
  confirmedAt?: string;
  phone: string | null;
  site: string | null;
  vk: string | null;
  max?: string | null;
  email?: string | null;
  rutube?: string | null;
  tg: string | null;
  wa: string | null;
  ageMin: number;
  ageMax: number;
  /** цена одного занятия, ₽ */
  price: number;
  /** Free trial, also used by the catalog filter. */
  trial: boolean;
  /** Only set for paid trials. */
  trialPrice?: number;
  /** Оценка из выгрузки 2ГИС */
  rating: number | null;
  reviews: number | null;
  online: boolean;
  photoSet: string;
  keywords?: string[];
  individual?: boolean;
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

/** Точка на карте: [id, lat, lng, фото]. */
export type MapPoint = [string, number, number, string, string?];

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
  /** Ближайшие станции метро, несколько значений объединяются через «или». */
  metro?: string[];
  sort?: "near" | "rating" | "price" | "expensive";
  lat?: number;
  lng?: number;
};

export type Category = { slug: string; name: string; /** иллюстрация для плитки на главной */ ill?: string; words: string };

// порядок плиток «Направления» на главной — как в макете
export const CATEGORIES: Category[] = [
  { slug: "sport", name: "Спорт", ill: "sport", words: "спорт секция физкультура" },
  { slug: "tvorchestvo", name: "Творчество", ill: "tvorchestvo", words: "творчество художественное" },
  { slug: "tantsy", name: "Танцы", ill: "tantsy", words: "танцы танец хореография" },
  { slug: "razvitie", name: "Центры развития", ill: "razvitie", words: "развитие развивающий" },
  { slug: "dosug", name: "Досуг и развлечения", ill: "dosug", words: "досуг развлечения праздник" },
  { slug: "inostrannye-yazyki", name: "Иностранные языки", ill: "inostrannye-yazyki", words: "язык языки иностранные" },
  { slug: "muzyka", name: "Музыка", ill: "muzyka", words: "музыка музыкальная" },
  { slug: "intellektualnoe-razvitie", name: "Интеллектуальное развитие", ill: "intellektualnoe-razvitie", words: "интеллект интеллектуальное развитие" },
  { slug: "futbol", name: "Футбол", words: "футбол мини-футбол" },
  { slug: "robototekhnika", name: "Робототехника", words: "робот робототехника лего lego arduino" },
  { slug: "programmirovanie", name: "Программирование", words: "программирование it айти компьютер" },
  { slug: "shakhmaty", name: "Шахматы", words: "шахматы шахматная chess" },
  { slug: "teatr", name: "Театр", words: "театр актёр актер актерское сцена" },
  { slug: "plavanie", name: "Плавание", words: "плавание бассейн" },
  { slug: "edinoborstva", name: "Единоборства", words: "единоборства боевые искусства" },
  { slug: "gimnastika", name: "Гимнастика", words: "гимнастика гимнастике" },
  { slug: "tennis", name: "Теннис", words: "теннис" },
  { slug: "khokkey", name: "Хоккей", words: "хоккей хоккея hockey" },
  ...directions,
];

/** Подкатегории спорта: «Спорт» на главной включает их все. */
export const SPORT_GROUP = ["sport", "futbol", "plavanie", "edinoborstva", "gimnastika", "tennis", "khokkey",
  ...directions.filter(d => d.parent === "sport" || d.parent === "edinoborstva").map(d => d.slug),
];

export const specialties = new Map(directions.map(d => [d.slug, d]));
export const catName = (slug: string) => slug === "basketbol-voleybol" ? "Баскетбол и волейбол" : CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;

export const CITY = { name: "Москва", prep: "в Москве", lat: 55.7558, lng: 37.6173 };

export const photoUrl = (file: string) => file.startsWith("data:image/") || file.startsWith(asset("/admin/")) ? file : asset(`/photos/${file}`);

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
    metro: normalizeMetro(p.getAll("metro").flatMap(s => s.split(","))),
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
  const metro = normalizeMetro(f.metro ?? []);
  if (metro) p.set("metro", metro.join(","));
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
