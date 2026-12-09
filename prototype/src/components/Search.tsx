"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { photoUrl } from "@/lib/catalog";
import { plural } from "@/lib/format";
import { useMobile } from "@/lib/useMobile";
import { useAddress } from "./AddressProvider";
import { CatIcon } from "./CatIcon";
import { ISearch } from "./icons";
import { asset, catalogHref, orgHref } from "@/lib/base";
import { filtersToUrl } from "@/lib/catalog";
import { apiFetch } from "@/lib/api";

type Cat = { slug: string; name: string; count: number };
type Club = { id: string; slug: string; name: string; address: string; photo: string };
type Place = { id: string; title: string; subtitle: string; lat: number; lng: number };

const hasHouse = (t: string) => /,\s*\d+[^,]*$/.test(t);

type Props = {
  placeholder: string;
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
 * с текстом — «Искать …», направления, адрес из 2ГИС и кружки по названию.
 * На телефоне по фокусу раскрывается на весь экран.
 */
export function SearchField({ placeholder, className = "", value, onValue, onQuery, button }: Props) {
  const router = useRouter();
  const mobile = useMobile();
  const { setAddress, openModal } = useAddress();
  const [own, setOwn] = useState("");
  const q = value ?? own;
  const setQ = (v: string) => (onValue ? onValue(v) : setOwn(v));
  const [open, setOpen] = useState(false);
  const [cats, setCats] = useState<Cat[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [place, setPlace] = useState<Place | null>(null);
  const [hi, setHi] = useState(-1);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const seq = useRef(0);

  useEffect(() => {
    if (!open) return;
    const my = ++seq.current;
    const s = q.trim();
    const t = setTimeout(async () => {
      const j = (await apiFetch(`/api/search?q=${encodeURIComponent(s)}`).then((r) => r.json())) as { cats: Cat[]; clubs: Club[] };
      if (my !== seq.current) return;
      setCats(j.cats);
      setClubs(j.clubs);
      setHi(-1);
      if (s.length >= 3) {
        const a = (await apiFetch(`/api/suggest?q=${encodeURIComponent(s)}`).then((r) => r.json()).catch(() => ({ items: [] }))) as { items: Place[] };
        if (my === seq.current) setPlace(a.items[0] ?? null);
      } else setPlace(null);
    }, 150);
    return () => clearTimeout(t);
  }, [q, open]);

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
    else router.push(s ? filtersToUrl({ q: s }) : catalogHref());
  };
  // направление — это просто запрос с его названием
  const goCat = (name: string) => goQuery(name);
  const goPlace = (p: Place) => {
    close();
    const label = p.subtitle || p.title;
    if (hasHouse(label)) {
      setAddress({ lat: p.lat, lng: p.lng, label: p.title });
      if (onValue) onValue("");
      else router.push(catalogHref());
    } else openModal();
  };

  const s = q.trim();
  type Row = { key: string; act: () => void; node: React.ReactNode };
  const rows: Row[] = [];
  if (s.length >= 2) rows.push({ key: "q", act: () => goQuery(s), node: <><span className="sf-ic"><CatIcon slug="search" /></span><span>Искать «{s}»</span></> });
  for (const c of cats)
    rows.push({
      key: c.slug,
      act: () => goCat(c.name),
      node: <><span className="sf-ic"><CatIcon slug={c.slug} /></span><span>{c.name}<small>{c.count.toLocaleString("ru-RU")} {plural(c.count, "кружок", "кружка", "кружков")}</small></span></>,
    });
  if (place)
    rows.push({ key: "place", act: () => goPlace(place), node: <><span className="sf-ic"><CatIcon slug="place" /></span><span>{place.title}<small>Москва</small></span></> });
  for (const c of clubs)
    rows.push({
      key: c.id,
      act: () => (close(), router.push(orgHref(c.slug))),
      node: <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <span className="sf-ic sf-photo">{c.photo && <img src={photoUrl(c.photo)} alt="" />}</span>
        <span>{c.name}<small>{c.address}, Москва</small></span>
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
          <button type="button" className="sf-back" aria-label="Назад" onClick={close}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset("/icons/back.svg")} alt="" width={24} height={24} />
          </button>
        )}
        <label className="sf-box">
          <ISearch />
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
            placeholder={placeholder}
            aria-label="Поиск кружков"
            enterKeyHint="search"
            autoComplete="off"
          />
          {onValue && q && (
            <button type="button" className="icon-btn sf-clear" aria-label="Очистить" onClick={() => (setQ(""), onQuery?.(""))}>
              ✕
            </button>
          )}
          {button && s && !mobile && (
            <button type="submit" className="btn btn-primary sf-go">
              Найти
            </button>
          )}
        </label>
      </form>
      {open && rows.length > 0 && (
        <div className="sf-menu" role="listbox">
          {s.length < 2 && <p className="sf-title">Популярные направления</p>}
          {rows.map((r, i) => (
            <button key={r.key} type="button" role="option" aria-selected={i === hi} className={i === hi ? "on" : ""} onMouseEnter={() => setHi(i)} onClick={r.act}>
              {r.node}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
