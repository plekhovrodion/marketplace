import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingPage } from "@/components/BookingPage";

// запись и персональные данные — закрыты от индекса
export const metadata: Metadata = { title: "Запись на пробное занятие", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <Suspense>
      <BookingPage />
    </Suspense>
  );
}
