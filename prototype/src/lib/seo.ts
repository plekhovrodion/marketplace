// Шаблоны посадочных страниц: title, description, H1, robots, canonical, хлебные крошки, FAQ, разметка.
// Только для сервера (сборки): тянет полный справочник кружков.
import type { Metadata } from "next";
import { AGE_BANDS, BAND_CATS, CATEGORIES, catName, type AgeBand, type Club } from "./catalog";
import { CAT_SEO, BAND_TIP } from "./seo-texts";
import { abs, asset, catalogHref, CITY_SLUG, INDEX, orgHref } from "./base";
import { listAll, photosOf } from "./data";
import { ageText, plural, rub } from "./format";
import { details } from "./mock";

export const PER_PAGE = 24;
export const BRAND = "Учи.ру";
/** Возрастная страница индексируется, если в ней не меньше стольких кружков (иначе noindex: страница слишком «тонкая»). */
export const MIN_BAND = 8;
/** Дата сборки — «данные обновлены»: справочник обновляется при каждой сборке. */
export const UPDATED = new Date();
export const updatedText = () => UPDATED.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });

const word = (n: number) => plural(n, "кружок", "кружка", "кружков");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Описание 120–160 символов: обрезаем по слову, если шаблон вышел длиннее. */
export function clampDesc(s: string, max = 160) {
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[,.:;—–-]+$/, "")}…`;
}

// ——— выборки ———

export type Listing = { cat?: string; band?: AgeBand; clubs: Club[] };
export function listing(cat?: string, band?: AgeBand): Listing {
  return { cat, band, clubs: listAll({ cat, ageFrom: band?.from, ageTo: band?.to }) };
}
export const pagesOf = (l: Listing) => Math.max(1, Math.ceil(l.clubs.length / PER_PAGE));

export function stats(clubs: Club[]) {
  const prices = clubs.map((c) => c.price).sort((a, b) => a - b);
  return {
    count: clubs.length,
    min: prices[0] ?? 0,
    max: prices[prices.length - 1] ?? 0,
    median: prices[Math.floor(prices.length / 2)] ?? 0,
    ageMin: Math.min(...clubs.map((c) => c.ageMin)),
    ageMax: Math.max(...clubs.map((c) => c.ageMax)),
  };
}

/** Какие страницы «направление + возраст» существуют. */
export const bandParams = () => BAND_CATS.flatMap((cat) => AGE_BANDS.map((b) => ({ cat, band: b.slug })));
export const bandBySlug = (s: string) => AGE_BANDS.find((b) => b.slug === s);

// ——— заголовки ———

export function listingHead(l: Listing, page: number) {
  const s = stats(l.clubs);
  const cs = l.cat ? CAT_SEO[l.cat] : null;
  const what = cs ? `${cs.h1} для детей${l.band ? ` ${l.band.of}` : ""}` : "Кружки и секции для детей";
  const h1 = `${what} в Москве`;
  const pageSfx = page > 1 ? `, страница ${page}` : "";
  const title = `${h1}: ${s.count.toLocaleString("ru-RU")} ${word(s.count)}, цены от ${rub(s.min)}${pageSfx}`;
  const desc = cs
    ? `${what} в Москве: ${s.count.toLocaleString("ru-RU")} ${word(s.count)} с ценами от ${rub(s.min)}, адресами и оценками на карте. Запишитесь на бесплатное пробное занятие.`
    : `Кружки и секции для детей в Москве на карте: ${s.count.toLocaleString("ru-RU")} ${word(s.count)} с ценами, возрастом, адресами и оценками. Выберите рядом с домом и запишитесь на пробное.`;
  return { h1: `${h1}${pageSfx}`, title, description: clampDesc(page > 1 ? `Страница ${page}. ${desc}` : desc), stats: s };
}

export function clubHead(c: Club, dup: boolean) {
  const cat = catName(c.cats[0]).toLowerCase();
  const title = `${c.name}${dup ? `, ${c.address}` : ""}: ${cat} для детей в Москве`;
  const description = clampDesc(
    `${c.name} — ${cat} для детей ${ageText(c.ageMin, c.ageMax)} в Москве, ${c.address}. Занятия от ${rub(c.price)}, первое бесплатно. Запишитесь онлайн.`,
  );
  return { title, description };
}

// ——— robots / canonical / OG ———

export function meta({ title, description, path, index, image }: { title: string; description: string; path: string; index: boolean; image?: string }): Metadata {
  const url = abs(path);
  const img = image ? abs(image) : abs("/og.jpg");
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: INDEX && index ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { type: "website", locale: "ru_RU", siteName: `${BRAND} — кружки и секции`, title, description, url, images: [{ url: img, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [img] },
  };
}

/** Карточка кружка индексируется только с обязательными полями: адрес, возраст, цена, расписание, фото, описание. */
export function clubIndexable(c: Club) {
  return !!(c.address && c.ageMin && c.ageMax && c.price && c.hours && photosOf(c).length && details(c).description.length);
}

/** У сетей одно название на десятки адресов — им в H1 и title добавляем адрес. */
const NAME_COUNT = new Map<string, number>();
export function isDupName(c: Club) {
  if (!NAME_COUNT.size) for (const x of listAll({})) NAME_COUNT.set(x.name.toLowerCase(), (NAME_COUNT.get(x.name.toLowerCase()) ?? 0) + 1);
  return (NAME_COUNT.get(c.name.toLowerCase()) ?? 0) > 1;
}

// ——— крошки ———

export type Crumb = { label: string; href?: string };
/** Главная Учи.ру → Маркетплейс → Москва → …; последний — текущая страница без ссылки. */
export function crumbs(...rest: Crumb[]): Crumb[] {
  return [{ label: "Главная", href: "https://uchi.ru/" }, { label: "Маркетплейс", href: "/" }, ...rest];
}
export const cityCrumb = (link = true): Crumb => ({ label: "Москва", href: link ? catalogHref() : undefined });
export const catCrumb = (cat: string, link = true): Crumb => ({ label: CAT_SEO[cat]?.h1 ?? catName(cat), href: link ? catalogHref(cat) : undefined });

// ——— JSON-LD ———

const absHref = (h: string) => (h.startsWith("http") ? h : abs(h));
export function breadcrumbLd(items: Crumb[], selfPath: string) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, item: absHref(c.href ?? selfPath) })),
  };
}

export function siteLd() {
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: BRAND,
      url: "https://uchi.ru/",
      logo: abs("/logo.svg"),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: `${BRAND} — кружки и секции рядом с домом`,
      url: abs("/"),
      inLanguage: "ru",
      potentialAction: { "@type": "SearchAction", target: `${abs("/")}?query={search_term_string}`, "query-input": "required name=search_term_string" },
    },
  ];
}

export function clubLd(c: Club) {
  const d = details(c);
  const id = `${abs(orgHref(c.slug))}#org`;
  const photos = photosOf(c);
  return [
    {
      "@context": "https://schema.org",
      "@type": "EducationalOrganization",
      "@id": id,
      name: c.name,
      url: abs(orgHref(c.slug)),
      description: d.description.join(" "),
      image: photos.slice(0, 3).map((p) => abs(`/photos/${p}`)),
      address: { "@type": "PostalAddress", streetAddress: c.address, addressLocality: "Москва", addressCountry: "RU" },
      geo: { "@type": "GeoCoordinates", latitude: c.lat, longitude: c.lng },
      ...(c.phone ? { telephone: `+${c.phone.replace(/\D/g, "")}` } : {}),
      sameAs: [c.site, c.vk, c.tg].filter(Boolean),
    },
    ...d.services.map((s) => ({
      "@context": "https://schema.org",
      "@type": "Course",
      name: s.title,
      description: `${s.subtitle}. ${s.lessons} занятий, ${ageText(c.ageMin, c.ageMax)}.`,
      provider: { "@id": id },
      offers: { "@type": "Offer", price: s.price, priceCurrency: "RUB", category: "Paid" },
      hasCourseInstance: { "@type": "CourseInstance", courseMode: c.online ? "Blended" : "Onsite", location: { "@type": "Place", address: `${c.address}, Москва` } },
    })),
  ];
}

