"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Booking } from "@/components/Booking";
import { Crumbs, Header } from "@/components/Header";
import { useData } from "@/lib/api";
import { CATALOG_PATH, bookHref, clubHref } from "@/lib/base";
import { CITY } from "@/lib/catalog";
import { details } from "@/lib/mock";
import { useTitle } from "@/lib/useTitle";
import { NotFound, PageLoading } from "./PageStates";

export function BookingPage({ kind }: { kind: Booking["kind"] }) {
  const router = useRouter();
  const sp = useSearchParams();
  const id = sp.get("id") ?? "";
  // Старые ссылки из опубликованного прототипа с общей страницей и табами.
  const legacyLead = kind === "trial" && sp.get("tab") === "lead";
  useEffect(() => {
    if (legacyLead) router.replace(bookHref(id, "lead"));
  }, [legacyLead, id, router]);
  const data = useData();
  const c = data?.getClub(id) ?? null;
  const title = kind === "lead" ? "Оставить заявку" : c?.trial ? "Записаться на пробное занятие" : "Записаться на занятие";
  useTitle(c ? `${title} — ${c.name}` : undefined);
  if (!data || legacyLead) return <PageLoading />;
  if (!c) return <NotFound />;
  const { photosOf } = data;
  const d = details(c);
  return (
    <>
      <div className="wrap">
        <Header />
      </div>
      <main className="wrap">
        <Crumbs items={[
          { href: "/", label: "Главная" },
          { href: CATALOG_PATH, label: CITY.name },
          { href: clubHref(c.slug), label: c.name },
          { label: kind === "lead" ? "Заявка в кружок" : c.trial ? "Запись на пробное занятие" : "Запись на занятие" },
        ]} />
        <h1 className="h1 booking-title">{title}</h1>
        <Booking
          key={c.id}
          club={{ id: c.id, name: c.name, address: c.address, lat: c.lat, lng: c.lng, trial: c.trial, price: c.price, photo: photosOf(c)[0] ?? "" }}
          week={d.week}
          kind={kind}
        />
      </main>
    </>
  );
}
