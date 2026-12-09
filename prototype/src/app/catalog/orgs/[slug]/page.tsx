import { notFound } from "next/navigation";
import { ClubPage } from "@/components/ClubPage";
import { orgHref } from "@/lib/base";
import { allClubs, getClubBySlug, photosOf } from "@/lib/data";
import { clubHead, clubIndexable, isDupName, meta } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => allClubs().map((c) => ({ slug: c.slug }));

export async function generateMetadata({ params }: Props) {
  const c = getClubBySlug((await params).slug);
  if (!c) return {};
  const h = clubHead(c, isDupName(c));
  const photo = photosOf(c)[0];
  return meta({ title: h.title, description: h.description, path: orgHref(c.slug), index: clubIndexable(c), image: photo ? `/photos/${photo}` : undefined });
}

export default async function Page({ params }: Props) {
  const c = getClubBySlug((await params).slug);
  if (!c) notFound();
  return <ClubPage c={c} />;
}
