import { SITEMAP_TYPES, urlset } from "@/lib/sitemap";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => SITEMAP_TYPES.map((t) => ({ type: `${t}.xml` }));

export async function GET(_: Request, { params }: { params: Promise<{ type: string }> }) {
  return urlset((await params).type.replace(/\.xml$/, ""));
}
