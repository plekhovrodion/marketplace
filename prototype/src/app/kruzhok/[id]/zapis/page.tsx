import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Booking } from "@/components/Booking";
import { Crumbs, Header } from "@/components/Header";
import { CITY } from "@/lib/catalog";
import { getClub, photosOf } from "@/lib/data";
import { details } from "@/lib/mock";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = getClub((await params).id);
  return { title: c ? `Запись — ${c.name}` : "Кружок не найден" };
}

export default async function BookingPage({ params, searchParams }: Props) {
  const c = getClub((await params).id);
  if (!c) notFound();
  const { tab } = await searchParams;
  const d = details(c);
  return (
    <>
      <div className="wrap">
        <Header />
      </div>
      <main className="wrap">
        <Crumbs items={[{ href: "/", label: "Главная" }, { href: "/kruzhki", label: `Кружки ${CITY.prep}` }, { href: `/kruzhok/${c.id}`, label: c.name }, { label: tab === "lead" ? "Вопрос клубу" : "Запись на пробное занятие" }]} />
        <Booking
          club={{ id: c.id, name: c.name, address: c.address, lat: c.lat, lng: c.lng, trial: c.trial, price: c.price, photo: photosOf(c)[0] ?? "" }}
          week={d.week}
          initialTab={tab === "lead" ? "lead" : "trial"}
        />
      </main>
    </>
  );
}
