// Карта сайта: только канонические индексируемые адреса со статусом 200. Индекс sitemap — по типам страниц.
import { abs, catalogHref, orgHref } from "./base";
import { CATEGORIES } from "./catalog";
import { allClubs } from "./data";
import { bandBySlug, bandParams, clubIndexable, listing, MIN_BAND, pagesOf, UPDATED, type Listing } from "./seo";

export const SITEMAP_TYPES = ["pages", "catalog", "orgs"] as const;
const lastmod = UPDATED.toISOString().slice(0, 10);

function listingUrls(l: Listing) {
  if (!l.clubs.length || (l.band && l.clubs.length < MIN_BAND)) return [];
  return Array.from({ length: pagesOf(l) }, (_, i) => catalogHref(l.cat, l.band?.slug, i + 1));
}

export function sitemapUrls(type: string): string[] {
  if (type === "pages") return ["/", "/catalog/"];
  if (type === "catalog")
    return [
      ...listingUrls(listing()),
      ...CATEGORIES.flatMap((c) => listingUrls(listing(c.slug))),
      ...bandParams().flatMap((p) => listingUrls(listing(p.cat, bandBySlug(p.band)))),
    ];
  if (type === "orgs") return allClubs().filter(clubIndexable).map((c) => orgHref(c.slug));
  return [];
}

const xml = (body: string) => new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${body}`, { headers: { "content-type": "application/xml; charset=utf-8" } });

export const urlset = (type: string) =>
  xml(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls(type).map((u) => `<url><loc>${abs(u)}</loc><lastmod>${lastmod}</lastmod></url>`).join("\n")}\n</urlset>`);

export const sitemapIndex = () =>
  xml(`<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${SITEMAP_TYPES.map((t) => `<sitemap><loc>${abs(`/sitemaps/${t}.xml`)}</loc><lastmod>${lastmod}</lastmod></sitemap>`).join("\n")}\n</sitemapindex>`);
