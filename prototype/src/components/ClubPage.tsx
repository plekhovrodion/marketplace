// Страница кружка собирается при сборке: всё содержимое — в HTML, без JS.
import { ClubAside, ClubTabs, Gallery } from "@/components/ClubParts";
import { ClubCard } from "@/components/ClubCard";
import { Header } from "@/components/Header";
import { ICheck, IGlobe, ITg, IVk, IWa } from "@/components/icons";
import { Breadcrumbs, Faq, Footer, JsonLd, LinkGroups } from "@/components/Seo";
import { photoUrl, type Club } from "@/lib/catalog";
import { orgHref } from "@/lib/base";
import { photosOf, similar, toItem } from "@/lib/data";
import { ageText, rub } from "@/lib/format";
import { details, hoursText, tags } from "@/lib/mock";
import { catCrumb, cityCrumb, clubFaq, clubLd, clubLinks, crumbs, isDupName, updatedText } from "@/lib/seo";

export function ClubPage({ c }: { c: Club }) {
  const d = details(c);
  const photos = photosOf(c);
  const sim = similar(c).map((x) => toItem(x));
  const waLink = c.wa ? `https://wa.me/${c.wa.replace(/\D/g, "")}` : null;

  return (
    <>
      <div className="wrap">
        <Header />
      </div>
      <main className="wrap">
        <div className="club">
          <div className="club-main">
            <Breadcrumbs items={crumbs(cityCrumb(), catCrumb(c.cats[0]), { label: c.name })} self={orgHref(c.slug)} />
            <JsonLd data={clubLd(c)} />
            <h1 className="display club-title">
              {c.name}
              {/* у сетей одно название — адрес делает заголовок уникальным */}
              {isDupName(c) && <span className="club-title-sub">{c.address}</span>}
            </h1>
            <div className="club-sub">
              <span className="badge badge-inline tip" tabIndex={0}>
                {c.rating.toFixed(1)}
                <span className="tip-box" role="tooltip">
                  <b>Оценка Учи.ру</b>
                  Рассчитываем по отзывам родителей и проверке кружка
                </span>
              </span>
              {c.trial && (
                <span className="trial-tag" style={{ fontSize: 16 }}>
                  <ICheck /> Бесплатное пробное занятие
                </span>
              )}
            </div>
            <ClubTabs />

            <section id="about" className="block" style={{ paddingTop: 0 }}>
              <Gallery photos={photos} name={c.name} />
              <div className="facts" style={{ borderBottom: 0, paddingBottom: 0 }}>
                <div>
                  <p className="fact-label">Адрес</p>
                  <p>{c.address}, Москва</p>
                </div>
                <div>
                  <p className="fact-label">Время работы</p>
                  <p>{hoursText(d.week)}</p>
                </div>
                <div>
                  <p className="fact-label">Возраст и пол</p>
                  <p>
                    {ageText(c.ageMin, c.ageMax)}
                    <span className="dot">•</span>
                    {d.gender}
                  </p>
                </div>
                <div>
                  <p className="fact-label">Стоимость и формат</p>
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
                  <p className="fact-label">Контакты</p>
                  <div className="socials">
                    {c.vk && <a href={c.vk} target="_blank" rel="noreferrer" aria-label="ВКонтакте"><IVk /></a>}
                    {waLink && <a href={waLink} target="_blank" rel="noreferrer" aria-label="WhatsApp"><IWa /></a>}
                    {c.tg && <a href={c.tg} target="_blank" rel="noreferrer" aria-label="Telegram"><ITg /></a>}
                    {c.site && <a href={c.site} target="_blank" rel="noreferrer" aria-label="Сайт"><IGlobe /></a>}
                    {!c.vk && !waLink && !c.tg && !c.site && <span className="muted">Через форму заявки</span>}
                  </div>
                </div>
                <div>
                  <p className="fact-label">Направления</p>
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
              <div className="services">
                {d.services.map((s) => (
                  <div key={s.title} className="service">
                    <div className="service-photo">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {photos.length > 0 && <img src={photoUrl(photos[(s.photo + 1) % photos.length])} alt={`${s.title} в «${c.name}»`} width={480} height={360} loading="lazy" decoding="async" />}
                    </div>
                    <b>{s.title}</b>
                    <p className="t14 muted">{s.subtitle}</p>
                    <p style={{ marginTop: 4 }}>
                      <b style={{ display: "inline" }}>{rub(s.price)}</b> <span className="t14 muted">{s.lessons} занятий</span>
                    </p>
                  </div>
                ))}
              </div>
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
              {d.program.map((p) => (
                <p key={p}>{p}</p>
              ))}
              <p className="t14 muted">Расписание и цены обновлены {updatedText()}</p>
            </section>

            <div className="block">
              <Faq items={clubFaq(c)} />
            </div>
          </div>

          <ClubAside club={{ id: c.id, slug: c.slug, name: c.name, address: c.address, lat: c.lat, lng: c.lng, trial: c.trial, photo: photos[0] ?? "" }} />
        </div>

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
        <section className="section">
          <LinkGroups groups={clubLinks(c)} />
        </section>
      </main>
      <Footer />
    </>
  );
}
