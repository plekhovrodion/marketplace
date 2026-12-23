import { ResponsivePopup } from "@/components/ResponsiveDialog";
import { useEffect, useId, useRef, useState } from "react";
import { ICheck, IDown, ISearch } from "@/components/icons";
import {
  dayMs,
  fullRange,
  rangeLabel,
  traffic,
  type DateRange,
} from "../activity";

const presets = [
  ["Сегодня", 1],
  ["Неделя", 7],
  ["Месяц", 30],
] as const;
const months = [-1, 0].map((delta) => {
  const date = new Date(fullRange.end * dayMs);
  date.setUTCMonth(date.getUTCMonth() + delta, 1);

  const first = date.getTime() / dayMs;
  const offset = (date.getUTCDay() + 6) % 7;
  const title =
    date.toLocaleDateString("ru-RU", { month: "long", timeZone: "UTC" }) +
    " " +
    date.getUTCFullYear();
  date.setUTCMonth(date.getUTCMonth() + 1);
  return {
    title,
    offset,
    days: Array.from(
      { length: date.getTime() / dayMs - first },
      (_, i) => first + i,
    ),
  };
});
const organizations = [
  { id: "", name: "Все организации", address: "" },
  ...traffic.map((t) => t.club),
];
const normalize = (value: string) =>
  value.trim().toLowerCase().replaceAll("ё", "е");

export function StatsFilters({
  range,
  org,
  onRange,
  onOrg,
}: {
  range: DateRange;
  org: string;
  onRange: (value: DateRange) => void;
  onOrg: (id: string) => void;
}) {
  const [open, setOpen] = useState<"dates" | "org" | null>(null);
  const [start, setStart] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const dates = useRef<HTMLButtonElement>(null);
  const orgButton = useRef<HTMLButtonElement>(null);
  const list = useId();
  const matches = organizations.filter((o) =>
    normalize(o.name + " " + o.address).includes(normalize(query)),
  );
  const selection = (a: number, b: number) => ({
    start: Math.min(a, b),
    end: Math.max(a, b),
  });
  const shown = start === null ? range : selection(start, hover ?? start);
  function close() {
    (open === "org" ? orgButton : dates).current?.focus({
      preventScroll: true,
    });
    setOpen(null);
  }
  function choose(id: string) {
    onOrg(id);
    close();
  }
  useEffect(() => {
    if (!open) return;
    function outside(e: Event) {
      if (e.target instanceof Node && !root.current?.contains(e.target))
        setOpen(null);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);
  return (
    <div
      ref={root}
      className="stat-filters"
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          e.preventDefault();
          close();
        }
      }}
    >
      <div className="cab-select">
        <button
          type="button"
          aria-label="Период"
          ref={dates}
          aria-haspopup="dialog"
          aria-expanded={open === "dates"}
          onClick={() => {
            setStart(null);
            setHover(null);
            setOpen(open === "dates" ? null : "dates");
          }}
        >
          <span>{rangeLabel(range, true)}</span>
          <IDown />
        </button>
        {open === "dates" && (
          <ResponsivePopup
            className="stat-popup stat-calendar"
            onClose={close}
            label="Выбор периода"
          >
            <div className="stat-presets">
              {presets.map(([title, length]) => {
                const value = {
                  start: fullRange.end - length + 1,
                  end: fullRange.end,
                };
                return (
                  <button
                    type="button"
                    key={title}
                    aria-pressed={
                      range.start === value.start && range.end === value.end
                    }
                    onClick={() => {
                      onRange(value);
                      close();
                    }}
                  >
                    {title}
                  </button>
                );
              })}
            </div>
            <div className="stat-months">
              {months.map(({ title, offset, days }) => (
                <div
                  className="stat-month"
                  key={title}
                  onMouseLeave={() => setHover(null)}
                >
                  <b>{title}</b>
                  {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                  {days.map((day, i) => (
                    <button
                      key={day}
                      style={
                        i === 0 ? { gridColumnStart: offset + 1 } : undefined
                      }
                      disabled={day < fullRange.start || day > fullRange.end}
                      aria-label={rangeLabel({ start: day, end: day }, true)}
                      aria-pressed={shown.start <= day && day <= shown.end}
                      data-edge={day === shown.start || day === shown.end}
                      onMouseEnter={() => setHover(day)}
                      onClick={() => {
                        if (start === null) {
                          setStart(day);
                          setHover(null);
                        } else {
                          onRange(selection(start, day));
                          close();
                        }
                      }}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
              ))}
            </div>
            <div className="stat-calendar-actions">
              <span role="status">
                {start === null
                  ? "Выберите дату начала"
                  : "Выберите дату окончания"}
              </span>
              <button
                className="link"
                onClick={() => {
                  onRange(fullRange);
                  close();
                }}
              >
                Весь период
              </button>
            </div>
          </ResponsivePopup>
        )}
      </div>
      <div className="cab-select">
        <button
          type="button"
          ref={orgButton}
          aria-label="Организация"
          aria-expanded={open === "org"}
          aria-haspopup="dialog"
          onClick={() => {
            setQuery("");
            setActive(0);
            setOpen(open === "org" ? null : "org");
          }}
        >
          <span>{organizations.find((o) => o.id === org)?.name}</span>
          <IDown />
        </button>
        {open === "org" && (
          <ResponsivePopup
            className="stat-popup stat-organizations"
            onClose={close}
            label="Выбор организации"
          >
            <label>
              <ISearch />
              <input
                autoFocus
                role="combobox"
                aria-label="Поиск организаций"
                placeholder="Название или адрес"
                aria-controls={list}
                aria-autocomplete="list"
                aria-expanded="true"
                aria-activedescendant={
                  matches[active] ? list + active : undefined
                }
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                  document.getElementById(list)?.scrollTo(0, 0);
                }}
                onKeyDown={(e) => {
                  if (!matches.length) return;
                  if (e.key === "Enter") {
                    choose(matches[active].id);
                    return;
                  }
                  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                    e.preventDefault();
                    const next =
                      (active +
                        (e.key === "ArrowDown" ? 1 : -1) +
                        matches.length) %
                      matches.length;
                    setActive(next);
                    document.getElementById(list + next)?.scrollIntoView({
                      block: "nearest",
                      behavior: "instant",
                    });
                  }
                }}
              />
            </label>
            <div id={list} role="listbox" aria-label="Организации">
              {matches.map((item, index) => (
                <div
                  id={list + index}
                  role="option"
                  key={item.id}
                  aria-selected={org === item.id}
                  data-active={active === index}
                  onMouseMove={() => setActive(index)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(item.id)}
                >
                  <span>
                    {item.name}
                    {item.address && <small>{item.address}</small>}
                  </span>
                  {org === item.id && <ICheck size={20} />}
                </div>
              ))}
            </div>
            {!matches.length && <p role="status">Организации не найдены</p>}
          </ResponsivePopup>
        )}
      </div>
    </div>
  );
}
