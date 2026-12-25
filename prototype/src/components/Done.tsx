"use client";

import { useApplications } from "./Applications";
import { RewardSkeleton } from "./Skeleton";
import { ButtonLink } from "./Button";
import type { BookingClub } from "./Booking";
import { CATALOG_PATH, asset, clubHref, bookHref } from "@/lib/base";
const showRewards = false;
const rewards = [
  {
    id: "hat",
    title: "Онлайн-занятие с репетитором",
    href: "https://uchi.ru/products/l/repetitory",
  },
  {
    id: "eggs",
    title: "50 яиц\nна аккаунт",
    href: "https://uchi.ru/profile/students",
  },
  {
    id: "sale",
    title: "Скидка 90% на годовые пакеты",
    href: "https://uchi.ru/payments/products",
  },
];

export function Done({ club }: { club: BookingClub & { slug: string } }) {
  const { items } = useApplications();
  if (!items) return <RewardSkeleton />;
  const b = items.get(club.id);
  if (!b)
    return (
      <div className="done">
        <h1 className="h1">Заявка не найдена</h1>
        <p className="muted t18">В этом браузере нет заявки в этот кружок.</p>
        <div
          className="done-actions"
          style={{ maxWidth: 420, margin: "24px auto 0" }}
        >
          <ButtonLink href={bookHref(club.id)} large>
            Оставить заявку
          </ButtonLink>
          <ButtonLink href={clubHref(club.slug)} variant="outline" large>
            К кружку
          </ButtonLink>
        </div>
      </div>
    );

  return (
    <div className="rewards">
      <section className="reward-success">
        <span className="reward-tick">
          <img src={asset("/club/reward-tick.svg")} alt="" />
        </span>
        <h1 className="h1">Заявка отправлена</h1>
        <p>
          Кружок свяжется с вами
          {b.kind === "trial" && ", чтобы подтвердить запись"}
        </p>
        <ButtonLink href={CATALOG_PATH} variant="white">
          Вернуться на карту
        </ButtonLink>
      </section>
      {showRewards && (
        <>
          <h2 className="display">Заберите подарки</h2>
          <div className="reward-grid">
            {rewards.map(({ id, title, href }) => (
              <article key={id} className={`reward reward-${id}`}>
                <h3 className="display">{title}</h3>
                <img src={asset(`/club/reward-${id}.svg?v=2`)} alt="" />
                <ButtonLink
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Забрать — ${title}`}
                >
                  Забрать
                </ButtonLink>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
