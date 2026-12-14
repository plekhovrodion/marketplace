"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAddress } from "./AddressProvider";
import type { Booking, BookingClub } from "./Booking";
import { CATALOG_PATH, clubHref, bookHref } from "@/lib/base";
import { PARTS, calendarReminder } from "@/lib/booking";
import { dayLong } from "@/lib/format";

function downloadIcs(club: BookingClub, date: string, interval: string, at: number) {
  const ics = calendarReminder(club, date, interval, at);
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "napominanie.ics";
  a.click();
  URL.revokeObjectURL(url);
}

export function Done({ club }: { club: BookingClub & { slug: string } }) {
  const { address } = useAddress();
  const [b, setB] = useState<Booking | null | undefined>(undefined);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(`proto.booking.${club.id}`);
      if (!raw) return setB(null);
      const saved = JSON.parse(raw);
      setB({ ...saved, contact: saved.contact ?? saved.phone });
    } catch {
      setB(null);
    }
  }, [club.id]);

  if (b === undefined) return null;
  if (b === null)
    return (
      <div className="done">
        <h1 className="h1">Заявка не найдена</h1>
        <p className="muted t18">Похоже, страница открыта заново. Запишитесь ещё раз — это займёт минуту.</p>
        <div className="done-actions" style={{ maxWidth: 420, margin: "24px auto 0" }}>
          <Link href={bookHref(club.id)} className="btn btn-primary btn-lg">Записаться</Link>
          <Link href={clubHref(club.slug)} className="btn btn-outline btn-lg">К кружку</Link>
        </div>
      </div>
    );

  const date = b.date;
  const interval = PARTS.find(p => p.id === b.part)?.time;
  const via = b.channel === "Звонок" ? "Телефон" : b.channel;
  const route = address
    ? `https://2gis.ru/moscow/directions/points/${address.lng},${address.lat}|${club.lng},${club.lat}`
    : `https://2gis.ru/moscow/geo/${club.lng},${club.lat}`;

  return (
    <div className="done">
      <h1 className="h1">{b.kind === "trial" ? "Заявка отправлена" : "Вопрос отправлен"}</h1>
      <p className="t18">{club.name}</p>
      {b.kind === "trial" && date && interval && (
        <p className="t18">Желаемое время — {dayLong(new Date(date + "T12:00:00"))}, {interval}</p>
      )}
      <p className="muted t18" style={{ marginTop: 16 }}>
        {b.kind === "trial" ? "Кружок свяжется с вами в течение часа, чтобы согласовать точное время занятия." : "Кружок ответит в течение дня."}
      </p>
      <p className="t18" style={{ overflowWrap: "anywhere" }}>{via} · {b.contact}</p>
      <div className="done-actions">
        {b.kind === "trial" && date && interval ? (
          <button type="button" className="btn btn-outline btn-lg" onClick={() => downloadIcs(club, date, interval, b.at)}>
            Добавить напоминание в календарь
          </button>
        ) : (
          <Link href={CATALOG_PATH} className="btn btn-outline btn-lg">
            Смотреть другие кружки
          </Link>
        )}
        <a href={route} target="_blank" rel="noreferrer" className="btn btn-primary btn-lg">
          Как добраться
        </a>
      </div>
    </div>
  );
}
