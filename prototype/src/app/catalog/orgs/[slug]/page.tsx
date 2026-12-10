import { notFound } from "next/navigation";
import { ClubPage } from "@/components/ClubPage";
import { allClubs, getClubBySlug } from "@/lib/data";

export function generateStaticParams() {
  return allClubs().map(({ slug }) => ({ slug }));
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const club = getClubBySlug((await params).slug);
  if (!club) notFound();
  return <ClubPage id={club.id} />;
}
