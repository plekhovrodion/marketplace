"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAddress } from "./AddressProvider";
import type { Booking, BookingClub } from "./Booking";
import { CATALOG_PATH, clubHref, bookHref } from "@/lib/base";


/** .ics, чтобы добавить пробное занятие в календарь телефона или компьютера */
function downloadIcs(club: BookingClub, b: Booking, lesson: number) {
  if (!b.date) return;
  const [y, m, d] = b.date.split("-").map(Number);
  const h = ({ morning: 10, day: 13, evening: 17 } as Record<string, number>)[b.part ?? ""] ?? 16;
  const pad = (n: number) => String(n).padStart(2, "0");
  const start = new Date(y, m - 1, d, h, 0);
  const end = new Date(start.getTime() + lesson * 60000);
  const f = (t: Date) => `${t.getFullYear()}${pad(t.getMonth() + 1)}${pad(t.getDate())}T${pad(t.getHours())}${pad(t.getMinutes())}00`;
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Uchi.ru//Kruzhki prototype//RU", "BEGIN:VEVENT",
    `UID:${b.at}-${club.id}@uchi-proto`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(start)}`, `DTEND:${f(end)}`,
    `SUMMARY:Пробное занятие — ${club.name.replace(/[,;]/g, " ")}`, `LOCATION:${club.address.replace(/[,;]/g, " ")}\\, Москва`,
    "DESCRIPTION:Время может измениться — клуб подтвердит его по телефону.", "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "probnoe-zanyatie.ics";
  a.click();
  URL.revokeObjectURL(url);
}

export function Done({ club, minutes }: { club: BookingClub & { slug: string }; minutes: number }) {
  const { address } = useAddress();
  const [b, setB] = useState<Booking | null | undefined>(undefined);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(`proto.booking.${club.id}`);
      setB(raw ? (JSON.parse(raw) as Booking) : null);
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

  const date = b.date ? new Date(`${b.date}T12:00:00`) : null;
  // номер не должен переноситься посередине
  const phone = <span style={{ whiteSpace: "nowrap" }}>{b.phone}</span>;
  const via = b.channel === "Звонок" ? <>позвоним на {phone}</> : <>напишем в {b.channel} на {phone}</>;
  const route = address
    ? `https://2gis.ru/moscow/directions/points/${address.lng},${address.lat}|${club.lng},${club.lat}`
    : `https://2gis.ru/moscow/geo/${club.lng},${club.lat}`;

  return (
    <div className="done">
      <h1 className="h1">{b.kind === "trial" ? (club.trial ? "Вы записаны на пробное занятие" : "Вы записаны на занятие") : "Вопрос отправлен"}</h1>
      <p className="muted t18">
        {b.kind === "trial" ? "Клуб подтвердит запись в течение часа — " : "Клуб ответит в течение дня — "}
        {via}
      </p>

      <div className="done-actions">
        {b.kind === "trial" && date ? (
          <button type="button" className="btn btn-outline btn-lg" onClick={() => downloadIcs(club, b, minutes)}>
            Добавить в календарь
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
