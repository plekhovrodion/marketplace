import { expect, it } from "vitest";
import { requests } from "@/app/admin/activity";
import { sortRequests } from "@/app/admin/requestSorting";

it("сортирует по дню и времени, сохраняя исходный список", () => {
  const base = requests({})[0];
  const rows = [
    { ...base, number: 1, day: 10, date: "10 дек., 09:00" },
    { ...base, number: 2, day: 10, date: "10 дек., 18:00" },
    { ...base, number: 3, day: 11, date: "11 дек., 08:00" },
  ];
  expect(
    sortRequests(rows, { key: "date", descending: true }).map((r) => r.number),
  ).toEqual([3, 2, 1]);
  expect(
    sortRequests(rows, { key: "date", descending: false }).map((r) => r.number),
  ).toEqual([1, 2, 3]);
  expect(rows.map((r) => r.number)).toEqual([1, 2, 3]);
});

it("группирует текстовые столбцы и не теряет связь с заявкой", () => {
  const rows = requests({});
  for (const key of ["parent", "club", "channel", "status"] as const) {
    const sorted = sortRequests(rows, { key, descending: false });
    const value = (row: (typeof rows)[number]) =>
      key === "club" ? row.club.name : row[key];
    expect(sorted.map(value)).toEqual(
      rows
        .map(value)
        .sort(
          new Intl.Collator("ru", { sensitivity: "base", numeric: true })
            .compare,
        ),
    );
    expect(new Set(sorted)).toEqual(new Set(rows));
    expect(sortRequests(rows, { key, descending: true }).map(value)).toEqual(
      sorted.map(value).reverse(),
    );
  }
});