export function faqLd(faq: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

// ——— текст и FAQ посадочных ———

export function listingText(l: Listing) {
  const s = stats(l.clubs);
  const cs = l.cat ? CAT_SEO[l.cat] : null;
  const lead = cs
    ? cs.intro
    : "Все кружки, секции и студии для детей Москвы на одной карте: спорт, творчество, языки, программирование и развитие. Укажите адрес — покажем, сколько идти и ехать до каждого, и отсортируем по расстоянию.";
  const facts = `Сейчас в каталоге ${s.count.toLocaleString("ru-RU")} ${word(s.count)}${l.band ? ` для детей ${l.band.of}` : ""}: занятие стоит от ${rub(s.min)} до ${rub(s.max)}, чаще всего около ${rub(s.median)}. В каждом можно бесплатно сходить на пробное занятие.`;
  return [lead, ...(l.band ? [BAND_TIP[l.band.slug]] : []), facts];
}

export function listingFaq(l: Listing) {
  const s = stats(l.clubs);
  const what = l.cat ? CAT_SEO[l.cat].lower : "кружки и секции";
  const of = l.band ? ` для детей ${l.band.of}` : "";
  return [
    { q: `Сколько стоят ${what}${of} в Москве?`, a: `Разовое занятие стоит от ${rub(s.min)} до ${rub(s.max)}, в среднем около ${rub(s.median)}. Абонемент на месяц обычно выходит дешевле разовых посещений — цены абонементов указаны в карточке кружка.` },
    l.band
      ? { q: `Есть ли группы именно для детей ${l.band.of}?`, a: `Да, все ${s.count.toLocaleString("ru-RU")} ${word(s.count)} в подборке принимают детей ${l.band.of}. Группы обычно делят по возрасту и уровню — точный возраст указан в карточке.` }
      : { q: "С какого возраста можно заниматься?", a: `Самые младшие группы набирают с ${s.ageMin} ${plural(s.ageMin, "года", "лет", "лет")}, старшие — до ${s.ageMax} лет. Возраст группы указан в карточке каждого кружка.` },
    { q: "Можно ли сначала сходить на пробное занятие?", a: "Да, первое занятие бесплатное. Оставьте заявку в карточке кружка — администратор свяжется с вами и предложит удобное время." },
    { q: "Как найти кружок рядом с домом?", a: "Укажите адрес в правом верхнем углу: на карте и в списке появится время пешком и на машине до каждого кружка, а список отсортируется по расстоянию." },
  ];
}

export function clubFaq(c: Club) {
  const d = details(c);
  return [
    { q: `Сколько стоят занятия в «${c.name}»?`, a: `Разовое занятие — от ${rub(c.price)}. Абонементы: ${d.services.map((s) => `${s.title.toLowerCase()} — ${rub(s.price)} за ${s.lessons} занятий`).join("; ")}.` },
    { q: "Для какого возраста занятия?", a: `Для детей ${ageText(c.ageMin, c.ageMax)}. ${d.gender}, занятия ${d.format.toLowerCase()}.` },
    { q: "Есть ли пробное занятие?", a: c.trial ? "Да, первое занятие бесплатное. Оставьте заявку на этой странице — клуб свяжется с вами и предложит время." : "Узнайте условия у клуба через форму заявки на этой странице." },
    { q: "Где проходят занятия?", a: `${c.address}, Москва.${c.online ? " Есть и онлайн-формат." : ""}` },
  ];
}

// ——— перелинковка ———

export type LinkGroup = { title: string; links: { href: string; label: string }[] };
export function listingLinks(l: Listing): LinkGroup[] {
  const out: LinkGroup[] = [];
  if (!l.cat) {
    out.push({ title: "Направления", links: CATEGORIES.map((c) => ({ href: catalogHref(c.slug), label: `${CAT_SEO[c.slug].h1} для детей` })) });
    return out;
  }
  const cs = CAT_SEO[l.cat];
  if (BAND_CATS.includes(l.cat)) {
    out.push({
      title: l.band ? "Другой возраст" : "По возрасту",
      links: AGE_BANDS.filter((b) => b.slug !== l.band?.slug).map((b) => ({ href: catalogHref(l.cat, b.slug), label: `${cs.h1} для детей ${b.of}` })),
    });
  }
  out.push({
    title: "Похожие направления",
    links: cs.related.map((r) => {
      const withBand = l.band && BAND_CATS.includes(r);
      return { href: catalogHref(r, withBand ? l.band!.slug : undefined), label: `${CAT_SEO[r].h1} для детей${withBand ? ` ${l.band!.of}` : ""}` };
    }),
  });
  out.push({ title: "Смотрите также", links: [...(l.band ? [{ href: catalogHref(l.cat), label: `${cs.h1} для детей любого возраста` }] : []), { href: catalogHref(), label: "Все кружки и секции в Москве" }] });
  return out;
}

export function clubLinks(c: Club): LinkGroup[] {
  const cats = c.cats.filter((s) => CAT_SEO[s]);
  const band = AGE_BANDS.find((b) => c.ageMin <= b.to && c.ageMax >= b.from && BAND_CATS.includes(c.cats[0]));
  return [
    {
      title: "Смотрите также",
      links: [
        ...cats.map((s) => ({ href: catalogHref(s), label: `${CAT_SEO[s].h1} для детей в Москве` })),
        ...(band ? [{ href: catalogHref(c.cats[0], band.slug), label: `${CAT_SEO[c.cats[0]].h1} для детей ${band.of}` }] : []),
        { href: catalogHref(), label: "Все кружки и секции в Москве" },
      ],
    },
  ];
}

export { CITY_SLUG, asset, cap };
