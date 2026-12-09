// Посадочная каталога: город, направление или направление + возраст, страница N.
// Первый экран (H1, крошки, 24 кружка, пагинация, текст, FAQ, ссылки) собирается при сборке — бот видит всё без JS.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Catalog } from "@/components/Catalog";
import { Breadcrumbs, Faq, Footer, JsonLd, LinkGroups, Pagination, SeoText } from "@/components/Seo";
import { catalogHref } from "@/lib/base";
import { CATEGORIES, type AgeBand } from "@/lib/catalog";
import { toItem } from "@/lib/data";
import { CAT_SEO } from "@/lib/seo-texts";
import {
  bandBySlug, catCrumb, cityCrumb, crumbs, faqLd, listing, listingFaq, listingHead, listingLinks, listingText, meta, MIN_BAND, PER_PAGE, pagesOf, updatedText,
  type Crumb, type Listing,
} from "@/lib/seo";

type P = { cat?: string; band?: string; n?: string };

function resolve(p: P): { l: Listing; page: number } | null {
  if (p.cat && !CATEGORIES.some((c) => c.slug === p.cat)) return null;
  let band: AgeBand | undefined;
  if (p.band) {
    band = bandBySlug(p.band);
    if (!band) return null;
  }
  const page = p.n ? Number(p.n) : 1;
  const l = listing(p.cat, band);
  if (!Number.isInteger(page) || page < 1 || page > pagesOf(l)) return null;
  return { l, page };
}

const pageHref = (l: Listing) => (n: number) => catalogHref(l.cat, l.band?.slug, n);

export function listingMetadata(p: P): Metadata {
  const r = resolve(p);
  if (!r) return {};
  const { l, page } = r;
  const head = listingHead(l, page);
  // пустая или слишком тонкая выдача — noindex; страница пагинации — своя, с canonical на себя
  const index = l.clubs.length > 0 && (!l.band || l.clubs.length >= MIN_BAND);
  return meta({ title: head.title, description: head.description, path: pageHref(l)(page), index, image: l.clubs[0]?.photos?.[0] ? `/photos/${l.clubs[0].photos[0]}` : undefined });
}

export function ListingPage(p: P) {
  const r = resolve(p);
  if (!r) notFound();
  const { l, page } = r;
  const head = listingHead(l, page);
  const path = pageHref(l)(page);
  const tail: Crumb[] = l.cat ? [cityCrumb(), catCrumb(l.cat, !!l.band)] : [cityCrumb(false)];
  if (l.cat && l.band) tail.push({ label: `${l.band.label}` });
  if (page > 1) {
    // на странице N последний пункт — сама страница, а раздел становится ссылкой
    const last = tail[tail.length - 1];
    last.href = catalogHref(l.cat, l.band?.slug);
    tail.push({ label: `Страница ${page}` });
  }
  const faq = listingFaq(l);
  const items = l.clubs.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((c) => toItem(c));
  return (
    <Catalog
      initial={{ cat: l.cat, ageFrom: l.band?.from, ageTo: l.band?.to }}
      seo={{
        h1: head.h1,
        items,
        total: l.clubs.length,
        page,
        crumbs: <Breadcrumbs items={crumbs(...tail)} self={path} />,
        pager: <Pagination page={page} pages={pagesOf(l)} href={pageHref(l)} />,
        below: (
          <div className="seo-below">
            {page === 1 && <SeoText paragraphs={listingText(l)} updated={updatedText()} />}
            {page === 1 && (
              <>
                <Faq items={faq} />
                <JsonLd data={faqLd(faq)} />
              </>
            )}
            <LinkGroups groups={listingLinks(l)} />
            <Footer />
          </div>
        ),
      }}
    />
  );
}

export const catParams = () => CATEGORIES.map((c) => ({ cat: c.slug }));
export const pageParams = (l: Listing) =>
  Array.from({ length: pagesOf(l) - 1 }, (_, i) => ({ n: String(i + 2) }));
export { CAT_SEO };
