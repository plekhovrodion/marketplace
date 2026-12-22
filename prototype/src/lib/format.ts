/** «1 500 ₽»: разряды — узкий неразрывный пробел (одинаково на сервере и в браузере), перед ₽ — неразрывный */
export const rub = (n: number) => `${Math.round(n).toLocaleString("ru-RU").replace(/[\s\u00a0\u202f]/g, "\u202f")}\u00a0₽`;

export function plural(n: number, one: string, few: string, many: string) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

export const ageText = (min: number, max: number) => `${min}–${max} ${plural(max, "год", "года", "лет")}`;

export function minutes(m: number) {
  if (m < 60) return `${m} мин`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} ч ${r} мин` : `${h} ч`;
}

export const MONTHS = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
export const MONTHS_NOM = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"];
export const WD = ["Вс", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];

const weekdays = ["Воскресенье", "Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота"];
export const dayLong = (d: Date) => `${weekdays[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;

/** +7 (916) 123-45-67 из любого набора цифр */
export function formatPhone(raw: string) {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("8")) d = "7" + d.slice(1);
  if (!d.startsWith("7")) d = "7" + d;
  d = d.slice(0, 11);
  const p = d.slice(1);
  let out = "+7";
  if (p.length) out += ` (${p.slice(0, 3)}`;
  if (p.length >= 3) out += ")";
  if (p.length > 3) out += ` ${p.slice(3, 6)}`;
  if (p.length > 6) out += `-${p.slice(6, 8)}`;
  if (p.length > 8) out += `-${p.slice(8, 10)}`;
  return out;
}
export const phoneDigits = (s: string) => s.replace(/\D/g, "").length;
