import { Suspense } from "react";
import { ClubPage } from "@/components/ClubPage";

export default function Page() {
  return (
    <Suspense>
      <ClubPage />
    </Suspense>
  );
}
