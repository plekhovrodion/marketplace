"use client";

import dynamic from "next/dynamic";
import { MetroFilter, MetroPicker } from "./MetroFilter";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { CITY, FMTS, FMT_NAME, filtersToParams, toggleFmt, type ClubItem, type Filters, type MapPoint } from "@/lib/catalog";
import { plural, rub } from "@/lib/format";
import { useMobile } from "@/lib/useMobile";
import { useAddress } from "./AddressProvider";
import { ClubCard } from "./ClubCard";
import { Crumbs, Header } from "./Header";
import { Button, ButtonLink, Chip, CloseButton } from "./Button";
import { IDown, IFilter } from "./icons";
import { SearchField } from "./Search";
import { asset, catalogHref, clubHref } from "@/lib/base";
import { apiFetch } from "@/lib/api";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: () => <div className="map-loading">Загружаем карту…</div> });

type Result = { total: number; items: ClubItem[]; points?: MapPoint[] };

const AGES = Array.from({ length: 18 }, (_, i) => i + 1);
const MODAL_PRICES = [1000, 1500, 2000];
const WALKS = [10, 20, 30];
const RATINGS = [4.5, 4.7, 4.9];

type FilterOptions = { value: Filters; pick: (patch: Partial<Filters>) => void };

function TrialChip({ value, pick }: FilterOptions) {
  return (
    <Chip selected={!!value.trial} onClick={() => pick({ trial: value.trial ? undefined : true })}>
      Бесплатное пробное занятие
    </Chip>
  );
}

function PriceChips({ value, pick, includeTrial }: FilterOptions & { includeTrial?: boolean }) {
  return (
    <div className="chips">
      {MODAL_PRICES.map((price) => (
        <Chip key={price} selected={value.priceMax === price} onClick={() => pick({ priceMax: value.priceMax === price ? undefined : price })}>
          До {price}
        </Chip>
      ))}
      {includeTrial && <TrialChip value={value} pick={pick} />}
    </div>
  );
}

function AgeChips({ value, pick }: FilterOptions) {
  return (
    <div className="chips chips-num">
      {AGES.map((age) => {
        const selected = value.ageFrom === age && value.ageTo === age;
        const next = selected ? undefined : age;
        return (
          <Chip key={age} selected={selected} onClick={() => pick({ ageFrom: next, ageTo: next })}>
            {age}
          </Chip>
        );
      })}
    </div>
  );
}

const noop = () => {};

function useOutside(onClose: () => void, extra?: RefObject<HTMLElement | null>) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => {
      const t = e.target as Node;
      if (ref.current?.contains(t) || extra?.current?.contains(t)) return;
      onClose();
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [onClose, extra]);
  return ref;
}

/**
 * Меню фильтра живёт поверх страницы (в body), а не внутри списка:
 * список прокручивается и обрезает всё, что выходит за его край, — из-за этого меню цены и возраста уезжали под карту.
 */
function useFloating(open: boolean, width: number, right: boolean, close: () => void) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  useEffect(() => {
    if (!open || !anchor.current) return setPos(null);
    const r = anchor.current.getBoundingClientRect();
    const left = Math.max(8, Math.min(right ? r.right - width : r.left, window.innerWidth - width - 8));
    setPos({ top: r.bottom + 8, left });
    // список прокрутили или окно изменилось — меню отрывается от кнопки, закрываем
    const h = () => close();
    const scroller = anchor.current.closest(".panel");
    scroller?.addEventListener("scroll", h);
    window.addEventListener("resize", h);
    return () => {
      scroller?.removeEventListener("scroll", h);
      window.removeEventListener("resize", h);
    };
  }, [open, width, right, close]);
  return { anchor, pos };
}

/**
 * Фильтр-чип с панелью, как в макете: заголовок, «Сбросить», сетка значений.
 * На компьютере значение применяется сразу, на телефоне — шторка снизу и «Применить».
 */
