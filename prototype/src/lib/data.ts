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

const norm = (s: string) => s.toLowerCase().replace(/ё/g, "е");

// поисковая строка кружка: название, адрес, направления и их синонимы
const HAY = new Map(
  CLUBS.map((c) => [
    c.id,
    norm([c.name, c.address, ...c.cats.map((s) => { const k = CATEGORIES.find((x) => x.slug === s); return k ? `${k.name} ${k.words}` : s; })].join(" ")),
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
const individual = (c: Club) => (INDIVIDUAL ??= new Set(CLUBS.filter((x) => details(x).format.includes("индивидуально")).map((x) => x.id))).has(c.id);

function matches(c: Club, f: Filters, words: string[], from: { lat: number; lng: number } | null) {
  if (f.cat) {
    const group = f.cat === "sport" ? SPORT_GROUP : [f.cat];
    if (!c.cats.some((s) => group.includes(s))) return false;
  }
  if (f.ageFrom != null && c.ageMax < f.ageFrom) return false;
  if (f.ageTo != null && c.ageMin > f.ageTo) return false;
  if (f.priceMax != null && c.price > f.priceMax) return false;
  if (f.trial && !c.trial) return false;
  if (f.rating != null && c.rating < f.rating) return false;
  if (f.fmt?.includes("online") && !c.online) return false;
  if (f.fmt?.includes("individual") && !individual(c)) return false;
  if (f.walk != null && from && travel(km(from, c)).walk > f.walk) return false;
  if (words.length) {
    const h = HAY.get(c.id)!;
    // слово засчитывается и по началу: «робот» найдёт «робототехника»
    if (!words.every((w) => h.includes(w))) return false;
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
const catByQuery = (q?: string) => (q ? CATEGORIES.find((k) => norm(k.name) === norm(q.trim()))?.slug : undefined);

/** Весь список по направлению и возрасту, как его видит гость без адреса: сначала с высокой оценкой. */
export function listAll(f: Pick<Filters, "cat" | "ageFrom" | "ageTo">): Club[] {
  return CLUBS.filter((c) => matches(c, f, [], null)).sort((a, b) => b.rating - a.rating || a.name.localeCompare(b.name));
}

export function search(f: Filters, offset = 0, limit = 24) {
  const qcat = catByQuery(f.q);
  if (qcat) f = { ...f, cat: qcat, q: undefined };
  const words = f.q ? norm(f.q).split(/[\s,.;]+/).filter((w) => w.length > 1).map((w) => (w.length > 5 ? w.slice(0, w.length - 2) : w)) : [];
  const from = f.lat != null && f.lng != null ? { lat: f.lat, lng: f.lng } : null;
  let list = CLUBS.filter((c) => matches(c, f, words, from));
  const dist = from ? new Map(list.map((c) => [c.id, km(from, c)])) : null;
  const sort = f.sort ?? (from ? "near" : "rating");
  if (sort === "near" && dist) list = list.sort((a, b) => dist.get(a.id)! - dist.get(b.id)!);
  else if (sort === "price") list = list.sort((a, b) => a.price - b.price || b.rating - a.rating);
  else if (sort === "expensive") list = list.sort((a, b) => b.price - a.price || b.rating - a.rating);
  else list = list.sort((a, b) => b.rating - a.rating || (dist ? dist.get(a.id)! - dist.get(b.id)! : 0) || a.name.localeCompare(b.name));
  const points: MapPoint[] = list.map((c) => [c.id, c.lat, c.lng, photosOf(c)[0] ?? "", c.slug]);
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

/** «Высокий рейтинг» на главной: лучшие рядом с адресом (или по городу) из разных направлений. */
export function topRated(from: { lat: number; lng: number } | null, n = 4) {
  const pool = CLUBS.filter((c) => c.rating >= 4.7 && (!from || km(from, c) < 4));
  const seen = new Set<string>();
  const out: Club[] = [];
  for (const c of pool.sort((a, b) => b.rating - a.rating || a.id.localeCompare(b.id))) {
    if (seen.has(c.cats[0]) || !photosOf(c).length) continue;
    seen.add(c.cats[0]);
    out.push(c);
    if (out.length === n) return out;
  }
  // разных направлений не хватило — добираем лучшими из оставшихся
  for (const c of pool) {
    if (out.length === n) break;
    if (!out.includes(c) && photosOf(c).length) out.push(c);
  }
  return out;
}

/** Точки для карты-превью на главной: по одной-две на район, с разными фото. */
export function previewPoints(n = 400): MapPoint[] {
  const step = Math.max(1, Math.floor(CLUBS.length / n));
  return CLUBS.filter((_, i) => i % step === 0).map((c) => [c.id, c.lat, c.lng, photosOf(c)[0] ?? "", c.slug]);
}

/** Точки в радиусе r км от адреса — для карты-превью, когда адрес указан. */
export function nearPoints(from: { lat: number; lng: number }, r = 3): MapPoint[] {
  return CLUBS.filter((c) => km(from, c) <= r).map((c) => [c.id, c.lat, c.lng, photosOf(c)[0] ?? "", c.slug]);
}

/** Подсказки поиска: направления и кружки по названию. Пустой запрос — популярные направления. */
const POPULAR_CATS = ["futbol", "tantsy", "tvorchestvo", "robototekhnika", "programmirovanie", "shakhmaty"];
export function suggest(q: string) {
  const counts = countByCat();
  const cat = (slug: string) => ({ slug, name: CATEGORIES.find((c) => c.slug === slug)!.name, count: counts[slug] ?? 0 });
  const s = norm(q.trim());
  if (s.length < 2) return { cats: POPULAR_CATS.map(cat), clubs: [] };
  const words = s.split(/\s+/).filter(Boolean);
  const cats = CATEGORIES.filter((c) => {
    const hay = norm(`${c.name} ${c.words}`);
    return words.every((w) => hay.split(/[\s-]+/).some((x) => x.startsWith(w)));
  })
    .slice(0, 3)
    .map((c) => cat(c.slug));
  const byName = CLUBS.filter((c) => {
    const n = norm(c.name);
    return words.every((w) => n.split(/[^a-zа-я0-9]+/).some((x) => x.startsWith(w)));
  })
    .sort((a, b) => b.rating - a.rating)
    .slice(0, 4)
    .map((c) => ({ id: c.id, slug: c.slug, name: c.name, address: c.address, photo: photosOf(c)[0] ?? "" }));
  return { cats, clubs: byName };
}
