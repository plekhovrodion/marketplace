import Link from "next/link";
import { HomeHero, TopRated } from "@/components/Home";
import { HomeSearch } from "@/components/HomeSearch";
import { Footer, JsonLd } from "@/components/Seo";
import { asset, catalogHref, searchHref } from "@/lib/base";
import { meta, siteLd } from "@/lib/seo";
import { CATEGORIES } from "@/lib/catalog";
import { countByCat, previewPoints } from "@/lib/data";
import { plural } from "@/lib/format";

// популярные запросы — сразу на посадочные страницы, без параметров в ссылке
const POPULAR: [string, string][] = [
  ["Футбол", catalogHref("futbol")],
  ["Танцы для 5–6 лет", catalogHref("tantsy", "5-6-let")],
  ["Робототехника для 7–10 лет", catalogHref("robototekhnika", "7-10-let")],
  ["Программирование", catalogHref("programmirovanie")],
  ["Плавание", catalogHref("plavanie")],
  ["Шахматы", catalogHref("shakhmaty")],
  ["Английский язык", catalogHref("inostrannye-yazyki")],
  ["Подготовка к школе", catalogHref("razvitie")],
  ["Единоборства", catalogHref("edinoborstva")],
  ["Рисование", searchHref("рисование")],
];

export const metadata = meta({
  title: "Кружки и секции для детей рядом с домом в Москве",
  description: "Кружки и секции для детей в Москве на карте: спорт, творчество, языки, программирование. Сравните цены и расстояние от дома и запишитесь на бесплатное пробное.",
  path: "/",
  index: true,
});

export default function HomePage() {
  const counts = countByCat();
  const tiles = CATEGORIES.filter((c) => c.ill);
  return (
    <HomeSearch>
      <JsonLd data={siteLd()} />
      <HomeHero points={previewPoints(160)} />
      <main className="wrap home">
        <section className="section">
          <div className="section-head">
            <h2 className="h2">Популярные запросы</h2>
          </div>
          <div className="chips chips-lg">
            {POPULAR.map(([label, q]) => (
              <Link key={label} href={q} className="chip">
                {label}
              </Link>
            ))}
          </div>
        </section>

        <TopRated />

        <section className="section">
          <div className="section-head">
            <h2 className="h2">Направления</h2>
          </div>
          <div className="grid4">
            {tiles.map((c) => {
              const n = counts[c.slug] ?? 0;
              return (
                <Link key={c.slug} href={catalogHref(c.slug)} className="dir-tile">
                  <b>{c.name}</b>
                  <small>
                    {n.toLocaleString("ru-RU")} {plural(n, "кружок", "кружка", "кружков")}
                  </small>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={asset(`/ill/${c.ill}.png`)} alt="" width={328} height={338} loading="lazy" decoding="async" />
                </Link>
              );
            })}
          </div>
        </section>
      </main>
      <Footer />
    </HomeSearch>
  );
}
