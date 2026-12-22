"use client";
import { access, useAccount } from "./Session";
import { asset } from "@/lib/base";
import EmptyState from "./EmptyState";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { media } from "./model";
import {
  requests,
  type Changes,
  type RequestRow,
  type Result,
} from "./activity";
const links = [
  ["", "Мои кружки"],
  ["requests", "Заявки"],
  ["stats", "Статистика"],
  ["support", "Поддержка"],
];
const key = "cab.request-results.v1";
type Props = {
  section: "" | "requests" | "stats" | "support" | "access";
  children: (
    rows: RequestRow[],
    finish: (n: number, value: Result) => void,
  ) => ReactNode;
};
export default function Sidebar({ section, children }: Props) {
  const account = useAccount();
  const demoEmpty = useSearchParams()!.get("empty") === "1";
  const empty = !account.manager || demoEmpty;
  const [logoutError, setLogoutError] = useState(false);
  const [changes, setChanges] = useState<Changes>({});
  const [warning, setWarning] = useState(false);
  useEffect(() => {
    function read() {
      try {
        setChanges(JSON.parse(localStorage.getItem(key) || "{}") || {});
      } catch {
        setWarning(true);
      }
    }
    read();
    window.addEventListener("storage", read);
    return () => window.removeEventListener("storage", read);
  }, []);
  function finish(n: number, result: Result) {
    const next = { ...changes, [n]: result };
    setChanges(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      setWarning(true);
    }
  }
  const rows = empty ? [] : requests(changes);
  const count = rows.filter((row) => row.status === "Новая").length;
  return (
    <div className="cab-shell">
      <aside className="cab-side">
        <img
          src={media(section === "stats" ? "stats-logo.svg" : "img.svg")}
          alt="Учи.ру"
          width="154"
          height="24"
        />
        <nav>
          {links.map(([path, label]) => (
            <Link
              key={path}
              href={
                "/admin/" +
                (path ? path + "/" : "") +
                (demoEmpty ? "?empty=1" : "")
              }
              aria-current={section === path ? "page" : undefined}
            >
              {label}
              {path === "requests" && count > 0 && <b key={count}>{count}</b>}
            </Link>
          ))}
          {!!account.manager && (
            <Link
              href="/admin/access/"
              aria-current={section === "access" ? "page" : undefined}
            >
              Доступы кружков
            </Link>
          )}
        </nav>
        <footer>
          <span>{account.login}</span>
          <button
            aria-label="Выйти"
            onClick={async () => {
              try {
                await access("logout");
                location.replace(asset("/admin/login/"));
              } catch {
                setLogoutError(true);
              }
            }}
          >
            <img
              src={media("imgNavigationIcLogout.svg")}
              width={24}
              height={24}
              alt=""
            />
          </button>
        </footer>
        {logoutError && (
          <p role="alert">Не удалось выйти. Попробуйте ещё раз.</p>
        )}
      </aside>
      <main className={"cab-main cab-" + (section || "clubs")}>
        {warning && (
          <p role="alert">В браузере недоступно сохранение статусов заявок.</p>
        )}
        {empty && (section === "requests" || section === "stats") ? (
          <EmptyState
            section={section}
            title={
              section === "stats" ? "Пока нет статистики" : "Пока нет заявок"
            }
            description={
              section === "stats"
                ? "Здесь вы увидите просмотры, заявки и расходы"
                : "Здесь появятся обращения родителей"
            }
          />
        ) : (
          children(rows, finish)
        )}
      </main>
    </div>
  );
}
