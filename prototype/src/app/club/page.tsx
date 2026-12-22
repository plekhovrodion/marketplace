"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { usePublications } from "@/lib/publications";
import { useTitle } from "@/lib/useTitle";
import { PageLoading, NotFound } from "@/components/PageStates";
import Preview from "../admin/editor/Preview";

function PublishedClub() {
  const params = useSearchParams()!;
  const id = params.get("id") ?? "";
  const data = usePublications();
  const row = data?.rows.find((r) => r.id === id);
  const club = row?.live;
  useTitle(club?.name);
  if (!data) return <PageLoading hint="club" />;
  if (!club) return <NotFound />;
  return <Preview key={id} publicId={id} club={club} />;
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading hint="club" />}>
      <PublishedClub />
    </Suspense>
  );
}