function FilterPop({ label, on, title, f, reset, apply, render, right }: {
  label: string;
  /** прижать панель к правому краю чипа, чтобы не вылезала за список */
  right?: boolean;
  on: boolean;
  title: string;
  f: Filters;
  reset: Partial<Filters>;
  apply: (v: Filters) => void;
  render: (v: Filters, pick: (p: Partial<Filters>) => void) => ReactNode;
}) {
  const mobile = useMobile();
  const [open, setOpen] = useState(false);
  const [v, setV] = useState<Filters>(f);
  const close = useCallback(() => setOpen(false), []);
  const floating = useRef<HTMLDivElement>(null);
  const { anchor, pos } = useFloating(open && !mobile, 320, !!right, close);
  // шторка на телефоне живёт в body — клик «снаружи» её не закрывает, для этого есть фон
  const ref = useOutside(mobile ? noop : close, floating);
  const pick = (p: Partial<Filters>) => (mobile ? setV((x) => ({ ...x, ...p })) : (apply({ ...f, ...p }), close()));
  const panel = (
    <div className={`fpop${right ? " fpop-r" : ""}${mobile ? "" : " fpop-fixed"}`} role="dialog" aria-label={title} ref={floating} style={mobile || !pos ? undefined : pos}>
      <div className="fpop-head">
        <b>{title}</b>
        <Button variant="link" onClick={() => (mobile ? setV((x) => ({ ...x, ...reset })) : (apply({ ...f, ...reset }), close()))}>
          Сбросить
        </Button>
      </div>
      {render(mobile ? v : f, pick)}
      {mobile && (
        <Button large block onClick={() => (apply(v), close())}>
          Применить
        </Button>
      )}
    </div>
  );
  return (
    <div className="pop" ref={ref}>
      <Chip ref={anchor} active={on} onClick={() => (setV(f), setOpen((x) => !x))} aria-expanded={open}>
        {label} <IDown />
      </Chip>
      {open && !mobile && pos && createPortal(panel, document.body)}
      {open && mobile && createPortal(<div className="sheet-wrap"><div className="sheet-backdrop" onClick={close} />{panel}</div>, document.body)}
    </div>
  );
}

const ageLabel = (f: Filters) =>
  f.ageFrom == null && f.ageTo == null ? "Возраст" : f.ageFrom === f.ageTo ? `${f.ageFrom} ${plural(f.ageFrom!, "год", "года", "лет")}` : `${f.ageFrom ?? 2}–${f.ageTo ?? 17} лет`;

/** сколько фильтров включено — число на чипе «Фильтры» (сортировка — отдельная кнопка) */
const activeCount = (f: Filters) =>
  [f.priceMax, f.trial, f.ageFrom ?? f.ageTo, f.walk, f.fmt?.length || null, f.rating, f.metro?.length || null].filter((x) => x != null).length;

const SORT_NAME = { near: "Ближе к дому", rating: "С высокой оценкой", price: "Дешевле", expensive: "Дороже" } as const;
type Sort = keyof typeof SORT_NAME;

/** Сортировка — маленькая кнопка-иконка с меню «Сначала показывать» */
function SortPop({ value, options, changed, onPick }: { value: Sort; options: Sort[]; changed: boolean; onPick: (s: Sort) => void }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const floating = useRef<HTMLDivElement>(null);
  const { anchor, pos } = useFloating(open, 300, false, close);
  const ref = useOutside(close, floating);
  return (
    <div className="pop" ref={ref}>
      <Chip ref={anchor} className="chip-icon" active={changed} onClick={() => setOpen((x) => !x)} aria-expanded={open} aria-label={`Сортировка: ${SORT_NAME[value]}`} title={SORT_NAME[value]}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M7 20V4M3 8l4-4 4 4M17 4v16M13 16l4 4 4-4" />
        </svg>
      </Chip>
      {open && pos && createPortal(
        <div className="sort-pop" role="menu" ref={floating} style={pos}>
          <b>Сначала показывать</b>
          {options.map((k) => (
            <Button key={k} variant="plain" role="menuitemradio" aria-checked={k === value} onClick={() => (onPick(k), close())}>
              {SORT_NAME[k]}
              {k === value && (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
              )}
            </Button>
          ))}
        </div>,
        document.body,
      )}
    </div>
  );
}

