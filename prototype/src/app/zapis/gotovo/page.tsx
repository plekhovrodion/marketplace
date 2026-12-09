import type { Metadata } from "next";
import { Suspense } from "react";
import { DonePage } from "@/components/DonePage";

// запись и персональные данные — закрыты от индекса
export const metadata: Metadata = { title: "Заявка отправлена", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <Suspense>
      <DonePage />
    </Suspense>
  );
}
