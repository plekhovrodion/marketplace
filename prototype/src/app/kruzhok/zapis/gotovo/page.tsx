import { PageLoading } from "@/components/PageStates";
import { Suspense } from "react";
import { DonePage } from "@/components/DonePage";

export default function Page() {
  return (
    <Suspense fallback={<PageLoading hint="done" />}>
      <DonePage />
    </Suspense>
  );
}