export function Catalog({ initial }: { initial: Filters }) {
  const { address, ready, locate } = useAddress();
  const [f, setF] = useState<Filters>(initial);
  const [q, setQ] = useState(initial.q ?? "");
  const [res, setRes] = useState<Result | null>(null);
  const [points, setPoints] = useState<MapPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const mobile = useMobile();
  // на телефоне карта и список — два экрана, как в макете
  const [view, setView] = useState<"map" | "list">("map");
  const seq = useRef(0);
  const listRef = useRef<HTMLDivElement>(null);

  const query = useMemo(() => {
    const p = filtersToParams({ ...f, lat: address?.lat, lng: address?.lng }, true);
    return p.toString();
  }, [f, address]);

  // адресная строка повторяет фильтры — можно вернуться «Назад» и поделиться ссылкой
  useEffect(() => {
    const url = asset(catalogHref(filtersToParams(f)));
    if (url !== location.pathname + location.search) history.replaceState(null, "", url + location.hash);
  }, [f]);

  useEffect(() => {
    if (!ready) return;
    const my = ++seq.current;
    setLoading(true);
    apiFetch(`/api/clubs?${query}`)
      .then((r) => r.json())
      .then((j: Result) => {
        if (my !== seq.current) return;
        setRes(j);
        setPoints(j.points ?? []);
        setActive(null);
        listRef.current?.scrollTo({ top: 0 });
      })
      .finally(() => my === seq.current && setLoading(false));
  }, [query, ready]);

  // поиск по мере ввода
  useEffect(() => {
    const t = setTimeout(() => setF((x) => (x.q === (q.trim() || undefined) ? x : { ...x, q: q.trim() || undefined })), 350);
    return () => clearTimeout(t);
  }, [q]);

  const loadMore = async () => {
    if (!res || more) return;
    setMore(true);
    try {
      const r = await apiFetch(`/api/clubs?${query}&offset=${res.items.length}&points=0`);
      const j = (await r.json()) as Result;
      setRes((x) => (x ? { ...x, items: [...x.items, ...j.items] } : j));
    } finally {
      setMore(false);
    }
  };

  const set = (patch: Partial<Filters>) => setF((x) => ({ ...x, ...patch }));
  const activeItem = res?.items.find((c) => c.id === active) ?? null;
  const [popupItem, setPopupItem] = useState<ClubItem | null>(null);

  // кружок с карты, которого нет на текущей странице списка — догружаем
  useEffect(() => {
    if (!active) return setPopupItem(null);
    if (activeItem) return setPopupItem(activeItem);
    const p = new URLSearchParams(query);
    p.set("id", active);
    apiFetch(`/api/club?${p}`)
      .then((r) => r.json())
      .then((j: { item: ClubItem | null }) => setPopupItem(j.item));
  }, [active, activeItem, query]);

  const crumbs = [{ href: "/", label: "Главная" }, { href: undefined, label: CITY.name }];
  const sort = f.sort ?? (address ? "near" : "rating");
  const dirty = !!f.q || !!f.sort || activeCount(f) > 0;
  const resetAll = () => (setQ(""), setF({}));

  return (
    <>
      <div className="cat-header">
        <Header hint="map" />
      </div>
      <div className={`catalog v-${view}`}>
        <div className="panel" ref={listRef}>
          <Crumbs items={crumbs} />
          <div className="cat-top">
          <div className="cat-bar">
          <ButtonLink href="/" variant="plain" className="m-back" aria-label="На главную">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset("/icons/back.svg")} alt="" width={24} height={24} />
          </ButtonLink>
          <SearchField
            className="cat-search"
            placeholder="Название кружка или направление"
            value={q}
            onValue={setQ}
            onQuery={(v) => (setQ(v), set({ q: v.trim() || undefined }))}
          />

          </div>
          <div className="filters">
            <MetroFilter value={f.metro} onApply={metro => set({ metro })} />
            <SortPop
              value={sort}
              options={address ? ["near", "rating", "price", "expensive"] : ["rating", "price", "expensive"]}
              changed={f.sort != null}
              onPick={(k) => set({ sort: k === (address ? "near" : "rating") ? undefined : k })}
            />
            <Chip active={activeCount(f) > 0} aria-haspopup="dialog" onClick={() => setModal(true)}>
              <IFilter /> Фильтры {activeCount(f) > 0 && <span className="chip-badge">{activeCount(f)}</span>}
            </Chip>
            <FilterPop
              label={f.priceMax ? `До ${rub(f.priceMax)}` : "Цена"}
              on={f.priceMax != null}
              title="Цена занятия, ₽"
              f={f}
              reset={{ priceMax: undefined }}
              apply={setF}
              render={(v, pick) => <PriceChips value={v} pick={pick} />}
            />
            <FilterPop
              label={ageLabel(f)}
              on={f.ageFrom != null || f.ageTo != null}
              title="Возраст ребёнка, лет"
              right
              f={f}
              reset={{ ageFrom: undefined, ageTo: undefined }}
              apply={setF}
              render={(v, pick) => <AgeChips value={v} pick={pick} />}
            />
            <TrialChip value={f} pick={set} />
            {dirty && (
              <Chip className="chip-reset" onClick={resetAll}>
                Сбросить всё
              </Chip>
            )}
          </div>
          </div>

          {res && res.total === 0 && (
            <div className="empty">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset("/ill/binoculars.svg")} alt="" width={128} height={96} />
              <b>Нет подходящих вариантов</b>
              Попробуйте изменить запрос или убрать часть фильтров
              <Button variant="lav" onClick={resetAll}>
                Сбросить фильтры
              </Button>
            </div>
          )}

          <div className="cards2" style={{ opacity: loading ? 0.5 : 1, transition: "opacity .15s" }}>
            {res?.items.map((c) => <ClubCard key={c.id} c={c} hl={c.id === active} />)}
          </div>
          {res && res.items.length < res.total && (
            <Button variant="lav" block className="cat-more" onClick={loadMore} disabled={more}>
              {more ? "Загружаем…" : "Показать ещё"}
            </Button>
          )}
        </div>

        <div className="map-wrap">
          <MapView
            center={address ?? CITY}
            zoom={address ? 13 : 10}
            points={points}
            home={address}
            onLocate={() => locate()}
            activeId={active}
            onSelect={setActive}
            onMapClick={() => setActive(null)}
            fit
            fitPoints={address && res ? res.items.slice(0, 8).map((c) => [c.id, c.lat, c.lng, c.photos[0] ?? ""] as MapPoint) : undefined}
            popup={
              popupItem && !mobile ? (
                <>
                  <ClubCard c={popupItem} />
                  <ButtonLink href={clubHref(popupItem.slug)} block className="map-pop-more">
                    Подробнее
                  </ButtonLink>
                </>
              ) : null
            }
          />
        </div>
      </div>
      {mobile && view === "map" && popupItem && active && (
        <div className="m-card">
          <CloseButton onClick={() => setActive(null)} />
          <ClubCard c={popupItem} />
        </div>
      )}
      {mobile && !(view === "map" && active) && (
        <Button className="view-toggle" onClick={() => (setView(view === "map" ? "list" : "map"), setActive(null), window.scrollTo({ top: 0 }))}>
          {view === "map" ? "Показать списком" : "На карте"}
        </Button>
      )}
      {modal && <FiltersModal value={{ ...f }} address={!!address} onClose={() => setModal(false)} onApply={(v) => (setF(v), setModal(false))} />}
    </>
  );
}

