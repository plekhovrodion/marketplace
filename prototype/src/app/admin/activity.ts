import { demo } from "./model";
import type { Channel } from "@/lib/booking";

export const results = ["Записались", "Нет ответа", "Отказ"] as const;
export type Result = (typeof results)[number];
export type Changes = Partial<Record<number, Result>>;
// Calendar days are UTC day numbers, independent of the viewer's time zone.
export const dayMs = 86400000;
export type DateRange = { start: number; end: number };
// Anchor the 30-day demo to today's date in Moscow.
const today = Math.floor((Date.now() + 3 * 3600000) / dayMs);
const firstDay = today - 29;
export const fullRange = { start: firstDay, end: firstDay + 29 };
const periods = [0, 7, 14, 21].map((offset, i) => ({
  start: firstDay + offset,
  end: i === 3 ? fullRange.end : firstDay + offset + 6,
}));

export function rangeLabel({ start, end }: DateRange, year = false) {
  const from = new Date(start * dayMs),
    to = new Date(end * dayMs);
  const format = (date: Date) =>
    date.toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    });
  const prefix =
    start === end
      ? ""
      : from.getUTCMonth() === to.getUTCMonth()
        ? from.getUTCDate() + "–"
        : format(from) +
          (year && from.getUTCFullYear() !== to.getUTCFullYear()
            ? " " + from.getUTCFullYear()
            : "") +
          " — ";
  return prefix + format(to) + (year ? " " + to.getUTCFullYear() : "");
}
// Demo impressions by organisation and reporting interval.
export const traffic = [
  [90, 130, 170, 130],
  [42, 56, 70, 42],
  [30, 36, 48, 41],
  [19, 26, 33, 22],
  [15, 20, 26, 19],
  [10, 15, 20, 15],
  [8, 12, 14, 14],
  [8, 8, 13, 11],
  [6, 7, 12, 10],
].map((views, i) => ({ views, club: demo[[3, 0, 1, 2, 4, 5, 6, 7, 8][i]] }));
const parents = [
  "Анна Лебедева",
  "Михаил Орлов",
  "Родион Плехов",
  "Мария Орлова",
  "Илья Белов",
  "Анна Волкова",
  "Олег Соколов",
  "Вера Иванова",
  "Елена Морозова",
  "Павел Попов",
  "Ольга Лебедева",
  "Андрей Крылов",
  "Ирина Никитина",
  "Ольга Новикова",
  "Максим Ильин",
  "Антон Павлов",
  "Виктория Соколова",
  "Анна Смирнова",
  "Вера Макарова",
  "Пётр Фёдоров",
  "Елена Белова",
  "Глеб Морозов",
  "Евгения Баранова",
  "Ирина Сергеева",
  "Ольга Павлова",
  "Владимир Котов",
  "Фёдор Волков",
  "Валерия Игнатова",
  "Лев Петров",
];
const orgs = [
  1, 2, 0, 3, 4, 7, 8, 1, 2, 5, 6, 0, 0, 1, 2, 0, 0, 3, 0, 0, 1, 2, 0, 0, 0, 4,
  1, 0, 0,
];
const daysAgo = [
  0, 0, 0, 0, 1, 1, 2, 9, 10, 11, 12, 12, 13, 13, 14, 15, 15, 16, 17, 18, 19,
  20, 21, 22, 23, 24, 26, 27, 29,
];
const times = [
  "12:40",
  "11:25",
  "10:14",
  "09:49",
  "18:40",
  "16:25",
  "14:05",
  "12:30",
  "17:10",
  "11:20",
  "15:45",
  "10:10",
];
// Preferences supplied with demo requests, independent of the follow-up status.
const trialPreferences: Partial<Record<number, string>> = {
  1024: "В четверг, 9:00–12:00",
  1023: "В будни после 16:00",
  1021: "В выходные до 12:00",
  1019: "В будни после 16:00",
  1014: "В субботу после 14:00",
  1011: "В будни после 16:00",
  1008: "В выходные до 12:00",
  1005: "В будни после 16:00",
  1001: "В субботу после 14:00",
};
export function requests(changes: Changes) {
  return parents.map((parent, i) => {
    const number = 1026 - i;
    const club = traffic[orgs[i]].club;
    const day = today - daysAgo[i];
    const time = times[i % times.length];
    const date =
      new Date(day * dayMs).toLocaleDateString("ru-RU", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }) +
      ", " +
      time;
    const contact =
      i === 2
        ? "@rodion_demo"
        : i === 4
          ? "@ilya_demo22"
          : i % 6 === 1
            ? "@parent_demo" + number
            : "+7 900 000-" +
              String(number).slice(0, 2) +
              "-" +
              String(number).slice(-2);
    const status =
      changes[number] ??
      (i === 1 ? "Записались" : i < 7 ? "Новая" : results[(i - 7) % 3]);
    const trial = trialPreferences[number];
    const channel: Channel =
      i === 2 || i === 4 || i % 6 === 1
        ? "Telegram"
        : (["Звонок", "MAX", "WhatsApp"] as const)[i % 3];
    return { number, parent, club, day, date, contact, channel, status, trial };
  });
}
export type RequestRow = ReturnType<typeof requests>[number];
export const fee = 200;
// Spread each demo total evenly over its days, preserving totals across splits.
function viewsInRange(views: number[], range: DateRange) {
  return periods.reduce((sum, { start, end }, index) => {
    const cumulative = (exclusive: number) =>
      Math.round(
        (views[index] *
          Math.max(0, Math.min(exclusive - start, end - start + 1))) /
          (end - start + 1),
      );
    return sum + cumulative(range.end + 1) - cumulative(range.start);
  }, 0);
}
export type Granularity = "day" | "week" | "month";

function chartIntervals(range: DateRange, granularity: Granularity) {
  const intervals: DateRange[] = [];
  let start = range.start;
  for (let day = start; day <= range.end; day++) {
    const next = new Date((day + 1) * dayMs);
    if (
      day === range.end ||
      granularity === "day" ||
      (granularity === "week" && next.getUTCDay() === 1) ||
      (granularity === "month" && next.getUTCDate() === 1)
    ) {
      intervals.push({ start, end: day });
      start = day + 1;
    }
  }
  return intervals;
}

export function totals(
  rows: RequestRow[],
  org: string,
  period: number | DateRange,
  granularity: Granularity = "day",
) {
  const groups = traffic.filter((t) => !org || t.club.id === org);
  const range =
    typeof period === "number" ? (periods[period] ?? fullRange) : period;
  const filtered = rows.filter(
    (r) =>
      (!org || org === r.club.id) && r.day >= range.start && r.day <= range.end,
  );
  const byOrg = groups.map(({ club, views }) => ({
    club,
    visits: viewsInRange(views, range),
    count: filtered.filter((row) => row.club.id === club.id).length,
  }));
  const chart = chartIntervals(range, granularity).map((interval) => ({
    day: interval.start,
    label: rangeLabel(interval),
    visits: groups.reduce((sum, g) => sum + viewsInRange(g.views, interval), 0),
    count: filtered.filter(
      (row) => row.day >= interval.start && row.day <= interval.end,
    ).length,
  }));
  return {
    byOrg,
    chart,
    filtered,
    count: filtered.length,
    visits: chart.reduce((sum, g) => sum + g.visits, 0),
  };
}
