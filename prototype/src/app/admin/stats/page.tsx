"use client";
import { useMobile } from "@/lib/useMobile";
import EmptyState from "../EmptyState";
import { StatsFilters } from "./StatsFilters";

import { useState } from "react";
import Sidebar from "../Sidebar";
import { RequestTable } from "../RequestTable";
import RequestDrawer from "../RequestDrawer";
import {
  dayMs,
  fee,
  fullRange,
  totals,
  type Granularity,
  type RequestRow,
} from "../activity";
import { plural } from "@/lib/format";

const number = (n: number) =>
  n.toLocaleString("ru-RU").replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const conversion = (n: number, v: number) =>
  v ? ((100 * n) / v).toFixed(1).replace(".", ",") + " %" : "—";
const titles = ["Заявки", "Расходы", "Просмотры"];
const granularities = [
  { value: "day", label: "Дни", description: "По дням" },
  { value: "week", label: "Недели", description: "По неделям" },
  { value: "month", label: "Месяцы", description: "По месяцам" },
] as const;
const headings = [
  "Заявки по организациям",
  "Последние списания",
  "Просмотры по организациям",
];

export default function Stats() {
  const mobile = useMobile();
  const [metric, setMetric] = useState(0);
  const [granularity, setGranularity] = useState<Granularity>("day");
  const [org, setOrg] = useState("");
  const [period, setPeriod] = useState(fullRange);
  const [limit, setLimit] = useState(3);
  const [active, setActive] = useState<RequestRow | null>(null);
  return (
    <Sidebar section="stats">
      {(rows, finish) => {
        const { count, visits, filtered, chart, byOrg } = totals(
          rows,
          org,
          period,
          granularity,
        );
        const values = [
          number(count),
          number(count * fee) + " ₽",
          number(visits),
        ];
        const captions = [
          conversion(count, visits) + " от просмотров",
          count +
            " " +
            plural(count, "заявка", "заявки", "заявок") +
            " × " +
            fee +
            " ₽",
          "За выбранный период",
        ];
        const units = chart.map((item) =>
          metric === 2 ? item.visits : item.count,
        );
        const max = Math.max(...units, 1);
        const step = Math.ceil(chart.length / (mobile ? 5 : 10));
        return (
          <>
            <h1>Статистика</h1>
            <StatsFilters
              range={period}
              org={org}
              onRange={(value) => {
                setPeriod(value);
                setLimit(3);
              }}
              onOrg={(value) => {
                setOrg(value);
                setLimit(3);
              }}
            />
            {!visits && !count ? (
              <div className="stat-empty">
                <EmptyState
                  nested
                  section="stats"
                  title="Пока нет статистики"
                  description="Выберите другой период или организацию"
                />
              </div>
            ) : (
              <>
                <div className="stat-cards">
                  {titles.map((title, i) => (
                    <button
                      key={title}
                      aria-pressed={i === metric}
                      onClick={() => {
                        setMetric(i);
                        setLimit(3);
                      }}
                    >
                      <span>{title}</span>
                      <strong key={values[i]}>{values[i]}</strong>
                      <small>{captions[i]}</small>
                    </button>
                  ))}
                </div>
                <section className="stat-graph">
                  <div className="stat-graph-heading">
                    <h2>
                      Динамика {["заявок", "расходов", "просмотров"][metric]}
                    </h2>
                    <div
                      className="stat-granularity"
                      role="group"
                      aria-label="Группировка по времени"
                    >
                      {granularities.map(({ value, label }) => (
                        <button
                          type="button"
                          key={value}
                          aria-pressed={granularity === value}
                          onClick={() => setGranularity(value)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div
                    className="stat-bars"
                    role="list"
                    aria-label={
                      granularities.find((item) => item.value === granularity)
                        ?.description
                    }
                  >
                    {chart.map((item, i) => {
                      const amount =
                        metric === 1
                          ? number(units[i] * fee) + " ₽"
                          : String(units[i]);
                      const last = chart.length - 1;
                      const tick =
                        i === last || (i % step === 0 && last - i >= step);
                      const date = new Date(item.day * dayMs);
                      const shortDate = date.toLocaleDateString("ru-RU", {
                        timeZone: "UTC",
                        day: "2-digit",
                        month: "2-digit",
                      });
                      return (
                        <div
                          key={granularity + item.day}
                          role="listitem"
                          aria-label={item.label + ", " + amount}
                          data-side={
                            i < chart.length * 0.2
                              ? "start"
                              : i >= chart.length * 0.8
                                ? "end"
                                : undefined
                          }
                        >
                          <div
                            style={{
                              height: Math.round((102 * units[i]) / max),
                            }}
                          />
                          {tick && (
                            <small>
                              {chart.length <= 6 ? item.label : shortDate}
                            </small>
                          )}
                          <span aria-hidden="true">
                            {item.label} · {amount}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
                <section className="stat-detail" key={metric}>
                  <h2>{headings[metric]}</h2>
                  {metric === 2 ? (
                    <div className="stat-views">
                      <div>
                        <span>Организация</span>
                        <span>Просмотры</span>
                        <span>Заявки</span>
                        <span>Конверсия в заявку</span>
                      </div>
                      {byOrg.slice(0, limit).map((o) => (
                        <div key={o.club.id}>
                          <span>
                            {o.club.name}
                            <small>{o.club.address}</small>
                          </span>
                          <span data-label="Просмотры">{number(o.visits)}</span>
                          <span data-label="Заявки">{o.count}</span>
                          <span data-label="Конверсия">
                            {conversion(o.count, o.visits)}
                          </span>
                        </div>
                      ))}
                      <div className="stat-total">
                        <span>Всего за период</span>
                        <span data-label="Просмотры">{number(visits)}</span>
                        <span data-label="Заявки">{count}</span>
                        <span data-label="Конверсия">
                          {conversion(count, visits)}
                        </span>
                      </div>
                    </div>
                  ) : filtered.length ? (
                    <RequestTable
                      cost={metric === 1}
                      rows={filtered.slice(0, limit)}
                      onSelect={setActive}
                    />
                  ) : (
                    <EmptyState
                      nested
                      section="stats"
                      title={
                        metric === 1
                          ? "За этот период нет списаний"
                          : "За этот период нет заявок"
                      }
                      description="Выберите другой период или организацию"
                    />
                  )}
                  {limit < (metric === 2 ? byOrg.length : filtered.length) && (
                    <button
                      className="link"
                      onClick={() => setLimit(limit + 6)}
                    >
                      Загрузить ещё
                    </button>
                  )}
                </section>
              </>
            )}
            {active && (
              <RequestDrawer
                row={active}
                onFinish={finish}
                onClose={() => setActive(null)}
              />
            )}
          </>
        );
      }}
    </Sidebar>
  );
}
