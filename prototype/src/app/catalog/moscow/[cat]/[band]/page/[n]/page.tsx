import { ListingPage, listingMetadata, pageParams } from "@/components/ListingPage";
import { bandBySlug, bandParams, listing } from "@/lib/seo";

type Props = { params: Promise<{ cat: string; band: string; n: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => bandParams().flatMap((p) => pageParams(listing(p.cat, bandBySlug(p.band))).map((x) => ({ ...p, ...x })));
export async function generateMetadata({ params }: Props) {
  return listingMetadata(await params);
}
export default async function Page({ params }: Props) {
  return <ListingPage {...await params} />;
}
