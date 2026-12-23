import { metroForClub } from "./metro";
import clubsJson from "../../data/clubs.json";
import setsJson from "../../data/photo-sets.json";
import { details } from "./mock";
import { CATEGORIES, SPORT_GROUP, km, travel, type Club, type ClubItem, type Filters, type MapPoint } from "./catalog";

const CLUBS = clubsJson as Club[];
const SETS = setsJson as Record<string, string[]>;
const BY_ID = new Map(CLUBS.map((c) => [c.id, c]));
const BY_SLUG = new Map(CLUBS.map((c) => [c.slug, c]));

export const getClub = (id: string) => BY_ID.get(id) ?? null;
export const getClubBySlug = (slug: string) => BY_SLUG.get(slug) ?? null;
export const allClubs = () => CLUBS;
export const photosOf = (c: Club) => c.photos ?? SETS[c.photoSet] ?? [];

// Дополняем короткие галереи снимками из того же набора, затем из того же направления.
const pools = new Map<string, Set<string>>();
for (const c of CLUBS) {
  const category = c.cats[0];
  if (!pools.has(category)) pools.set(category, new Set());
  for (const file of c.photos ?? []) pools.get(category)!.add(file);
}
export function galleryFor(c: Club) {
  const photos = photosOf(c);
  if (c.slug === "brick-star-lego") return [1, 2, 3, 4, 5].map(i => `brick-${i}.webp`).concat(photos);
  if (photos.length >= 6) return photos;
  const result = new Set(photos);
  for (const pool of [SETS[c.photoSet], pools.get(c.cats[0])]) {
    for (const file of pool ?? []) {
      result.add(file);
      if (result.size >= 6) return [...result];
    }
  }
  return [...result];
}

const norm = (s: string) => s.toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-я0-9]+/g, " ").trim();
const categories = new Map(CATEGORIES.map(c => [c.slug, c]));
const tokens = (s: string) => norm(s).split(" ").filter(w => w.length > 1);
const prefixMatch = (hay: string[], words: string[]) => words.every(w => hay.some(x => x.startsWith(w)));

// поисковая строка кружка: название, адрес, направления и их синонимы
const HAY = new Map(
  CLUBS.map((c) => [
    c.id,
    tokens([c.name, c.address, ...c.cats.map((s) => { const k = categories.get(s); return k ? `${k.name} ${k.words}` : s; })].join(" ")),
  ]),
);

export function countByCat(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const c of CLUBS) for (const s of c.cats) out[s] = (out[s] ?? 0) + 1;
  out.sport = CLUBS.filter((c) => c.cats.some((s) => SPORT_GROUP.includes(s))).length;
  return out;
}

// у кого есть индивидуальные занятия — считаем один раз из мок-деталей
let INDIVIDUAL: Set<string> | null = null;
const individual = (c: Club) => c.individual ?? (INDIVIDUAL ??= new Set(CLUBS.filter((x) => details(x).format.includes("индивидуально")).map((x) => x.id))).has(c.id);

function matches(c: Club, f: Filters, words: string[], from: { lat: number; lng: number } | null) {
  if (f.cat) {
    const group = f.cat === "sport" ? SPORT_GROUP
      : f.cat === "basketbol-voleybol" ? ["basketbol", "voleybol"] : [f.cat];
    if (!c.cats.some((s) => group.includes(s))) return false;
  }
  if (f.metro?.length && !f.metro.includes(metroForClub(c.id)?.name ?? "")) return false;
  if (f.ageFrom != null && c.ageMax && c.ageMax < f.ageFrom) return false;
  if (f.ageTo != null && c.ageMin > f.ageTo) return false;
  if (f.priceMax != null && (!c.price || c.price > f.priceMax)) return false;
  if (f.trial && !c.trial) return false;
  if (f.rating != null && (c.rating == null || c.rating < f.rating)) return false;
  if (f.fmt?.includes("online") && !c.online) return false;
  if (f.fmt?.includes("individual") && !individual(c)) return false;
  if (f.walk != null && from && travel(km(from, c)).walk > f.walk) return false;
  if (words.length) {
    const h = HAY.get(c.id) ?? tokens([c.name,c.address,...(c.keywords ?? []),...c.cats.map(s=>categories.get(s)?.words)].join(" "));
    // слово засчитывается и по началу: «робот» найдёт «робототехника»
    if (!prefixMatch(h, words)) return false;
  }
  return true;
}

export function toItem(c: Club, from?: { lat: number; lng: number } | null): ClubItem {
  const d = from ? km(from, c) : null;
  const t = d != null ? travel(d) : null;
  return {
    id: c.id, slug: c.slug, name: c.name, address: c.address, lat: c.lat, lng: c.lng, cats: c.cats,
    ageMin: c.ageMin, ageMax: c.ageMax, price: c.price, trial: c.trial, rating: c.rating,
    photos: photosOf(c).slice(0, 4),
    km: d, walk: t?.walk ?? null, car: t?.car ?? null,
  };
}

/** запрос, совпадающий с названием направления («Футбол», «Спорт»), ищет по направлению целиком */
const catByQuery = (q: string) => {
  const exact = CATEGORIES.find(c => norm(c.name) === q);
  if (exact) return exact.slug;
  if (q === "баскетбол и волейбол") return "basketbol-voleybol";
  const aliases = CATEGORIES.filter(c => c.words.split(" ").includes(q));
  return aliases.length === 1 ? aliases[0].slug : undefined;
};

