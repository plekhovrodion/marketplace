import { ListingPage, listingMetadata } from "@/components/ListingPage";
import { bandParams } from "@/lib/seo";

type Props = { params: Promise<{ cat: string; band: string }> };
export const dynamicParams = false;
export const generateStaticParams = bandParams;
export async function generateMetadata({ params }: Props) {
  return listingMetadata(await params);
}
export default async function Page({ params }: Props) {
  return <ListingPage {...await params} />;
}
