import { Suspense } from "react";
import { LegacyClubPage } from "@/components/ClubPage";

export default function Page() {
  return (
    <Suspense>
      <LegacyClubPage />
    </Suspense>
  );
}
