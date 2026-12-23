"use client";
import { access, useAccount } from "./Session";
import { asset } from "@/lib/base";
import EmptyState from "./EmptyState";
import { ResponsiveDialog } from "@/components/ResponsiveDialog";
import { CloseButton } from "@/components/Button";
import { closeDialog } from "./motion";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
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
  section: "" | "requests" | "stats" | "support";
  children: (
    rows: RequestRow[],
    finish: (n: number, value: Result) => void,
  ) => ReactNode;
};
export default function Sidebar({ section, children }: Props) {
  const account = useAccount();
  const navigation = useRef<HTMLDialogElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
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
  async function logout() {
    try {
      await access("logout");
      location.replace(asset("/admin/login/"));
    } catch {
      setLogoutError(true);
    }
  }
  const navigationLinks = links.map(([path, label]) => (
    <Link
      key={path}
      href={
        "/admin/" + (path ? path + "/" : "") + (demoEmpty ? "?empty=1" : "")
      }
      aria-current={section === path ? "page" : undefined}
      onClick={() => closeDialog(navigation.current)}
    >
      {label}
      {path === "requests" && count > 0 && <b key={count}>{count}</b>}
    </Link>
  ));
  return (
    <div className="cab-shell">
      <aside className="cab-side">
        <img
          src={media(section === "stats" ? "stats-logo.svg" : "img.svg")}
          alt="Учи.ру"
          width="154"
          height="24"
        />
        <button
          className="cab-nav-toggle"
          aria-label="Открыть меню кабинета"
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          onClick={() => {
            navigation.current?.showModal();
            setMenuOpen(true);
          }}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        <nav aria-label="Разделы кабинета">{navigationLinks}</nav>
        <footer>
          <span>{account.login}</span>
          <button aria-label="Выйти" onClick={logout}>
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
      <ResponsiveDialog
        ref={navigation}
        className="cab-mobile-menu"
        aria-label="Меню кабинета"
        onClose={() => setMenuOpen(false)}
      >
        <CloseButton onClick={() => closeDialog(navigation.current)} />
        <h2>Кабинет кружка</h2>
        <nav aria-label="Мобильные разделы кабинета">{navigationLinks}</nav>
        <footer>
          <span>{account.login}</span>
          <button onClick={logout}>
            <img
              src={media("imgNavigationIcLogout.svg")}
              width={24}
              height={24}
              alt=""
            />
            Выйти
          </button>
        </footer>
        {logoutError && (
          <p role="alert">Не удалось выйти. Попробуйте ещё раз.</p>
        )}
      </ResponsiveDialog>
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
