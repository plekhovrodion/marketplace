import { PageLoading } from "@/components/PageStates";
import { Suspense } from "react";
import { LegacyClubPage } from "@/components/ClubPage";

export default function Page() {
  return (
    <Suspense fallback={<PageLoading hint="club" />}>
      <LegacyClubPage />
    </Suspense>
  );
}
