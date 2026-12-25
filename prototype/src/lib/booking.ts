import { formatPhone } from "./format";

export function canBookDate(day: Date, now = new Date()) {
  const earliest = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2);
  return day >= earliest;
}

// Родители указывают пожелание, которое затем подтверждает кружок.
export function canRequestTrial(day: Date, week: readonly ([number, number] | null)[], now = new Date()) {
  return canBookDate(day, now) && (day.getDay() === 1 || week[day.getDay()] != null);
}

export const PARTS = [
  { id: "morning", time: "9:00–12:00" },
  { id: "day", time: "12:00–16:00" },
  { id: "evening", time: "16:00–20:00" },
] as const;
export const CHANNELS = ["Звонок", "Telegram", "MAX", "WhatsApp"] as const;
export type Channel = typeof CHANNELS[number];

export const contactFields = {
  Звонок: { label: "Телефон для звонка", placeholder: "+7 (___) ___-__-__", error: "Введите номер телефона полностью" },
  WhatsApp: { label: "Телефон в WhatsApp", placeholder: "+7 (___) ___-__-__", error: "Введите номер WhatsApp полностью" },
  Telegram: { label: "Ник или телефон в Telegram", placeholder: "@username или +7…", error: "Укажите ник в Telegram или номер телефона" },
  MAX: { label: "Ссылка или телефон в MAX", placeholder: "https://max.ru/u/… или +7…", error: "Укажите ссылку на профиль в MAX или номер телефона" },
};

export function normalizeContact(channel: Channel, raw: string): string | null {
  const value = raw.trim();
  if (/^[+]?\d[\d ()-]*$/.test(value)) {
    const digits = value.replace(/\D/g, "");
    if (/^[78]\d{10}$/.test(digits)) return formatPhone(digits);
    if (/^\d{10}$/.test(digits) && !value.startsWith("+")) return formatPhone("7" + digits);
    return null;
  }
  if (channel === "Telegram") {
    const match = value.match(/^(?:@|(?:https?:\/\/)?t\.me\/)?([a-zA-Z][a-zA-Z0-9_]{4,31})\/?$/i);
    if (match) return "@" + match[1];
  }
  if (channel === "MAX") {
    const match = value.match(/^(?:https?:\/\/)?max\.ru\/u\/([a-zA-Z0-9_-]+)\/?$/i);
    if (match) return "https://max.ru/u/" + match[1];
  }
  return null;
}

const escapeIcs = (s: string) => s.replace(/([\\;,])/g, "\\$1").replace(/\r?\n|\r/g, "\\n");

export function calendarReminder(club: { id: string; name: string }, date: string, interval: string, at: number) {
  const stamp = new Date(at).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Uchi.ru//Kruzhki//RU", "BEGIN:VEVENT",
    `UID:${at}-${club.id}@uchi-proto`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${date.replace(/-/g, "")}`,
    "TRANSP:TRANSPARENT", "STATUS:TENTATIVE",
    `SUMMARY:Уточнить время занятия — ${escapeIcs(club.name)}`,
    `DESCRIPTION:Желаемое время — ${interval}. Точное время нужно согласовать с кружком.`,
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
}
