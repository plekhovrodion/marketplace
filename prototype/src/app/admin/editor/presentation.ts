import type { Club, Entry } from "../model";
import type { Lesson } from "@/lib/profile";
import { formatPhone, plural } from "@/lib/format";
export const weekdays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
export function teacher(club: Club, entry: Entry) {
  const service = club.services.find((s) => s.id === entry.fields["Услуга"]);
  const id = entry.fields["Преподаватель"] || service?.fields["Преподаватель"];
  return club.team.find((t) => t.id === id)?.fields["Имя и фамилия"] || "";
}
export function schedule(club: Club) {
  return club.lessons
    .flatMap((entry) => {
      const f = entry.fields;
      const service = club.services.find((s) => s.id === f["Услуга"]);
      return f["Дни недели"].split(", ").map((day) => {
        const row: Lesson = [
          weekdays.indexOf(day),
          f["Начало"] + "–" + f["Окончание"],
          service?.fields["Название"] || "—",
          f["Возраст от"] + "–" + f["До"],
          teacher(club, entry) || "—",
        ];
        return { entry, row };
      });
    })
    .sort((a, b) => a.row[0] - b.row[0] || a.row[1].localeCompare(b.row[1]));
}
export function experience(value: string) {
  return value ? value + " " + plural(+value, "год", "года", "лет") : undefined;
}
export function publicContacts(club: Club) {
  const icons: Record<string, string> = {
    "Веб-сайт": "web",
    "Электронная почта": "mail",
    ВКонтакте: "vk",
    MAX: "max",
    RUTUBE: "rutube",
  };
  return club.contacts.flatMap(({ kind, value }) => {
    if (kind === "Номер телефона") {
      const digits = value.replace(/\D/g, "").replace(/^8/, "7");
      return /^7\d{10}$/.test(digits)
        ? [{ kind, icon: "phone", text: formatPhone(digits), href: "tel:+" + digits }]
        : [];
    }
    const text = value.trim();
    const icon = icons[kind];
    if (!icon || !text) return [];
    if (icon === "mail")
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)
        ? [{ icon, kind, text, href: "mailto:" + text }]
        : [];
    try {
      const handles: Record<string, string> = {
        vk: "vk.com/",
        max: "max.ru/",
        rutube: "rutube.ru/channel/",
      };
      const link =
        handles[icon] && /^@?[a-z0-9_-]+$/i.test(text)
          ? handles[icon] + text.replace(/^@/, "")
          : text;
      const url = new URL(
        /^https?:\/\//i.test(link) ? link : "https://" + link,
      );
      if (!url.hostname.includes(".") || url.username || url.password)
        return [];
      return [
        {
          kind,
          icon,
          href: url.href,
          text: text.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, ""),
        },
      ];
    } catch {
      return [];
    }
  });
}
