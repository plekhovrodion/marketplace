import type { Metadata } from "next";
import { Catalog } from "@/components/Catalog";
import { catName, filtersFromParams } from "@/lib/catalog";

/** старые ссылки ?cat=… превращаем в запрос с названием направления */
const withQ = <T extends { q?: string; cat?: string }>(f: T): T => (f.cat ? { ...f, q: f.q ?? catName(f.cat), cat: undefined } : f);

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const toParams = (sp: Record<string, string | string[] | undefined>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (typeof v === "string") p.set(k, v);
  return p;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const f = withQ(filtersFromParams(toParams(await searchParams)));
  return { title: f.q ? `${f.q} — кружки в Москве` : "Кружки и секции в Москве на карте" };
}

export default async function CatalogPage({ searchParams }: Props) {
  const f = withQ(filtersFromParams(toParams(await searchParams)));
  return <Catalog initial={{ ...f, lat: undefined, lng: undefined }} />;
}
