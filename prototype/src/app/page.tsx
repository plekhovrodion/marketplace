import Link from "next/link";
import { Suspense } from "react";
import { ChipLink } from "@/components/Button";
import { HomeFromUrl } from "@/components/CatalogFromUrl";
import { HomeHero, HomeSection, FeaturedClubs } from "@/components/Home";
import { asset, catalogHref, searchHref } from "@/lib/base";
import { CATEGORIES } from "@/lib/catalog";
import { countByCat, previewPoints } from "@/lib/data";
import { plural } from "@/lib/format";

const POPULAR: [string, string, string?][] = [
  ["Рейтинг от 4,8", "rating=4.8"],
  ["Бесплатное пробное", "trial=1"],
  ["До 1 500 ₽", "priceMax=1500"],
  ["7–10 лет", "ageFrom=7&ageTo=10"],
  ["Очно", "fmt=offline"],
  ["Онлайн", "fmt=online"],
  ["Футбол", "q=Футбол", "futbol"],
  ["Баскетбол", "q=Баскетбол и волейбол", "basketbol-voleybol"],
  ["Робототехника", "q=Робототехника", "robototekhnika"],
  ["Программирование", "q=Программирование", "programmirovanie"],
  ["Танцы", "q=Танцы", "tantsy"],
  ["Рисование", "q=рисование", "risovanie"],
];

export default function HomePage() {
  const counts = countByCat();
  const tiles = CATEGORIES.filter((c) => c.ill);
  const home = (
    <>
      <HomeHero points={previewPoints(160)} />
      <main className="wrap home">
        <HomeSection>
          <div className="section-head">
            <h2 className="h2">Популярные запросы</h2>
          </div>
          <div className="chips chips-lg">
            {POPULAR.map(([label, q]) => (
              <ChipLink key={label} href={catalogHref(new URLSearchParams(q))}>
                {label}
              </ChipLink>
            ))}
          </div>
        </HomeSection>

        <FeaturedClubs />

        <HomeSection>
          <div className="section-head">
            <h2 className="h2">Направления</h2>
          </div>
          <div className="grid4">
            {tiles.map((c) => {
              const n = counts[c.slug] ?? 0;
              return (
                <Link key={c.slug} href={searchHref(c.name)} className="dir-tile">
                  <b>{c.name}</b>
                  <small>
                    {n.toLocaleString("ru-RU")} {plural(n, "кружок", "кружка", "кружков")}
                  </small>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={asset(`/ill/${c.ill}.png`)} alt="" />
                </Link>
              );
            })}
          </div>
        </HomeSection>
      </main>
      <footer className="footer wrap">© 2026 UCHI.RU, ООО Учи.ру</footer>
    </>
  );
  return <Suspense fallback={home}><HomeFromUrl>{home}</HomeFromUrl></Suspense>;
}
