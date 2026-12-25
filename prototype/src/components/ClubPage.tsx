"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { BackToTop, ClubAddress, ClubTabs, Gallery, Team, Schedule } from "@/components/ClubParts";
import { ClubCard } from "@/components/ClubCard";
import { Header } from "@/components/Header";
import { useData } from "@/lib/api";
import { asset, CATALOG_PATH, clubHref } from "@/lib/base";
import { Services } from "./Services";
import { ClubBenefits } from "./ClubBenefits";
import type { Club } from "@/lib/catalog";
import { ageText, rub } from "@/lib/format";
import { details, hoursText, tags } from "@/lib/mock";
import { useTitle } from "@/lib/useTitle";
import { DataError, NotFound, PageLoading } from "./PageStates";
import { profile } from "@/lib/profile";
import "./club.css";

function Contacts({ c }: { c: Club }) {
  const icon = (name: string, alt: string) => <img className={name + "-icon"} width={24} height={24} alt={alt} src={asset(`/club/${name}.svg`)} />;
  const label = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
  if (!c.vk && !c.max && !c.email && !c.rutube && !c.site) return null;
  return (
    <section id="contacts">
      <h2 className="h3">Контакты</h2>
      <div className="contacts">
        {c.vk && <a target="_blank" rel="noreferrer" href={c.vk}>{icon("vk", "ВКонтакте")}{label(c.vk).replace(/^vk\.com\//, "")}</a>}
        {c.max && <a target="_blank" rel="noreferrer" href={c.max}>{icon("max", "MAX")}{label(c.max).replace(/^max\.ru\//, "")}</a>}
        {c.email && <a href={`mailto:${c.email}`}>{icon("mail", "Почта")}{c.email}</a>}
        {c.rutube && <a target="_blank" rel="noreferrer" href={c.rutube}>{icon("rutube", "RUTUBE")}{label(c.rutube)}</a>}
        {c.site && <a target="_blank" rel="noreferrer" href={c.site}>{icon("web", "Сайт")}{label(c.site)}</a>}
      </div>
    </section>
  );
}

export function LegacyClubPage() {
  const id = useSearchParams()!.get("id") ?? "";
  return <ClubPage id={id} legacy />;
}

export function ClubPage({ id, legacy = false }: { id: string; legacy?: boolean }) {
  const data = useData();
  const c = data?.getClub(id) ?? null;
  useEffect(() => {
    if (legacy && c) window.location.replace(asset(clubHref(c.slug)));
  }, [legacy, c]);
  useTitle(c?.name);
  if (data === undefined) return <DataError />;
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

      <Header hint="club" back={CATALOG_PATH} />
      <main>
        <div className="club">
          <div className="club-main" key={c.id}>
            <div className="profile-heading">
              <h1 className="h1">{c.name}</h1>
            </div>
            <Gallery photos={photos} name={c.name} />
            <ClubTabs showAddress={!!c.address.trim()} showContacts={!!(c.vk || c.max || c.email || c.rutube || c.site)} />
            <section id="about">
              <h2 className="h3">Основное</h2>
              <div className="facts">
                <div><p className="fact-label">Время работы</p>{hours}</div>
                <div><p className="fact-label">Возраст и пол</p>{ageText(c.ageMin, c.ageMax)} • {d.gender}</div>
                <div><p className="fact-label">Направления</p>{info.directions ?? tags(c).join(" • ")}</div>
                <div><p className="fact-label">Стоимость и формат</p>от {rub(c.price)} за занятие • {info.format}{c.online && " • Есть онлайн"}</div>
              </div>
            </section>
            <Contacts c={c} />
            {!!c.address.trim() && <ClubAddress club={{ id: c.id, slug: c.slug, name: c.name, address: c.address, lat: c.lat, lng: c.lng, hours }} />}
            <section id="services">
              <h2 className="h3">Услуги</h2>
              <Services services={info.services} />
            </section>
            <Team people={info.team} />
            <Schedule rows={info.rows} />
            <section id="description"><h2 className="h3">Описание</h2>{info.description}</section>
          </div>
          <aside className="aside"><ClubBenefits trial={c.trial} clubId={c.id} /></aside>
        </div>
        {sim.length > 0 && (
          <section className="section">
            <div className="section-head"><h2 className="h3">Похожие кружки рядом</h2></div>
            <div className="grid4">{sim.map(x => <ClubCard key={x.id} c={x} />)}</div>
          </section>
        )}
      </main>
      <BackToTop />
      <footer>© 2026 UCHI.RU, ООО Учи.ру <span className="muted">Демонстрационные данные</span></footer>
    </div>
  );
}
