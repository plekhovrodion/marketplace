import { SentLabel } from "@/components/Applications";
import { Header } from "@/components/Header";
import { useEffect, useRef } from "react";
import {
  ClubAddress,
  ClubTabs,
  Gallery,
  Schedule,
  Team,
} from "@/components/ClubParts";
import { Services } from "@/components/Services";
import { ClubBenefits } from "@/components/ClubBenefits";
import { asset } from "@/lib/base";
import { rub } from "@/lib/format";
import { experience, publicContacts, schedule, teacher } from "./presentation";
import type { Club } from "../model";
import "@/components/club.css";

export default function Preview({
  club: c,
  publicId,
}: {
  club: Club;
  publicId?: string;
}) {
  const benefits = useRef<HTMLElement>(null);
  useEffect(() => {
    const box = benefits.current;
    if (!box) return;
    const observer = new ResizeObserver(([entry]) =>
      box.style.setProperty(
        "--benefits-height",
        entry.contentRect.height + "px",
      ),
    );
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  const name = c.name.trim() || "Без названия";
  const photos = [c.cover, ...c.photos].filter(Boolean);
  const contacts = publicContacts(c);
  const people = c.team.map(({ fields: f }) => ({
    name: f["Имя и фамилия"],
    role: f["Должность"],
    photo: f["Фото"],
    experience: experience(f["Опыт, лет"]),
    education: f["Образование"],
    bio: f["О сотруднике"],
  }));
  const services = c.services.map((entry) => {
    const f = entry.fields;
    return {
      title: f["Название"],
      subtitle: f["Короткое описание"] || "",
      price: +f["Цена, ₽"],
      lessons: +f["Сколько занятий"],
      teacher: teacher(c, entry),
      photo: 0,
    };
  });
  const rows = schedule(c).map((s) => s.row);
  const age =
    c.minAge && c.maxAge
      ? c.minAge + "–" + c.maxAge + " лет"
      : c.minAge
        ? "от " + c.minAge + " лет"
        : c.maxAge
          ? "до " + c.maxAge + " лет"
          : "";
  const format =
    c.format === "В группах" && c.capacity
      ? "В группах до " + c.capacity + " человек"
      : c.format;
  const facts = [
    ["Время работы", c.hours],
    ["Возраст и пол", [age, c.audience].filter(Boolean).join(" • ")],
    ["Направления", c.directions.join(" • ")],
    [
      "Стоимость и формат",
      [c.price && "от " + rub(+c.price) + " за занятие", format, c.location]
        .filter(Boolean)
        .join(" • "),
    ],
  ].filter(([, value]) => value);
  const sections = [
    facts.length ? "about" : "",
    contacts.length ? "contacts" : "",
    c.address ? "address" : "",
    services.length ? "services" : "",
    people.length ? "team" : "",
    rows.length ? "schedule" : "",
    c.description ? "description" : "",
  ].filter(Boolean);
  return (
    <div className={publicId ? "profile wrap" : "profile wrap cab-preview"}>
      <main>
        <div className="club">
          <div className="club-main">
            <div className="profile-heading">
              {publicId && (
                <Header
                  hint="club"
                  back={"/catalog/?focus=" + encodeURIComponent(publicId)}
                />
              )}
              <h1 className="h1">
                {name}
                {publicId && <SentLabel clubId={publicId} />}
              </h1>
            </div>
            <Gallery photos={photos} name={name} source={(url) => url} />
            {!!sections.length && (
              <ClubTabs visible={sections} showContacts={!!contacts.length} />
            )}
            {!!facts.length && (
              <section id="about">
                <h2 className="h3">Основное</h2>
                <div className="facts">
                  {facts.map(([label, value]) => (
                    <div key={label}>
                      <p className="fact-label">{label}</p>
                      {value}
                    </div>
                  ))}
                </div>
              </section>
            )}
            {!!contacts.length && (
              <section id="contacts">
                <h2 className="h3">Контакты</h2>
                <div className="contacts">
                  {contacts.map(({ icon, text, href, kind }, i) => (
                    <a
                      key={i}
                      href={href}
                      target={href.startsWith("http") ? "_blank" : undefined}
                      rel="noreferrer"
                    >
                      <img
                        width={24}
                        height={24}
                        src={asset("/club/" + icon + ".svg")}
                        alt={kind}
                      />
                      {text}
                    </a>
                  ))}
                </div>
              </section>
            )}
            {c.address &&
              (c.point ? (
                <ClubAddress
                  club={{
                    ...c.point,
                    id: c.point.catalogId || "admin-" + c.id,
                    name,
                    slug: "",
                    address: c.address,
                    hours: c.hours,
                  }}
                />
              ) : (
                <section id="address">
                  <h2 className="h3">Адрес</h2>
                  {c.address}
                </section>
              ))}
            {!!services.length && (
              <section id="services">
                <h2 className="h3">Услуги</h2>
                <Services services={services} />
              </section>
            )}
            {!!people.length && <Team people={people} />}
            {!!rows.length && <Schedule rows={rows} />}
            {c.description && (
              <section id="description">
                <h2 className="h3">Описание</h2>
                <p style={{ whiteSpace: "pre-line" }}>{c.description}</p>
              </section>
            )}
          </div>
          <aside ref={benefits} className="aside">
            <ClubBenefits
              clubId={publicId ?? c.id}
              bookable={!!publicId}
              trial={c.trial === "Бесплатное"}
              preview={{
                offers: [c.offer, ...(c.offers ?? [])],
                paid:
                  c.trial === "Платное"
                    ? "Пробное занятие" +
                      (c.trialPrice ? " за " + rub(+c.trialPrice) : "")
                    : "",
              }}
            />
          </aside>
        </div>
      </main>
      <footer>© 2026 UCHI.RU, ООО Учи.ру</footer>
    </div>
  );
}
