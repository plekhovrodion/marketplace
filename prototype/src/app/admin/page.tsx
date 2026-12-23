"use client";
import { useOwner } from "@/app/admin/Session";
import { Photo } from "@/components/Photo";
import { ListLoading } from "./Loading";
import DeleteDialog from "./DeleteDialog";
import EmptyState from "./EmptyState";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Sidebar from "./Sidebar";
import Link from "next/link";
import { Button } from "@/components/Button";
import { usePublications } from "@/lib/publications";
import { clubHref } from "@/lib/base";
import {
  demoSlugs,
  publicationId,
  clubs,
  editUrl,
  media,
  save,
  type Club,
} from "./model";

const columns = { address: "Адрес", name: "Название", status: "Статус" };
type Column = keyof typeof columns;
const collator = new Intl.Collator("ru", {
  numeric: true,
  sensitivity: "base",
});

export default function Dashboard() {
  const owner = useOwner();
  const empty = useSearchParams()!.get("empty") === "1";
  const publications = usePublications();
  const router = useRouter();
  const [sort, setSort] = useState<{ key: Column; dir: number } | null>(null);
  const [items, setItems] = useState<Club[]>([]);
  const [state, setState] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Club | null>(null);
  const [menu, setMenu] = useState("");
  const [toast, setToast] = useState("");
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 2500);
    return () => clearTimeout(timer);
  }, [toast]);
  async function duplicate(club: Club) {
    setMenu("");
    const id = crypto.randomUUID();
    const name = ("Копия · " + (club.name.trim() || "Без названия")).slice(
      0,
      80,
    );
    const copy = { ...club, id, name, status: "Черновик" };
    try {
      await save(empty, id, copy, false, owner);
      setItems((list) => [copy, ...list]);
      router.push(editUrl(empty, id));
    } catch {
      setToast("Не удалось создать копию кружка");
    }
  }
  useEffect(() => {
    let current = true;
    clubs(empty, owner)
      .then((list) => {
        if (current) {
          setItems(list);
          setState("");
        }
      })
      .catch(() => setState("Не удалось загрузить кружки. Обновите страницу."));
    return () => {
      current = false;
    };
  }, [empty, publications, owner]);
  useEffect(() => {
    function close(event: KeyboardEvent) {
      if (event.key === "Escape") setMenu("");
    }
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, []);

  async function remove(club: Club) {
    try {
      await save(empty, club.id, null, false, owner);
      setItems((list) => list.filter((c) => c.id !== club.id));
    } catch {
      setToast("Не удалось удалить кружок");
    }
  }
  const sorted = sort
    ? [...items].sort((a, b) => {
        const x = a[sort.key].trim(),
          y = b[sort.key].trim();
        if (!x || !y) return Number(!x) - Number(!y);
        return sort.dir * collator.compare(x, y);
      })
    : items;
  const create = (
    <Button onClick={() => router.push(editUrl(empty, crypto.randomUUID()))}>
      Создать кружок
    </Button>
  );
  return (
    <Sidebar section="">
      {() => (
        <div onClick={() => setMenu("")}>
          {deleting && (
            <DeleteDialog
              title={`Удалить кружок «${deleting.name.trim() || "Без названия"}»?`}
              description="Его не получится восстановить"
              onClose={() => setDeleting(null)}
              onDelete={() => remove(deleting)}
            />
          )}
          {toast && (
            <div role="status" className="cab-toast">
              {toast}
            </div>
          )}
          {state === null ? (
            <ListLoading />
          ) : state ? (
            <p role="status">{state}</p>
          ) : !items.length ? (
            <EmptyState
              section="clubs"
              title="Создайте кружок"
              description="Заполните профиль, чтобы попасть в каталог"
            >
              {create}
            </EmptyState>
          ) : (
            <>
              <header>
                <h1>Мои кружки</h1>
                {create}
              </header>
              <div className="cab-table">
                <div className="cab-grid">
                  {(Object.keys(columns) as Column[]).map((key) => {
                    const dir = sort?.key === key ? sort.dir : 0;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          setSort({ key, dir: dir === 1 ? -1 : 1 })
                        }
                        aria-label={
                          columns[key] +
                          (dir === 1
                            ? ", по возрастанию"
                            : dir === -1
                              ? ", по убыванию"
                              : ", сортировать")
                        }
                      >
                        {columns[key]}{" "}
                        <span aria-hidden="true">
                          {dir === 1 ? "↑" : dir === -1 ? "↓" : "↕"}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {sorted.map((c) => {
                  const href = editUrl(empty, c.id);
                  const publicId = publicationId(empty, c.id, owner);
                  const record = publications?.rows.find(
                    (r) => r.id === publicId,
                  );
                  const slug = record?.live
                    ? publicId
                    : !owner && !empty && c.status === "Опубликовано"
                      ? demoSlugs[c.id]
                      : undefined;
                  const page = slug ? clubHref(slug) : null;
                  return (
                    <div className="cab-row" key={c.id}>
                      <Link className="cab-grid" href={href}>
                        <span className="cab-club-address">
                          {c.cover && <Photo src={c.cover} alt="" />}
                          {c.address && (
                            <span className="ellipsis">{c.address}</span>
                          )}
                        </span>
                        <span className="ellipsis cab-club-name">
                          {c.name || "Без названия"}
                        </span>
                        <span className="cab-club-status">
                          <small data-status={c.status}>{c.status}</small>
                        </span>
                      </Link>
                      {page && c.status === "Опубликовано" && (
                        <Link
                          className="cab-external"
                          href={page}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Открыть «${c.name}» в новой вкладке`}
                          title="Открыть в новой вкладке"
                        >
                          <svg
                            aria-hidden="true"
                            width="24"
                            height="24"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M14 4h6v6m0-6L10 14M10 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4" />
                          </svg>
                        </Link>
                      )}
                      <button
                        aria-label={"Действия · " + c.name}
                        aria-expanded={menu === c.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenu(menu === c.id ? "" : c.id);
                        }}
                      >
                        <img
                          alt=""
                          src={media("imgNavigationIcMore1.svg")}
                          width="24"
                          height="24"
                        />
                      </button>
                      {menu === c.id && (
                        <div className="cab-menu">
                          <Link href={href}>Редактировать</Link>
                          <button onClick={() => duplicate(c)}>
                            Дублировать
                          </button>
                          {page && (
                            <Link target="_blank" href={page}>
                              Открыть страницу
                            </Link>
                          )}
                          <button onClick={() => setDeleting(c)}>
                            Удалить
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
    </Sidebar>
  );
}
