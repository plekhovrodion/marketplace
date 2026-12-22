"use client";

import { useSearchParams } from "next/navigation";
import { Done } from "@/components/Done";
import { clubHref } from "@/lib/base";
import { Header } from "@/components/Header";
import { useData } from "@/lib/api";
import { useTitle } from "@/lib/useTitle";
import { DataError, NotFound, PageLoading } from "./PageStates";

export function DonePage() {
  const id = useSearchParams()!.get("id") ?? "";
  const data = useData();
  const c = data?.getClub(id) ?? null;
  useTitle("Заявка отправлена");
  if (data === undefined) return <DataError />;
  if (!data) return <PageLoading hint="done" />;
  if (!c) return <NotFound />;
  const { photosOf } = data;
  return (
    <>
      <div className="wrap">
        <Header back={clubHref(c.slug)} />
      </div>
      <main className="wrap">
        <Done club={{ id: c.id, slug: c.slug, name: c.name, address: c.address, lat: c.lat, lng: c.lng, trial: c.trial, price: c.price, photo: photosOf(c)[0] ?? "" }} />
      </main>
    </>
  );
}
