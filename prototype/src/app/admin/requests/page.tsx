"use client";
import EmptyState from "../EmptyState";
import { useState } from "react";
import Sidebar from "../Sidebar";
import RequestDrawer from "../RequestDrawer";
import { RequestTable } from "../RequestTable";
import type { RequestRow } from "../activity";
export default function Requests() {
  const [tab, setTab] = useState(0);
  const [active, setActive] = useState<RequestRow | null>(null);
  return (
    <Sidebar section="requests">
      {(rows, finish) => {
        const filtered = rows.filter(
          (r) => tab === 2 || (r.status === "Новая") === (tab === 0),
        );
        return (
          <>
            <h1>Заявки</h1>
            <div className="request-tabs">
              {["Новые", "Закрытые", "Все"].map((label, i) => (
                <button
                  aria-pressed={tab === i}
                  onClick={() => setTab(i)}
                  key={label}
                >
                  {label}
                </button>
              ))}
            </div>
            <div key={tab} className="request-list">
              {filtered.length ? (
                <RequestTable rows={filtered} onSelect={setActive} />
              ) : (
                <EmptyState
                  nested
                  section="requests"
                  title={
                    [
                      "Пока нет новых заявок",
                      "Пока нет закрытых заявок",
                      "Пока нет заявок",
                    ][tab]
                  }
                  description={
                    tab === 1
                      ? "Здесь появятся заявки, которые вы закроете"
                      : "Здесь появятся обращения родителей"
                  }
                />
              )}
            </div>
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
