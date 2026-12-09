import type { Metadata } from "next";
import { Redirect } from "@/components/Redirect";

// старый адрес — переадресация на новый, сам он не индексируется
export const metadata: Metadata = { title: "Переход на новый адрес", robots: { index: false, follow: true } };

export default function Page() {
  return <Redirect to="catalog" />;
}
