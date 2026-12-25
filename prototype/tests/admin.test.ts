import { expect, it } from "vitest";
import { draft } from "@/app/admin/model";
import { example } from "@/app/admin/editor/example";
import {
  publicContacts,
  schedule,
  serviceLabel,
  teacher,
} from "@/app/admin/editor/presentation";

it("раскладывает занятия по дням и сохраняет связь с редактируемой записью", () => {
  const club = example();
  const rows = schedule(club);
  expect(rows.map((r) => r.row[0])).toEqual([0, 0, 1, 2, 2, 3, 4, 5, 6]);
  expect(rows[0].entry).toBe(rows[3].entry);
  expect(rows[0].row.slice(1)).toEqual([
    "16:00–17:00",
    "Робототехника · Роботы на LEGO SPIKE",
    "6–9",
    "Алексей Смирнов",
  ]);
});
it("берёт преподавателя из услуги и учитывает замену в конкретном занятии", () => {
  const club = example();
  const lesson = club.lessons[0];
  lesson.fields["Преподаватель"] = "";
  expect(teacher(club, lesson)).toBe("Алексей Смирнов");
  lesson.fields["Преподаватель"] = club.team[1].id;
  expect(teacher(club, lesson)).toBe("Мария Соколова");
});
it("исключает некорректные ссылки и пустые контакты из публичной карточки", () => {
  const club = draft("test");
  club.contacts = [
    { kind: "Номер телефона", value: "+70000000000" },
    { kind: "Веб-сайт", value: "javascript:alert(1)" },
    { kind: "Веб-сайт", value: "example.org" },
    { kind: "ВКонтакте", value: "" },
  ];
  expect(publicContacts(club).map((c) => c.href)).toEqual([
    "https://example.org/",
  ]);
});

import {
  dayMs,
  fullRange,
  requests,
  totals,
  rangeLabel,
} from "@/app/admin/activity";
it("согласует данные статистики и количество заявок за четыре периода", () => {
  const summary = totals(requests({}), "", -1);
  expect(summary.visits).toBe(1248);
  expect(summary.count).toBe(29);
  expect(summary.chart).toHaveLength(30);
  expect(
    [0, 1, 2, 3].map((i) => {
      const period = totals(requests({}), "", i);
      return [period.count, period.visits];
    }),
  ).toEqual([
    [5, 228],
    [7, 310],
    [10, 406],
    [7, 304],
  ]);
  expect(summary.byOrg.slice(0, 3).map((o) => [o.count, o.visits])).toEqual([
    [12, 520],
    [5, 210],
    [4, 155],
  ]);
});
it("переносит заявку в закрытые без изменения статистики обращений", () => {
  const rows = requests({ 1024: "Записались" });
  expect(rows.filter((r) => r.status === "Новая")).toHaveLength(5);
  expect(totals(rows, "", -1).count).toBe(29);
  const selection = totals(rows, rows[2].club.id, 3);
  expect(selection.filtered.find((r) => r.number === 1024)?.status).toBe(
    "Записались",
  );
  expect(selection.chart).toHaveLength(9);
});

import { validAgeRange } from "@/app/admin/editor/AgeField";
it("ограничивает возраст детей целыми значениями от 1 до 17 лет", () => {
  expect(validAgeRange("1", "17")).toBe(true);
  expect(validAgeRange("17", "17")).toBe(true);
  expect(validAgeRange("", "")).toBe(true);
  for (const [from, to] of [
    ["0", "17"],
    ["1", "18"],
    ["7.5", "9"],
    ["9", "8"],
  ]) {
    expect(validAgeRange(from, to)).toBe(false);
  }
});

it("включает обе даты и сохраняет итоги просмотров при разбивке по дням", () => {
  const rows = requests({});
  const { start, end } = fullRange;
  const daily = Array.from({ length: end - start + 1 }, (_, i) =>
    totals(rows, "", { start: start + i, end: start + i }),
  );
  expect(daily.at(-1)?.count).toBe(4);
  expect(daily.reduce((sum, day) => sum + day.visits, 0)).toBe(1248);
  expect(daily.reduce((sum, day) => sum + day.count, 0)).toBe(29);
  const range = { start: end - 9, end };
  const summary = totals(rows, "", range);
  expect(summary.count).toBe(8);
  expect(summary.chart.map((item) => item.count)).toEqual([
    1, 0, 0, 0, 0, 0, 0, 1, 2, 4,
  ]);
  expect(summary.chart[0].label).toBe(
    rangeLabel({ start: end - 9, end: end - 9 }),
  );
  expect(summary.chart.at(-1)?.label).toBe(rangeLabel({ start: end, end }));
  expect(totals(rows, rows[2].club.id, range).count).toBe(1);
});

it("группирует по календарным неделям и месяцам в границах фильтра", () => {
  const rows = requests({});
  const range = {
    start: Date.UTC(2026, 10, 30) / dayMs,
    end: Date.UTC(2026, 11, 8) / dayMs,
  };
  expect(
    totals(rows, "", range, "week").chart.map((item) => item.label),
  ).toEqual(["30 ноября — 6 декабря", "7–8 декабря"]);
  expect(
    totals(rows, "", range, "month").chart.map((item) => item.label),
  ).toEqual(["30 ноября", "1–8 декабря"]);
  for (const org of ["", rows[2].club.id]) {
    const daily = totals(rows, org, range);
    for (const unit of ["week", "month"] as const) {
      const summary = totals(rows, org, range, unit);
      expect(summary.chart.reduce((sum, item) => sum + item.count, 0)).toBe(
        daily.count,
      );
      expect(summary.visits).toBe(daily.visits);
      expect(summary.filtered).toEqual(daily.filtered);
    }
  }
});

it("не показывает сохранённый номер телефона в публичных контактах", () => {
  const club = draft("test");
  club.contacts = [{ kind: "Номер телефона", value: "+7 (900) 123-45-67" }];
  expect(publicContacts(club)).toEqual([]);
  expect(club.contacts[0].value).toBe("+7 (900) 123-45-67");
  club.contacts[0].value = "+7 (900)";
  expect(publicContacts(club)).toEqual([]);
});

it("различает варианты одного направления в выборе услуги и расписании", () => {
  const club = example();
  const single = {
    ...club.services[0],
    id: "single",
    fields: {
      ...club.services[0].fields,
      Название: "Робототехника",
      "Короткое описание": "Разовое занятие",
    },
  };
  const monthly = {
    ...single,
    id: "monthly",
    fields: { ...single.fields, "Короткое описание": "Абонемент на месяц" },
  };
  club.services = [single, monthly];
  club.lessons = [
    {
      ...club.lessons[0],
      id: "lesson1",
      fields: {
        ...club.lessons[0].fields,
        Услуга: single.id,
        "Дни недели": "Пн",
      },
    },
    {
      ...club.lessons[0],
      id: "lesson2",
      fields: {
        ...club.lessons[0].fields,
        Услуга: monthly.id,
        "Дни недели": "Вт",
      },
    },
  ];
  expect(schedule(club).map(({ row }) => row[2])).toEqual([
    "Робототехника · Разовое занятие",
    "Робототехника · Абонемент на месяц",
  ]);
  expect(serviceLabel(single)).not.toBe(serviceLabel(monthly));
  expect(single.fields.Название).toBe("Робототехника");
});
it("сохраняет читаемое название старой услуги без второй строки", () => {
  expect(
    serviceLabel({ id: "legacy", fields: { Название: "  Танцы  " } }),
  ).toBe("Танцы");
});
