import { catParams, ListingPage, listingMetadata } from "@/components/ListingPage";

type Props = { params: Promise<{ cat: string }> };
export const dynamicParams = false;
export const generateStaticParams = catParams;
export async function generateMetadata({ params }: Props) {
  return listingMetadata(await params);
}
export default async function Page({ params }: Props) {
  return <ListingPage {...await params} />;
}
