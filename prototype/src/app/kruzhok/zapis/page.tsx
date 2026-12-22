import { PageLoading } from "@/components/PageStates";
import { Suspense } from "react";
import { BookingPage } from "@/components/BookingPage";

export default function Page() {
  return (
    <Suspense fallback={<PageLoading hint="booking" />}>
      <BookingPage kind="trial" />
    </Suspense>
  );
}
