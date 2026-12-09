import { ListingPage, listingMetadata, pageParams } from "@/components/ListingPage";
import { CATEGORIES } from "@/lib/catalog";
import { listing } from "@/lib/seo";

type Props = { params: Promise<{ cat: string; n: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => CATEGORIES.flatMap((c) => pageParams(listing(c.slug)).map((p) => ({ cat: c.slug, ...p })));
export async function generateMetadata({ params }: Props) {
  return listingMetadata(await params);
}
export default async function Page({ params }: Props) {
  return <ListingPage {...await params} />;
}
