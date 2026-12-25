"use client";

import { SuggestionSkeleton } from "@/components/Skeleton";
import { Photo } from "@/components/Photo";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { photoUrl } from "@/lib/catalog";
import { plural } from "@/lib/format";
import { useMobile } from "@/lib/useMobile";
import { BackButton, Button, ClearButton } from "./Button";
import { ISearch } from "./icons";
import { clubHref, searchHref } from "@/lib/base";
import { apiFetch } from "@/lib/api";

type Cat = { slug: string; name: string; count: number };
type Club = { id: string; slug: string; name: string; address: string; photo: string };
type Props = {
  className?: string;
  /** управляемое значение (каталог); без него поле живёт само по себе (главная) */
  value?: string;
  onValue?: (v: string) => void;
  onQuery?: (q: string) => void;
  /** кнопка «Найти» справа, когда что-то введено */
  button?: boolean;
};

/**
 * Строка поиска с подсказками, как в макете «Поиск»: без текста — популярные направления,
 * с текстом — «Искать …», направления и кружки по названию.
 * На телефоне по фокусу раскрывается на весь экран.
 */
export function SearchField({ className = "", value, onValue, onQuery, button }: Props) {
  const router = useRouter();
  const mobile = useMobile();
  const [own, setOwn] = useState("");
  const q = value ?? own;
  const setQ = (v: string) => (onValue ? onValue(v) : setOwn(v));
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [cats, setCats] = useState<Cat[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [hi, setHi] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const seq = useRef(0);

  useEffect(() => {
    if (!open) return;
    const my = ++seq.current;
    const s = q.trim();
    const t = setTimeout(async () => {
      setPending(true);
      try {
        const j = (await apiFetch(`/api/search?q=${encodeURIComponent(s)}${mobile && s.length < 2 ? "&directions=1" : ""}`).then((r) => r.json())) as { cats: Cat[]; clubs: Club[] };
        if (my !== seq.current) return;
        setCats(j.cats);
        setClubs(j.clubs);
        setHi(-1);
      } catch {
        if (my === seq.current) { setCats([]); setClubs([]); }
      } finally {
        if (my === seq.current) setPending(false);
      }
    }, 150);
    return () => clearTimeout(t);
  }, [q, open, mobile]);

  // закрыть по клику мимо
  useEffect(() => {
    if (!open || mobile) return;
    const h = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open, mobile]);

  // на весь экран на телефоне — фон не прокручивается
  useEffect(() => {
    if (!(open && mobile)) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open, mobile]);

  const close = () => {
    setOpen(false);
    input.current?.blur();
  };
  const goQuery = (s: string) => {
    close();
    if (onQuery) onQuery(s);
    else router.push(searchHref(s));
  };
  // направление — это просто запрос с его названием
  const goCat = (name: string) => goQuery(name);
  const s = q.trim();
  type Row = { key: string; act: () => void; node: React.ReactNode };
  const rows: Row[] = [];
  if (s.length >= 2) rows.push({ key: "q", act: () => goQuery(s), node: <span>Искать «{s}»</span> });
  for (const c of cats)
    rows.push({
      key: c.slug,
      act: () => goCat(c.name),
      node: <span>{c.name}<small>{c.count.toLocaleString("ru-RU")} {plural(c.count, "кружок", "кружка", "кружков")}</small></span>,
    });
  for (const c of clubs)
    rows.push({
      key: c.id,
      act: () => (close(), router.push(clubHref(c.slug))),
      node: <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <span className="sf-ic sf-photo">{c.photo && <Photo src={photoUrl(c.photo)} alt="" />}</span>
        <span>{c.name}{c.address.trim() && <small>{c.address}, Москва</small>}</span>
      </>,
    });

  return (
    <div ref={box} className={`sf ${className}${open ? " sf-open" : ""}${open && mobile ? " sf-full" : ""}${button && s && !mobile ? " sf-has-go" : ""}`}>
      {/* затемнение страницы под раскрытым поиском, как в макете; клик по нему закрывает поиск */}
      {open && !mobile && createPortal(<div className="sf-overlay" aria-hidden />, document.body)}
      <form
        className="sf-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (hi >= 0 && rows[hi]) rows[hi].act();
          else goQuery(s);
        }}
      >
        {open && mobile && (
          <BackButton className="sf-back" label="Назад" onClick={close} />
        )}
        <label className={s ? "sf-box sf-filled" : "sf-box"}>
          <ISearch />
          <span className="search-input">
          <input
            ref={input}
            value={q}
            onChange={(e) => (setQ(e.target.value), setOpen(true))}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") (e.preventDefault(), setHi((h) => Math.min(rows.length - 1, h + 1)));
              else if (e.key === "ArrowUp") (e.preventDefault(), setHi((h) => Math.max(-1, h - 1)));
              else if (e.key === "Escape") close();
            }}
            aria-label="Поиск кружков"
            enterKeyHint="search"
            autoComplete="off"
          />
          {!q && <span className="search-examples" aria-hidden="true">
            <span>{["Робототехника","Спорт","Футбол","Рисование","Английский язык","Танцы","Программирование","Робототехника"].map((word,i) => <span key={i}>{word}</span>)}</span>
          </span>}
          </span>
          {onValue && q && (
            <ClearButton input={input} onClear={() => (setQ(""), onQuery?.(""))} />
          )}
          {button && s && !mobile && (
            <Button type="submit" className="sf-go">
              Найти
            </Button>
          )}
        </label>
      </form>
      {open && (rows.length > 0 || pending) && (
        <div className="sf-menu" role="listbox" aria-busy={pending}>
          {!mobile && s.length < 2 && <p className="sf-title">Популярные направления</p>}
          {pending && !cats.length && !clubs.length && <SuggestionSkeleton />}
          {rows.map((r, i) => (
            <Button key={r.key} variant="plain" role="option" aria-selected={i === hi} className={i === hi ? "on" : ""} onMouseEnter={() => setHi(i)} onClick={r.act}>
              {r.node}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
