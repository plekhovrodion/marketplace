"use client";

import { useApplications } from "./Applications";
import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Booking } from "@/components/Booking";
import { Header } from "@/components/Header";
import { useData } from "@/lib/api";
import { bookHref, clubHref, doneHref } from "@/lib/base";
import { details } from "@/lib/mock";
import { useTitle } from "@/lib/useTitle";
import { DataError, NotFound, PageLoading } from "./PageStates";

export function BookingPage({ kind }: { kind: Booking["kind"] }) {
  const router = useRouter();
  const sp = useSearchParams()!;
  const id = sp.get("id") ?? "";
  // Старые ссылки из опубликованного прототипа с общей страницей и табами.
  const legacyLead = kind === "trial" && sp.get("tab") === "lead";
  useEffect(() => {
    if (legacyLead) router.replace(bookHref(id, "lead"));
  }, [legacyLead, id, router]);
  const { items } = useApplications();
  const sent = items?.has(id);
  useEffect(() => {
    if (sent && !legacyLead) router.replace(doneHref(id));
  }, [sent, legacyLead, id, router]);
  const data = useData();
  const c = data?.getClub(id) ?? null;
  const bookingKind = c?.trial || c?.trialPrice ? kind : "lead";
  const title =
    bookingKind === "lead"
      ? "Оставить заявку"
      : "Записаться на пробное занятие";
  useTitle(c ? `${title} — ${c.name}` : undefined);
  if (data === undefined) return <DataError />;
  if (!data || !items || legacyLead || sent)
    return <PageLoading hint="booking" back={c ? clubHref(c.slug) : "/kruzhok/?id=" + encodeURIComponent(id)} />;
  if (!c) return <NotFound />;
  const { photosOf } = data;
  const d = details(c);
  return (
    <>
      <div className="wrap">
        <Header back={clubHref(c.slug)} />
      </div>
      <main className="wrap">
        <Booking
          key={c.id}
          club={{
            id: c.id,
            slug: c.slug,
            name: c.name,
            address: c.address,
            lat: c.lat,
            lng: c.lng,
            trial: c.trial,
            trialPrice: c.trialPrice,
            price: c.price,
            photo: photosOf(c)[0] ?? "",
          }}
          week={d.week}
          kind={bookingKind}
        />
      </main>
    </>
  );
}
