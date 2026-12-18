"use client";

import { useEffect, useState } from "react";
import { asset, bookHref } from "@/lib/base";
import { ButtonLink } from "./Button";

const DEMO_DURATION = 4 * 24 * 60 * 60 * 1000;
const DEADLINE_KEY = "proto.promotionDeadline";

function PromotionTimer() {
  const [remaining, setRemaining] = useState<number | null>(null);
  useEffect(() => {
    const configured = Date.parse(process.env.NEXT_PUBLIC_PROMO_END_AT ?? "");
    let deadline = configured;
    if (!Number.isFinite(deadline)) {
      deadline = Date.now() + DEMO_DURATION;
      try {
        const saved = Number(localStorage.getItem(DEADLINE_KEY));
        if (Number.isFinite(saved) && saved > 0) deadline = saved;
        else localStorage.setItem(DEADLINE_KEY, String(deadline));
      } catch {
        // Отсчёт работает и при недоступном хранилище.
      }
    }
    const tick = () => setRemaining(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const total = remaining ?? DEMO_DURATION / 1000;
  const days = Math.floor(total / 86400);
  const hours = Math.floor(total / 3600) % 24;
  const minutes = Math.floor(total / 60) % 60;
  const seconds = total % 60;
  const units = [days, hours, minutes, seconds];
  return (
    <div className="promotion-timer" role="timer"
      aria-label={`До конца акции ${days} дн. ${hours} ч. ${minutes} мин. ${seconds} сек.`}>
      {units.map((value, index) => (
        <span className="timer-unit" key={index} aria-hidden="true">
          {index > 0 && <span className="timer-separator">:</span>}
          {String(value).padStart(2, "0").split("").map((digit, position) => <span className="timer-digit" key={position}>{digit}</span>)}
        </span>
      ))}
    </div>
  );
}

export function ClubBenefits({ trial, clubId }: { trial: boolean; clubId: string }) {
  const parentBenefits = [
    ...(trial ? ["Бесплатное пробное занятие"] : []),
    "Скидка 1000 ₽ на ежемесячный абонемент",
    "Скидки 90% на годовые пакеты Учи.ру",
  ];
  const childBenefits = [
    "50 яиц за оставление заявки",
    "3 онлайн-занятия с репетитором Учи.ру в подарок",
  ];
  return (
    <section className="bonuses">
      <span className="benefits-shimmer btn-sweep" aria-hidden="true" />
      <img className="benefit-mascot" src={asset("/club/sony.svg")} alt="" width={116} height={115} />
      <div className="benefits-body">
        <div className="benefits-heading">
          <h2 className="h3">Только при записи с Учи.ру</h2>
          <PromotionTimer />
        </div>
        {[
          { title: "Для родителя", items: parentBenefits },
          { title: "Для ребёнка", items: childBenefits },
        ].map(({ title, items }) => (
          <div className="benefits-list" key={title}>
            <h3>{title}</h3>
            {items.map(text => <p key={text}><img src={asset("/club/benefit-check.svg")} width={24} height={24} alt="" />{text}</p>)}
          </div>
        ))}
      </div>
      <ButtonLink href={bookHref(clubId)} variant="white" block>Оставить заявку</ButtonLink>
    </section>
  );
}
