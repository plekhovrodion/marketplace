import { ListingPage, listingMetadata, pageParams } from "@/components/ListingPage";
import { listing } from "@/lib/seo";

type Props = { params: Promise<{ n: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => pageParams(listing());
export async function generateMetadata({ params }: Props) {
  return listingMetadata(await params);
}
export default async function Page({ params }: Props) {
  return <ListingPage {...await params} />;
}
