import { Suspense } from "react";
import { BookingPage } from "@/components/BookingPage";

export default function Page() {
  return (
    <Suspense>
      <BookingPage kind="trial" />
    </Suspense>
  );
}
