"use client";

import { useSearchParams } from "next/navigation";
import { Done } from "@/components/Done";
import { Header } from "@/components/Header";
import { useData } from "@/lib/api";
import { details } from "@/lib/mock";
import { useTitle } from "@/lib/useTitle";
import { NotFound, PageLoading } from "./PageStates";

export function DonePage() {
  const id = useSearchParams().get("id") ?? "";
  const data = useData();
  const c = data?.getClub(id) ?? null;
  useTitle("Заявка отправлена");
  if (!data) return <PageLoading />;
  if (!c) return <NotFound />;
  const { photosOf } = data;
  const d = details(c);
  return (
    <>
      <div className="wrap">
        <Header />
      </div>
      <main className="wrap">
        <Done club={{ id: c.id, slug: c.slug, name: c.name, address: c.address, lat: c.lat, lng: c.lng, trial: c.trial, price: c.price, photo: photosOf(c)[0] ?? "" }} minutes={d.lessonMinutes} />
      </main>
    </>
  );
}