function FiltersModal({ value, address, onClose, onApply }: { value: Filters; address: boolean; onClose: () => void; onApply: (f: Filters) => void }) {
  const [v, setV] = useState<Filters>(value);
  const [count, setCount] = useState<number | null>(null);
  const { address: addr } = useAddress();
  const set = (patch: Partial<Filters>) => setV((x) => ({ ...x, ...patch }));
  useEffect(() => {
    const t = setTimeout(() => {
      apiFetch(`/api/clubs?${filtersToParams({ ...v, lat: addr?.lat, lng: addr?.lng }, true)}&points=0`)
        .then((r) => r.json())
        .then((j: Result) => setCount(j.total));
    }, 200);
    return () => clearTimeout(t);
  }, [v, addr]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const toggle = <K extends keyof Filters>(k: K, val: Filters[K]) => set({ [k]: v[k] === val ? undefined : val } as Partial<Filters>);
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal filters-modal" role="dialog" aria-modal="true" aria-label="Фильтры" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 className="h3">Фильтры</h2>
          <div className="modal-head-r">
            <Button variant="link" onClick={() => setV({ q: v.q, sort: v.sort })}>Сбросить</Button>
            <CloseButton onClick={onClose} />
          </div>
        </div>

        <div className="filters-modal-body">
        <div className="fgroup">
          <p>Метро</p>
          <MetroPicker value={v.metro} onChange={metro => set({ metro })} />
        </div>

        <div className="fgroup">
          <p>Цена занятия, ₽</p>
          <PriceChips value={v} pick={set} includeTrial />
        </div>

        <div className="fgroup">
          <p>Возраст ребёнка, лет</p>
          <AgeChips value={v} pick={set} />
        </div>

        {address && (
          <div className="fgroup">
            <p>Время пешком</p>
            <div className="chips">
              {WALKS.map((w) => (
                <Chip key={w} selected={v.walk === w} onClick={() => toggle("walk", w)}>
                  До {w} мин
                </Chip>
              ))}
            </div>
          </div>
        )}

        <div className="fgroup">
          <p>Оценка</p>
          <div className="chips">
            {RATINGS.map((r) => (
              <Chip key={r} selected={v.rating === r} onClick={() => toggle("rating", r)}>
                От {r.toLocaleString("ru-RU")}
              </Chip>
            ))}
          </div>
        </div>

        <div className="fgroup">
          <p>Формат занятий</p>
          <div className="chips">
            {FMTS.map((k) => (
              <Chip key={k} selected={!!v.fmt?.includes(k)} onClick={() => set({ fmt: toggleFmt(v.fmt, k) })}>
                {FMT_NAME[k]}
              </Chip>
            ))}
          </div>
        </div>

        </div>

        <div className="modal-foot">
          <Button large block onClick={() => onApply(v)} disabled={count === 0}>
            {count == null ? "Показать" : count === 0 ? "Ничего не нашлось" : `Показать ${count.toLocaleString("ru-RU")} ${plural(count, "кружок", "кружка", "кружков")}`}
          </Button>
        </div>
      </div>
    </div>
  );
}
