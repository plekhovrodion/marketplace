import { Suspense } from "react";
import { DonePage } from "@/components/DonePage";

export default function Page() {
  return (
    <Suspense>
      <DonePage />
    </Suspense>
  );
}
