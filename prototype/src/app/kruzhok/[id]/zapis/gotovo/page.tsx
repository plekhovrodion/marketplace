import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Done } from "@/components/Done";
import { Header } from "@/components/Header";
import { getClub, photosOf } from "@/lib/data";
import { details } from "@/lib/mock";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Заявка отправлена" };

export default async function DonePage({ params }: Props) {
  const c = getClub((await params).id);
  if (!c) notFound();
  const d = details(c);
  return (
    <>
      <div className="wrap">
        <Header />
      </div>
      <main className="wrap">
        <Done club={{ id: c.id, name: c.name, address: c.address, lat: c.lat, lng: c.lng, trial: c.trial, price: c.price, photo: photosOf(c)[0] ?? "" }} minutes={d.lessonMinutes} />
      </main>
    </>
  );
}
