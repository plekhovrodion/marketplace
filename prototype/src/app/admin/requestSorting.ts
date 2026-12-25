import type { RequestRow } from "./activity";

export type RequestSortKey =
  | "date"
  | "parent"
  | "club"
  | "channel"
  | "status"
  | "number";
export type RequestSort = { key: RequestSortKey; descending: boolean };
const collator = new Intl.Collator("ru", {
  sensitivity: "base",
  numeric: true,
});

function minute(row: RequestRow) {
  const time = row.date.match(/(\d{2}):(\d{2})$/);
  return row.day * 1440 + (time ? +time[1] * 60 + +time[2] : 0);
}

export function sortRequests(rows: RequestRow[], sort: RequestSort) {
  return [...rows].sort((a, b) => {
    const order =
      sort.key === "date"
        ? minute(a) - minute(b)
        : sort.key === "number"
          ? a.number - b.number
          : collator.compare(
              sort.key === "club" ? a.club.name : a[sort.key],
              sort.key === "club" ? b.club.name : b[sort.key],
            );
    return (
      (sort.descending ? -order : order) ||
      minute(b) - minute(a) ||
      b.number - a.number
    );
  });
}
