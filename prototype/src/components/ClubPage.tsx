"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { BookingChoice } from "./BookingChoice";
import { ClubAside, ClubTabs, Gallery } from "@/components/ClubParts";
import { ClubCard } from "@/components/ClubCard";
import { Crumbs, Header } from "@/components/Header";
import { ICheck, IGlobe, ITg, IVk, IWa } from "@/components/icons";
import { useData } from "@/lib/api";
import { asset, CATALOG_PATH, clubHref } from "@/lib/base";
import { Services } from "./Services";
import { CITY } from "@/lib/catalog";
import { ageText, rub } from "@/lib/format";
import { details, hoursText, tags } from "@/lib/mock";
import { useTitle } from "@/lib/useTitle";
import { NotFound, PageLoading } from "./PageStates";

export function LegacyClubPage() {
  const id = useSearchParams().get("id") ?? "";
  return <ClubPage id={id} legacy />;
}

export function ClubPage({ id, legacy = false }: { id: string; legacy?: boolean }) {
  const choice = useRef<HTMLDialogElement>(null);
  const showChoice = () => choice.current?.showModal();
  const data = useData();
  const c = data?.getClub(id) ?? null;
  useEffect(() => {
    if (legacy && c) window.location.replace(asset(clubHref(c.slug)));
  }, [legacy, c]);
  useTitle(c?.name);
  if (!data) return <PageLoading hint="club" />;
  if (!c) return <NotFound />;
  const { photosOf, similar, toItem } = data;
  const d = details(c);
  const confirmedAt = c.confirmedAt ?? (process.env.NODE_ENV === "development" ? "2026-12-12" : null);
  const confirmedDate = confirmedAt && new Date(confirmedAt);
  const rating = c.rating?.toFixed(1);
  const photos = photosOf(c);
  const sim = similar(c).map((x) => toItem(x));
  const waLink = c.wa ? `https://wa.me/${c.wa.replace(/\D/g, "")}` : null;
  const links = [
    { url: c.vk, label: "ВКонтакте", Icon: IVk },
    { url: waLink, label: "WhatsApp", Icon: IWa },
    { url: c.tg, label: "Telegram", Icon: ITg },
    { url: c.site, label: "Сайт", Icon: IGlobe },
  ];

  return (
    <>
      <div className="wrap">
        <Header hint="club" />
      </div>
      <main className="wrap">
        <div className="club">
          <div className="club-main">
            <Crumbs items={[{ href: "/", label: "Главная" }, { href: CATALOG_PATH, label: CITY.name }, { label: c.name }]} />
            <div className="club-heading">
              <h1 className="display club-title">
                {c.name}{rating && <span className="badge badge-inline" aria-label={`Рейтинг ${rating}`}>{rating}</span>}
              </h1>
              {confirmedDate && !isNaN(confirmedDate.getTime()) && (
                <p className="club-confirmed">
                  <ICheck size={24} />
                  <span>Организация подтвердила данные <time dateTime={confirmedAt ?? undefined}>
                    {confirmedDate.toLocaleDateString("ru-RU", { day: "numeric", month: "long", timeZone: "Europe/Moscow" })}
                  </time></span>
                </p>
              )}
            </div>
            <ClubTabs />

            <section id="about" className="block" style={{ paddingTop: 0 }}>
              <Gallery photos={photos} name={c.name} />
              <div className="facts">
                <div>
                  <h3>Адрес</h3>
                  <p>{c.address}, Москва</p>
                </div>
                <div>
                  <h3>Время работы</h3>
                  <p>{hoursText(d.week)}</p>
                </div>
                <div>
                  <h3>Возраст и пол</h3>
                  <p>
                    {ageText(c.ageMin, c.ageMax)}
                    <span className="dot">•</span>
                    {d.gender}
                  </p>
                </div>
                <div>
                  <h3>Стоимость и формат</h3>
                  <p>
                    от {rub(c.price)} за занятие<span className="dot">•</span>
                    {d.format}
                    {c.online && (
                      <>
                        <span className="dot">•</span>Есть онлайн
                      </>
                    )}
                  </p>
                </div>
                <div>
                  <h3>Контакты</h3>
                  <div className="socials">
                    {links.map(({ url, label, Icon }) => {
                      if (!url) return null;
                      const address = url.replace(/^https?:\/\//i, "").split(/[?#]/)[0]
                        .replace(/^(?:(?:www|m)\.)?(?:vk\.com|t\.me)\//i, "").replace(/\/$/, "") || label;
                      return (
                        <a key={label} href={url} target="_blank" rel="noreferrer" title={url} aria-label={`${label} — ${address}`}>
                          <Icon />
                          <span className="ellipsis">{address}</span>
                        </a>
                      );
                    })}
                    {!links.some(({ url }) => url) && <span className="muted">Через форму заявки</span>}
                  </div>
                </div>
                <div>
                  <h3>Направления</h3>
                  <div>
                    {tags(c).map((t) => (
                      <span key={t} className="tag">{t}</span>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section id="services" className="block">
              <h2 className="h3">Услуги</h2>
              <Services onApply={showChoice} photos={photos} details={d} />
            </section>

            <section id="team" className="block">
              <h2 className="h3">Команда</h2>
              <div className="team">
                {d.teachers.map((t) => (
                  <div key={t.name} className="person">
                    <span className="avatar" style={{ background: t.color }}>{t.initials}</span>
                    <div>
                      <b>{t.name}</b>
                      <p className="t14 muted">{t.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section id="description" className="block prose">
              <h2 className="h3">Описание</h2>
              {d.description.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </section>

            <section id="program" className="block prose">
              <h2 className="h3">Программа</h2>
              <h3>С чего начнёт ребёнок</h3>
              <p>{d.program.start}</p>
              <h3>Как проходят занятия</h3>
              <p>{d.program.practice}</p>
              <h3>Что получится в итоге</h3>
              <p>{d.program.result}</p>
            </section>
          </div>

          <ClubAside onApply={showChoice} club={{ id: c.id, trial: c.trial, name: c.name, address: c.address, lat: c.lat, lng: c.lng, photo: photos[0] ?? "" }} />
        </div>
        <BookingChoice ref={choice} clubId={c.id} trial={c.trial} />

        {sim.length > 0 && (
          <section className="section">
            <div className="section-head">
              <h2 className="h3">Похожие кружки</h2>
            </div>
            <div className="grid4">
              {sim.map((x) => (
                <ClubCard key={x.id} c={x} />
              ))}
            </div>
          </section>
        )}
      </main>
      <footer className="footer wrap">© 2026 UCHI.RU, ООО Учи.ру</footer>
    </>
  );
}
