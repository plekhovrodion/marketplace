"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { ClubAside, ClubTabs, Gallery, Team, Schedule } from "@/components/ClubParts";
import { ClubCard } from "@/components/ClubCard";
import { Crumbs, Header } from "@/components/Header";
import { ITg, IWa } from "@/components/icons";
import { useData } from "@/lib/api";
import { asset, CATALOG_PATH, clubHref } from "@/lib/base";
import { Services } from "./Services";
import type { Club } from "@/lib/catalog";
import { ageText, formatPhone, rub } from "@/lib/format";
import { details, hoursText, tags } from "@/lib/mock";
import { useTitle } from "@/lib/useTitle";
import { NotFound, PageLoading } from "./PageStates";
import { profile } from "@/lib/profile";
import "./club.css";

function Contacts({ c }: { c: Club }) {
  const icon = (name: string, alt: string) => <img className={name + "-icon"} width={20} height={20} alt={alt} src={asset(`/club/${name}.svg`)} />;
  const label = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  if (!c.vk && !c.max && !c.email && !c.rutube && !c.tg && !c.wa && !c.phone && !c.site) return null;
  return (
    <div>
      <p className="fact-label">Контакты</p>
      <div className="contacts">
        {c.vk && <a target="_blank" rel="noreferrer" href={c.vk}>{icon("vk", "ВКонтакте")}{label(c.vk).replace(/^vk\.com\//, "")}</a>}
        {c.max && <a target="_blank" rel="noreferrer" href={c.max}>{icon("max", "MAX")}{label(c.max).replace(/^max\.ru\//, "")}</a>}
        {c.email && <a href={`mailto:${c.email}`}>{icon("mail", "Почта")}{c.email}</a>}
        {c.rutube && <a target="_blank" rel="noreferrer" href={c.rutube}>{icon("rutube", "RUTUBE")}{label(c.rutube)}</a>}
        {c.tg && <a target="_blank" rel="noreferrer" href={c.tg}><ITg />{label(c.tg).replace(/^t\.me\/(s\/)?/, "")}</a>}
        {c.wa && <a href={`https://wa.me/${c.wa.replace(/\D/g, "")}`}><IWa />WhatsApp</a>}
        {c.phone && <a href={`tel:+${c.phone.replace(/\D/g, "")}`}>{icon("phone", "Телефон")}{formatPhone(c.phone)}</a>}
        {c.site && <a target="_blank" rel="noreferrer" href={c.site}>{icon("web", "Сайт")}{label(c.site)}</a>}
      </div>
    </div>
  );
}

export function LegacyClubPage() {
  const id = useSearchParams().get("id") ?? "";
  return <ClubPage id={id} legacy />;
}

export function ClubPage({ id, legacy = false }: { id: string; legacy?: boolean }) {
  const data = useData();
  const c = data?.getClub(id) ?? null;
  useEffect(() => {
    if (legacy && c) window.location.replace(asset(clubHref(c.slug)));
  }, [legacy, c]);
  useTitle(c?.name);
  if (!data) return <PageLoading hint="club" />;
  if (!c) return <NotFound />;
  const { galleryFor, similar, toItem } = data;
  const d = details(c);
  const info = profile(c, d);
  const photos = galleryFor(c);
  const sim = similar(c).map(x => toItem(x));
  const hours = hoursText(d.week);
  return (
    <div className="profile wrap">
      <Header hint="club" />
      <main>
        <div className="club">
          <div className="club-main">
            <div className="profile-heading">
              <Crumbs items={[{ label: "Главная", href: "/" }, { label: "Кружки в Москве", href: CATALOG_PATH }, { label: c.name }]} />
              <h1 className="h1">{c.name}</h1>
              <p title="Демонстрационный статус прототипа"><img src={asset("/club/verified.svg")} width={24} height={24} alt="" />Организация следит за актуальностью данных</p>
            </div>
            <Gallery photos={photos} name={c.name} />
            <ClubTabs />
            <section id="about">
              <h2 className="h3">О кружке</h2>
              <div className="facts">
                <div><p className="fact-label">Время работы</p>{hours}</div>
                <div><p className="fact-label">Возраст и пол</p>{ageText(c.ageMin, c.ageMax)} • {d.gender}</div>
                <div><p className="fact-label">Направления</p>{info.directions ?? tags(c).join(" • ")}</div>
                <div><p className="fact-label">Стоимость и формат</p>от {rub(c.price)} за занятие • {info.format}{c.online && " • Есть онлайн"}</div>
                <Contacts c={c} />
              </div>
            </section>
            <section id="services">
              <h2 className="h3">Услуги</h2>
              <Services services={info.services} />
            </section>
            <Team people={info.team} />
            <Schedule rows={info.rows} />
            <section id="description"><h2 className="h3">Описание</h2>{info.description}</section>
          </div>
          <ClubAside club={{ id: c.id, slug: c.slug, name: c.name, address: c.address, lat: c.lat, lng: c.lng, trial: c.trial, hours }} />
        </div>
        {sim.length > 0 && (
          <section className="section">
            <div className="section-head"><h2 className="h3">Похожие кружки рядом</h2></div>
            <div className="grid4">{sim.map(x => <ClubCard key={x.id} c={x} />)}</div>
          </section>
        )}
      </main>
      <footer>© 2026 UCHI.RU, ООО Учи.ру <span className="muted">Демонстрационные данные</span></footer>
    </div>
  );
}
