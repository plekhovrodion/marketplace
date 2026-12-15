import { CATALOG_PATH, catalogHref, clubHref } from "./base";
import { CATEGORIES, catName } from "./catalog";
import { getClub, getClubBySlug } from "./data";

const oldMoscowPath = /^\/catalog\/moscow(?:\/([a-z-]+)(?:\/(\d+)-(\d+)-(?:let|goda))?)?(?:\/page\/\d+)?$/;

function catalogDestination(params: URLSearchParams) {
  const next = new URLSearchParams(params);
  const category = next.get("cat");
  if (category && !next.has("query") && !next.has("q")) next.set("q", catName(category));
  next.delete("cat");
  return catalogHref(next);
}

export function canonicalDestination(pathname: string, params: URLSearchParams): string | null {
  const path = pathname.replace(/\/+$/, "").replace(/\/index\.php$/, "");
  const current = params.size ? `${pathname}?${params}` : pathname;
  let destination: string;

  if (path === "/kruzhok") {
    const club = getClub(params.get("id") ?? "");
    return club ? clubHref(club.slug) : null;
  }

  const org = /^\/catalog\/orgs\/([a-z0-9-]+)$/.exec(path);
  if (org) {
    if (!getClubBySlug(org[1])) return null;
    destination = clubHref(org[1]);
  } else if (path === "/kruzhki" || path === CATALOG_PATH.slice(0, -1) || (!path && (params.has("query") || params.has("q")))) {
    destination = catalogDestination(params);
  } else if (path === "/kruzhok/zayavka" || path === "/kruzhok/zapis" || path === "/kruzhok/zapis/gotovo" || !path) {
    destination = params.size ? `${path}/?${params}` : `${path}/`;
  } else {
    const moscow = oldMoscowPath.exec(path);
    if (!moscow) return null;
    const [, category, ageFrom, ageTo] = moscow;
    if (category && category !== "basketbol-voleybol" && !CATEGORIES.some((item) => item.slug === category)) return null;
    const next = new URLSearchParams(params);
    if (category) next.set("cat", category);
    if (ageFrom && ageTo) {
      next.set("ageFrom", ageFrom);
      next.set("ageTo", ageTo);
    }
    destination = catalogDestination(next);
  }

  return current === destination ? null : destination;
}
