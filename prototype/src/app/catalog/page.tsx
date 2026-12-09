// Каталог организаций: вход в каталог — города и направления.
import Link from "next/link";
import { Header } from "@/components/Header";
import { Breadcrumbs, Footer, LinkGroups, SeoText } from "@/components/Seo";
import { catalogHref } from "@/lib/base";
import { CATEGORIES } from "@/lib/catalog";
import { allClubs, countByCat } from "@/lib/data";
import { plural } from "@/lib/format";
import { CAT_SEO } from "@/lib/seo-texts";
import { crumbs, meta } from "@/lib/seo";

export const metadata = meta({
  title: "Каталог кружков и секций для детей",
  description: "Каталог детских кружков, секций и студий: спорт, творчество, языки, программирование и развитие. Выберите город и направление и запишитесь на пробное.",
  path: "/catalog/",
  index: true,
});

export default function Page() {
  const n = allClubs().length;
  const counts = countByCat();
  return (
    <>
      <div className="wrap">
        <Header />
      </div>
      <main className="wrap hub">
        <Breadcrumbs items={crumbs({ label: "Каталог" })} self="/catalog/" />
        <h1 className="h1">Каталог кружков и секций для детей</h1>
        <SeoText paragraphs={["Кружки, секции и студии для детей с ценами, возрастом, адресами и оценками. Выберите город, чтобы увидеть все кружки на карте, или сразу перейдите к нужному направлению."]} />
        <section className="section">
          <h2 className="h3">Города</h2>
          <ul className="hub-list">
            <li>
              <Link href={catalogHref()}>Кружки и секции для детей в Москве</Link> — {n.toLocaleString("ru-RU")} {plural(n, "кружок", "кружка", "кружков")}
            </li>
          </ul>
        </section>
        <LinkGroups
          groups={[
            {
              title: "Направления в Москве",
              links: CATEGORIES.map((c) => ({ href: catalogHref(c.slug), label: `${CAT_SEO[c.slug].h1} — ${(counts[c.slug] ?? 0).toLocaleString("ru-RU")}` })),
            },
          ]}
        />
      </main>
      <Footer />
    </>
  );
}
