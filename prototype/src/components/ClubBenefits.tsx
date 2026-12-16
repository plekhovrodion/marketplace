import { asset, bookHref } from "@/lib/base";
import { ButtonLink } from "./Button";

export function ClubBenefits({ trial, clubId }: { trial: boolean; clubId: string }) {
  const bonuses = [
    ...(trial ? ["Бесплатное пробное занятие"] : []),
    "Скидка 1000 ₽ на ежемесячный абонемент",
    "Первый урок с репетитором Учи.ру в подарок",
  ];
  return (
    <section className="bonuses">
      <img className="spark" src={asset("/club/spark.svg")} alt="" width={84} height={38} />
      <h2 className="h3">Бонусы при записи с Учи.ру</h2>
      {bonuses.map(text => <p key={text}><img src={asset("/club/check.svg")} width={24} height={24} alt="" />{text}</p>)}
      <ButtonLink href={bookHref(clubId)} variant="white" block className="btn-sweep">Оставить заявку</ButtonLink>
    </section>
  );
}
