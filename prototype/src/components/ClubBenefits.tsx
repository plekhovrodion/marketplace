import { ICheck } from "./icons";

export function ClubBenefits({ trial }: { trial: boolean }) {
  return (
    <section className="club-benefits" aria-labelledby="benefits-title">
      <h2 className="h3" id="benefits-title">Ваша выгода</h2>
      <ul>
        {trial && <li><ICheck size={24} />Бесплатное пробное занятие</li>}
        <li><ICheck size={24} />Специальная цена от Учи.ру</li>
        <li><ICheck size={24} />Первый урок с репетитором Учи.ру в подарок</li>
      </ul>
    </section>
  );
}
