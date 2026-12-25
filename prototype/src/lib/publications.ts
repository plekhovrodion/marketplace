"use client";
import { useEffect, useState } from "react";
import {
  records,
  publicationId,
  watchPublications,
  type Club as Profile,
} from "@/app/admin/model";
import { publicContacts } from "@/app/admin/editor/presentation";
import { selectedLessonOptions } from "@/app/admin/editor/lessonOptions";
import { CATEGORIES, type Club } from "./catalog";

export function catalogClub(id: string, c: Profile): Club {
  if (!c.point) throw new Error("Не указан адрес на карте");
  const contacts = publicContacts(c);
  const link = (icon: string) =>
    contacts.find((item) => item.icon === icon)?.href ?? null;
  const cats = c.directions.map(
    (name) => CATEGORIES.find((k) => k.name === name)?.slug ?? name,
  );
  return {
    id,
    slug: id,
    name: c.name.trim(),
    address: c.address,
    lat: c.point.lat,
    lng: c.point.lng,
    cats,
    keywords: [...c.keywords, ...c.directions],
    hours: c.hours,
    ageMin: +c.minAge,
    ageMax: +c.maxAge,
    price: +c.price,
    individual: selectedLessonOptions("format", c.format).includes("Индивидуально"),
    online: selectedLessonOptions("location", c.location).includes("Онлайн"),
    trial: c.trial === "Бесплатное",
    trialPrice:
      c.trial === "Платное" && +c.trialPrice > 0 ? +c.trialPrice : undefined,
    rating: null,
    reviews: null,
    photoSet: "",
    photos: [c.cover, ...c.photos].filter(Boolean),
    phone: link("phone")?.slice(4) ?? null,
    site: link("web"),
    vk: link("vk"),
    max: link("max"),
    rutube: link("rutube"),
    email: link("mail")?.slice(7) ?? null,
    tg: null,
    wa: null,
  };
}
export async function publications() {
  const groups = await Promise.all(
    [false, true].map(async (empty) => {
      const rows = await records(empty);
      return rows.map((row) => ({
        ...row,
        id: row.ownerSnapshot
          ? publicationId(false, row.id.slice("owner:".length), "owner")
          : publicationId(empty, row.id),
      }));
    }),
  ).catch(() => [[], []]);
  const rows = groups.flat();
  const local = rows.flatMap((row) => {
    const c = row.live;
    return c?.point ? [catalogClub(row.id, c)] : [];
  });
  return { local, rows };
}

export function usePublications() {
  const [data, setData] = useState<Awaited<ReturnType<typeof publications>>>();
  useEffect(() => {
    let seq = 0;
    function refresh() {
      const key = ++seq;
      publications().then((next) => {
        if (key !== seq) return;
        setData(next);
      });
    }
    refresh();
    const stop = watchPublications(refresh);
    return () => {
      seq++;
      stop();
    };
  }, []);
  return data;
}
