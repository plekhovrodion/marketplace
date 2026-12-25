import { useState } from "react";
import { type RequestRow, fee } from "./activity";
import { Select } from "./Select";
import {
  sortRequests,
  type RequestSort,
  type RequestSortKey,
} from "./requestSorting";
export function Status({ status }: { status: string }) {
  return (
    <span className="cab-status" data-result={status}>
      {status}
    </span>
  );
}
export function RequestTable({
  rows,
  onSelect,
  cost = false,
}: {
  rows: RequestRow[];
  onSelect: (row: RequestRow) => void;
  cost?: boolean;
}) {
  const [sort, setSort] = useState<RequestSort>({
    key: "date",
    descending: true,
  });
  const columns: { key: RequestSortKey; label: string }[] = [
    {
      key: cost ? "number" : "channel",
      label: cost ? "Заявка" : "Способ связи",
    },
    { key: "parent", label: "Родитель" },
    { key: "club", label: "Организация" },
    { key: "date", label: "Дата и время" },
    ...(!cost ? [{ key: "status" as const, label: "Статус" }] : []),
  ];
  const sortOptions = columns.flatMap(({ key, label }) =>
    [false, true].map((descending) => ({
      value: key + (descending ? "-desc" : "-asc"),
      label:
        key === "date"
          ? descending
            ? "Сначала новые"
            : "Сначала старые"
          : label +
            ": " +
            (key === "number"
              ? descending
                ? "по убыванию"
                : "по возрастанию"
              : descending
                ? "Я–А"
                : "А–Я"),
    })),
  );
  return (
    <>
      <div className="request-sort">
        <Select
          label="Сортировка заявок"
          required
          value={sort.key + (sort.descending ? "-desc" : "-asc")}
          options={sortOptions}
          onChange={(value) => {
            const [key, direction] = value.split("-");
            setSort({
              key: key as RequestSortKey,
              descending: direction === "desc",
            });
          }}
        />
      </div>
      <div className="request-table">
        <div className="request-line">
          {columns.map(({ key, label }) => (
            <span key={key}>
              <button
                type="button"
                className="request-sort-heading"
                aria-label={"Сортировать: " + label}
                aria-pressed={sort.key === key}
                onClick={() =>
                  setSort({
                    key,
                    descending:
                      sort.key === key
                        ? !sort.descending
                        : key === "date" || key === "number",
                  })
                }
              >
                {label}
                <span aria-hidden="true">
                  {sort.key === key ? (sort.descending ? "↓" : "↑") : "↕"}
                </span>
              </button>
            </span>
          ))}
          {cost && <span>Сумма</span>}
        </div>
        {sortRequests(rows, sort).map((row) => (
          <button
            className="request-line"
            key={row.number}
            onClick={() => onSelect(row)}
          >
            <span className={cost ? "request-number" : "request-channel"}>
              {cost ? "№ " + row.number : row.channel}
            </span>
            <span className="request-parent">
              {row.parent}
              <small>
                {cost ? row.channel + ": " : ""}
                {row.contact}
              </small>
            </span>
            <span className="request-club">
              {row.club.name}
              <small>{row.club.address}</small>
            </span>
            <span className="request-date">{row.date}</span>
            <span className="request-result">
              {cost ? fee + " ₽" : <Status status={row.status} />}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}
