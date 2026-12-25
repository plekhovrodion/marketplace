import { describe, expect, it } from "vitest";
import { CHANNELS, PARTS, calendarReminder, normalizeContact, canBookDate, canRequestTrial } from "@/lib/booking";

describe("контакты для записи и заявки", () => {
  it.each(CHANNELS)("принимает телефон для канала %s", (channel) => {
    for (const phone of ["9000000000", "89000000000", "+7 (900) 000-00-00"]) {
      expect(normalizeContact(channel, phone)).toBe("+7 (900) 000-00-00");
    }
    expect(normalizeContact(channel, "+7 900")).toBeNull();
    expect(normalizeContact(channel, "")).toBeNull();
  });
  it("принимает ник или ссылку Telegram без телефона", () => {
    for (const input of ["@demo_user", "demo_user", "https://t.me/demo_user"]) {
      expect(normalizeContact("Telegram", input)).toBe("@demo_user");
    }
    expect(normalizeContact("WhatsApp", "@demo_user")).toBeNull();
    expect(normalizeContact("Telegram", "@ab")).toBeNull();
  });
  it("проверяет ссылку на личный профиль MAX", () => {
    expect(normalizeContact("MAX", "max.ru/u/demo-user")).toBe("https://max.ru/u/demo-user");
    expect(normalizeContact("MAX", "https://example.org/u/demo")).toBeNull();
    expect(normalizeContact("Звонок", "max.ru/u/demo-user")).toBeNull();
  });
});

describe("напоминание о заявке", () => {
  it.each(PARTS)("сохраняет только дату и пожелание $time", ({ time }) => {
    const ics = calendarReminder({ id: "1", name: "Тест" }, "2027-01-01", time, 0);
    expect(ics).toContain("DTSTART;VALUE=DATE:20270101\r\n");
    expect(ics).not.toMatch(/DTSTART:|DTEND|DURATION/);
    expect(ics).toContain("STATUS:TENTATIVE");
    expect(ics).toContain("TRANSP:TRANSPARENT");
    expect(ics).toContain("Желаемое время — " + time);
  });
});

it("разрешает пробное занятие с послезавтра, включая переход на следующий год", () => {
  const now = new Date(2026, 11, 30, 23, 59);
  expect(canBookDate(new Date(2026, 11, 30), now)).toBe(false);
  expect(canBookDate(new Date(2026, 11, 31), now)).toBe(false);
  expect(canBookDate(new Date(2027, 0, 1), now)).toBe(true);
});

it("разрешает понедельник без часов работы и сохраняет срок подачи заявки", () => {
  const week = Array(7).fill(null);
  const monday = new Date(2027, 0, 4);
  const saturday = new Date(2027, 0, 2);
  expect(canRequestTrial(monday, week, saturday)).toBe(true);
  expect(canRequestTrial(monday, week, new Date(2027, 0, 3))).toBe(false);
  expect(canRequestTrial(new Date(2027, 0, 5), week, saturday)).toBe(false);
});