function parseQuery(q = "") {
  const raw = norm(q);
  const exact = catByQuery(raw);
  if (exact) return { category: exact, words: tokens(raw) };
  const clean = raw.replace(/(?:^| )(?:для детей|детский|детская|детские|секция|секции|кружок|занятия|по)(?= |$)/g, " ").trim().replace(/ +/g, " ");
  const text = clean || raw;
  return { category: catByQuery(text), words: tokens(text) };
}

function byRating(a: Club, b: Club) {
  return (b.rating ?? 0) - (a.rating ?? 0) || (b.reviews ?? 0) - (a.reviews ?? 0);
}

export function search(f: Filters, offset = 0, limit = 24, local:Club[] = []) {
  const { category, words } = parseQuery(f.q);
  const terms = category ? [] : words;
  if (category) f = { ...f, cat: category, q: undefined };
  const from = f.lat != null && f.lng != null ? { lat: f.lat, lng: f.lng } : null;
  let list = local.concat(CLUBS).filter((c) => matches(c, f, terms, from));
  const dist = from ? new Map(list.map((c) => [c.id, km(from, c)])) : null;
  const sort = f.sort ?? (from ? "near" : "rating");
  if (sort === "near" && dist) list = list.sort((a, b) => dist.get(a.id)! - dist.get(b.id)!);
  else if (sort === "price") list = list.sort((a, b) => a.price - b.price);
  else if (sort === "expensive") list = list.sort((a, b) => b.price - a.price);
  else list.sort(byRating);
  if (!f.sort && !from && local.length) list.sort((a,b)=>Number(local.includes(b))-Number(local.includes(a)));
  const points: MapPoint[] = list.map((c) => [c.id, c.lat, c.lng, photosOf(c)[0] ?? "", c.name]);
  return { total: list.length, items: list.slice(offset, offset + limit).map((c) => toItem(c, from)), points };
}

/** Похожие: то же главное направление, ближе всего к этому кружку. */
export function similar(c: Club, n = 4) {
  const main = c.cats[0];
  return CLUBS.filter((x) => x.id !== c.id && x.cats[0] === main)
    .map((x) => [x, km(c, x)] as const)
    .sort((a, b) => a[1] - b[1])
    .slice(0, n)
    .map(([x]) => x);
}

/** Подборка кружков разных направлений на главной. */
export function featuredClubs(from: { lat: number; lng: number } | null, n = 4) {
  const pool = CLUBS.filter((c) => c.rating != null && c.rating >= 4.7 && (!from || km(from, c) < 4)).sort(byRating);
  const seen = new Set<string>();
  const out: Club[] = [];
  for (const c of pool) {
    if (seen.has(c.cats[0]) || !photosOf(c).length) continue;
    seen.add(c.cats[0]);
    out.push(c);
    if (out.length === n) return out;
  }
  // разных направлений не хватило — добавляем остальные
  for (const c of pool) {
    if (out.length === n) break;
    if (!out.includes(c) && photosOf(c).length) out.push(c);
  }
  return out;
}

/** Точки для карты-превью на главной: по одной-две на район, с разными фото. */
export function previewPoints(n = 400): MapPoint[] {
  const step = Math.max(1, Math.floor(CLUBS.length / n));
  return CLUBS.filter((_, i) => i % step === 0).map((c) => [c.id, c.lat, c.lng, photosOf(c)[0] ?? "", c.name]);
}

/** Точки в радиусе r км от адреса — для карты-превью, когда адрес указан. */
export function nearPoints(from: { lat: number; lng: number }, r = 3): MapPoint[] {
  return CLUBS.filter((c) => km(from, c) <= r).map((c) => [c.id, c.lat, c.lng, photosOf(c)[0] ?? "", c.name]);
}

/** Подсказки поиска: направления и кружки по названию. Пустой запрос — популярные направления. */
const POPULAR_CATS = ["futbol", "tantsy", "tvorchestvo", "robototekhnika", "programmirovanie", "shakhmaty"];
export function suggest(q: string, local:Club[] = [], directions = false) {
  const counts = countByCat();
  const cat = (slug: string) => ({ slug, name: CATEGORIES.find((c) => c.slug === slug)!.name, count: counts[slug] ?? 0 });
  const s = norm(q.trim());
  if (s.length < 2) return { cats: directions ? CATEGORIES.filter(c => c.ill).map(c => cat(c.slug)) : POPULAR_CATS.map(cat), clubs: [] };
  const { category, words } = parseQuery(s);
  const cats = CATEGORIES.filter(c => counts[c.slug] && (category
    ? c.slug === category
    : prefixMatch(tokens(`${c.name} ${c.words}`), words)))
    .slice(0, 3)
    .map((c) => cat(c.slug));
  const byName = local.concat(CLUBS).filter((c) => {
    return (!category || c.cats.includes(category)) && prefixMatch(tokens(c.name), words);
  })
    .sort(byRating)
    .slice(0, 4)
    .map((c) => ({ id: c.id, slug: c.slug, name: c.name, address: c.address, photo: photosOf(c)[0] ?? "" }));
  return { cats, clubs: byName };
}
