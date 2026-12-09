"use client";

import { useSearchParams } from "next/navigation";
import { Booking } from "@/components/Booking";
import { Crumbs, Header } from "@/components/Header";
import { useData } from "@/lib/api";
import { catalogHref, orgHref } from "@/lib/base";
import { details } from "@/lib/mock";
import { useTitle } from "@/lib/useTitle";
import { NotFound, PageLoading } from "./PageStates";

export function BookingPage() {
  const sp = useSearchParams();
  const id = sp.get("id") ?? "";
  const tab = sp.get("tab");
  const data = useData();
  const c = data?.getClub(id) ?? null;
  useTitle(c ? `Запись — ${c.name}` : undefined);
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
        <Crumbs items={[{ href: "/", label: "Маркетплейс" }, { href: catalogHref(), label: "Москва" }, { href: orgHref(c.slug), label: c.name }, { label: tab === "lead" ? "Вопрос клубу" : "Запись на пробное занятие" }]} />
        <Booking
          club={{ id: c.id, slug: c.slug, name: c.name, address: c.address, lat: c.lat, lng: c.lng, trial: c.trial, price: c.price, photo: photosOf(c)[0] ?? "" }}
          week={d.week}
          initialTab={tab === "lead" ? "lead" : "trial"}
        />
      </main>
    </>
  );
}
