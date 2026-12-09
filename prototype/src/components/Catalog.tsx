"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { CITY, FMTS, FMT_NAME, filtersFromParams, filtersToParams, filtersToUrl, toggleFmt, type ClubItem, type Filters, type MapPoint } from "@/lib/catalog";
import { plural, rub } from "@/lib/format";
import { useMobile } from "@/lib/useMobile";
import { useAddress } from "./AddressProvider";
import { ClubCard } from "./ClubCard";
import { Crumbs, Header } from "./Header";
import { IDown, IFilter } from "./icons";
import { SearchField } from "./Search";
import { asset, BASE, orgHref } from "@/lib/base";
import { apiFetch } from "@/lib/api";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: () => <div className="map-loading">Загружаем карту…</div> });

type Result = { total: number; items: ClubItem[]; points?: MapPoint[] };

const AGES = Array.from({ length: 18 }, (_, i) => i + 1);
const MODAL_PRICES = [1000, 1500, 2000];
const WALKS = [10, 20, 30];
const RATINGS = [4.5, 4.7, 4.9];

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
        <button type="button" className="link" onClick={() => (mobile ? setV((x) => ({ ...x, ...reset })) : (apply({ ...f, ...reset }), close()))}>
          Сбросить
        </button>
      </div>
      {render(mobile ? v : f, pick)}
      {mobile && (
        <button type="button" className="btn btn-primary btn-lg btn-block" onClick={() => (apply(v), close())}>
          Применить
        </button>
      )}
    </div>
  );
  return (
    <div className="pop" ref={ref}>
      <button type="button" ref={anchor} className={`chip${on ? " chip-out" : ""}${open ? " chip-open" : ""}`} onClick={() => (setV(f), setOpen((x) => !x))} aria-expanded={open}>
        {label} <IDown />
      </button>
      {open && !mobile && pos && createPortal(panel, document.body)}
      {open && mobile && createPortal(<div className="sheet-wrap"><div className="sheet-backdrop" onClick={close} />{panel}</div>, document.body)}
    </div>
  );
}

const ageLabel = (f: Filters) =>
  f.ageFrom == null && f.ageTo == null ? "Возраст" : f.ageFrom === f.ageTo ? `${f.ageFrom} ${plural(f.ageFrom!, "год", "года", "лет")}` : `${f.ageFrom ?? 2}–${f.ageTo ?? 17} лет`;

/** сколько фильтров включено — число на чипе «Фильтры» (сортировка — отдельная кнопка) */
const activeCount = (f: Filters) =>
  [f.priceMax, f.trial, f.ageFrom ?? f.ageTo, f.walk, f.fmt?.length || null, f.rating].filter((x) => x != null).length;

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
      <button type="button" ref={anchor} className={`chip chip-icon${changed ? " chip-out" : ""}${open ? " chip-open" : ""}`} onClick={() => setOpen((x) => !x)} aria-expanded={open} aria-label={`Сортировка: ${SORT_NAME[value]}`} title={SORT_NAME[value]}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M7 20V4M3 8l4-4 4 4M17 4v16M13 16l4 4 4-4" />
        </svg>
      </button>
      {open && pos && createPortal(
        <div className="sort-pop" role="menu" ref={floating} style={pos}>
          <b>Сначала показывать</b>
          {options.map((k) => (
            <button key={k} type="button" role="menuitemradio" aria-checked={k === value} onClick={() => (onPick(k), close())}>
              {SORT_NAME[k]}
              {k === value && (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="m5 12.5 4.5 4.5L19 7.5" />
                </svg>
              )}
            </button>
          ))}
        </div>,
        document.body,
      )}
    </div>
  );
}

/** Первый экран посадочной страницы, собранный при сборке: H1, крошки, 24 кружка, пагинация, текст и FAQ. */
export type CatalogSeo = {
  h1: string;
  items: ClubItem[];
  total: number;
  page: number;
  crumbs: ReactNode;
  pager: ReactNode;
  below: ReactNode;
};

const definedOnly = (f: Filters) => Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined)) as Filters;
const pathOf = (url: string) => url.split("?")[0];

export function Catalog({ initial, seo, searchMode = false }: { initial: Filters; seo?: CatalogSeo; searchMode?: boolean }) {
  const router = useRouter();
  const { address, ready, locate } = useAddress();
  const [f, setF] = useState<Filters>(initial);
  const [q, setQ] = useState(initial.q ?? "");
  const [res, setRes] = useState<Result | null>(seo ? { total: seo.total, items: seo.items } : null);
  const [points, setPoints] = useState<MapPoint[]>([]);
  const [loading, setLoading] = useState(!seo);
  // фильтры из параметров адреса (?priceMax=…, ?query=…) читаем уже в браузере — страница собрана заранее без них
  const [merged, setMerged] = useState(false);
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

  useEffect(() => {
    const extra = definedOnly(filtersFromParams(new URLSearchParams(location.search)));
    if (Object.keys(extra).length) {
      setF((x) => ({ ...x, ...extra }));
      if (extra.q) setQ(extra.q);
    }
    setMerged(true);
  }, []);

  const initialUrl = filtersToUrl(initial);
  // гость без адреса и без своих фильтров видит ровно собранную страницу — с пагинацией ссылками
  const pristine = !address && filtersToUrl(f) === initialUrl;

  // адресная строка повторяет фильтры: направление и возраст — путь, остальное — параметры, поиск — /?query=
  useEffect(() => {
    if (!merged) return;
    const url = filtersToUrl(f);
    if (pristine || filtersToUrl(f) === initialUrl) {
      if (location.search && !searchMode) history.replaceState(history.state, "", location.pathname);
      return;
    }
    if (searchMode && !f.q) return router.push(url);
    if (!f.q && pathOf(url) !== pathOf(initialUrl)) return router.push(url); // другое направление — своя страница
    history.replaceState(history.state, "", `${BASE}${url}`);
  }, [f, merged, pristine, initialUrl, searchMode, router]);

  useEffect(() => {
    if (!ready || !merged) return;
    const my = ++seq.current;
    setLoading(true);
    const offset = pristine && seo ? (seo.page - 1) * 24 : 0;
    apiFetch(`/api/clubs?${query}${offset ? `&offset=${offset}` : ""}`)
      .then((r) => r.json())
      .then((j: Result) => {
        if (my !== seq.current) return;
        setRes(j);
        setPoints(j.points ?? []);
        setActive(null);
        listRef.current?.scrollTo({ top: 0 });
      })
      .finally(() => my === seq.current && setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, ready, merged]);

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

  const crumbs = [{ href: "/", label: "Маркетплейс" }, { href: undefined, label: `Кружки ${CITY.prep}` }];
  const h1 = f.q ? `Кружки по запросу «${f.q}»` : (seo?.h1 ?? `Кружки и секции для детей ${CITY.prep}`);
  const sort = f.sort ?? (address ? "near" : "rating");
  const dirty = filtersToUrl(f) !== initialUrl;
  // «Сбросить всё» возвращает к самой странице: на странице направления направление остаётся
  const resetAll = () => (setQ(""), setF(searchMode ? {} : initial));

  return (
    <>
      <div className="cat-header">
        <Header />
      </div>
      <div className={`catalog v-${view}`}>
        <div className="panel" ref={listRef}>
          {seo && !f.q ? seo.crumbs : <Crumbs items={crumbs} />}
          <h1 className="cat-h1">{h1}</h1>
          <div className="cat-top">
          <div className="cat-bar">
          <Link href="/" className="m-back" aria-label="На главную">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset("/icons/back.svg")} alt="" width={24} height={24} />
          </Link>
          <SearchField
            className="cat-search"
            placeholder="Название кружка или направление"
            value={q}
            onValue={setQ}
            onQuery={(v) => (setQ(v), set({ q: v.trim() || undefined }))}
          />

          </div>
          <div className="filters">
            <SortPop
              value={sort}
              options={address ? ["near", "rating", "price", "expensive"] : ["rating", "price", "expensive"]}
              changed={f.sort != null}
              onPick={(k) => set({ sort: k === (address ? "near" : "rating") ? undefined : k })}
            />
            <button type="button" className={`chip${activeCount(f) ? " chip-out" : ""}`} onClick={() => setModal(true)}>
              <IFilter /> Фильтры {activeCount(f) > 0 && <span className="chip-badge">{activeCount(f)}</span>}
            </button>
            <FilterPop
              label={f.priceMax ? `До ${rub(f.priceMax)}` : "Цена"}
              on={f.priceMax != null}
              title="Цена занятия, ₽"
              f={f}
              reset={{ priceMax: undefined }}
              apply={setF}
              render={(v, pick) => (
                <div className="chips">
                  {MODAL_PRICES.map((p) => (
                    <button key={p} type="button" className={`chip${v.priceMax === p ? " chip-on" : ""}`} onClick={() => pick({ priceMax: v.priceMax === p ? undefined : p })}>
                      До {p}
                    </button>
                  ))}
                </div>
              )}
            />
            <FilterPop
              label={ageLabel(f)}
              on={f.ageFrom != null || f.ageTo != null}
              title="Возраст ребёнка, лет"
              right
              f={f}
              reset={{ ageFrom: undefined, ageTo: undefined }}
              apply={setF}
              render={(v, pick) => (
                <div className="chips chips-num">
                  {AGES.map((a) => {
                    const on = v.ageFrom === a && v.ageTo === a;
                    return (
                      <button key={a} type="button" className={`chip${on ? " chip-on" : ""}`} onClick={() => pick(on ? { ageFrom: undefined, ageTo: undefined } : { ageFrom: a, ageTo: a })}>
                        {a}
                      </button>
                    );
                  })}
                </div>
              )}
            />
            <button type="button" className={`chip${f.trial ? " chip-on" : ""}`} onClick={() => set({ trial: f.trial ? undefined : true })}>
              Бесплатное пробное занятие
            </button>
            {dirty && (
              <button type="button" className="chip chip-reset" onClick={resetAll}>
                Сбросить всё
              </button>
            )}
          </div>
          </div>

          {res && res.total === 0 && (
            <div className="empty">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={asset("/ill/binoculars.svg")} alt="" width={128} height={96} />
              <b>Нет подходящих вариантов</b>
              Попробуйте изменить запрос или убрать часть фильтров
              <button type="button" className="btn btn-lav" onClick={resetAll}>
                Сбросить фильтры
              </button>
            </div>
          )}

          <div className="cards2" style={{ opacity: loading ? 0.5 : 1, transition: "opacity .15s" }}>
            {res?.items.map((c, i) => <ClubCard key={c.id} c={c} hl={c.id === active} eager={i < 4} />)}
          </div>
          {seo && pristine
            ? seo.pager
            : res &&
              res.items.length < res.total && (
                <button type="button" className="btn btn-lav btn-block cat-more" onClick={loadMore} disabled={more}>
                  {more ? "Загружаем…" : "Показать ещё"}
                </button>
              )}
          {seo && !f.q && seo.below}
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
            fitPoints={address && res ? res.items.slice(0, 8).map((c): MapPoint => [c.id, c.lat, c.lng, c.photos[0] ?? "", c.slug]) : undefined}
            popup={
              popupItem && !mobile ? (
                <>
                  <ClubCard c={popupItem} />
                  <Link href={orgHref(popupItem.slug)} className="btn btn-primary btn-block map-pop-more">
                    Подробнее
                  </Link>
                </>
              ) : null
            }
          />
        </div>
      </div>
      {mobile && view === "map" && popupItem && active && (
        <div className="m-card">
          <button type="button" className="map-pop-x" aria-label="Закрыть" onClick={() => setActive(null)}>
            ✕
          </button>
          <ClubCard c={popupItem} />
        </div>
      )}
      {mobile && !(view === "map" && active) && (
        <button type="button" className="btn btn-primary view-toggle" onClick={() => (setView(view === "map" ? "list" : "map"), setActive(null), window.scrollTo({ top: 0 }))}>
          {view === "map" ? "Показать списком" : "На карте"}
        </button>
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
  const age = v.ageFrom != null && v.ageFrom === v.ageTo ? v.ageFrom : null;
  const toggle = <K extends keyof Filters>(k: K, val: Filters[K]) => set({ [k]: v[k] === val ? undefined : val } as Partial<Filters>);
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal filters-modal" role="dialog" aria-modal="true" aria-label="Фильтры" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 className="h3">Фильтры</h2>
          <div className="modal-head-r">
            <button type="button" className="link" onClick={() => setV({ q: v.q, sort: v.sort })}>Сбросить</button>
            <button type="button" className="icon-btn" aria-label="Закрыть" onClick={onClose}>✕</button>
          </div>
        </div>

        <div className="filters-modal-body">
        <div className="fgroup">
          <p>Цена занятия, ₽</p>
          <div className="chips">
            {MODAL_PRICES.map((p) => (
              <button key={p} type="button" className={`chip${v.priceMax === p ? " chip-on" : ""}`} onClick={() => toggle("priceMax", p)}>
                До {p}
              </button>
            ))}
            <button type="button" className={`chip${v.trial ? " chip-on" : ""}`} onClick={() => set({ trial: v.trial ? undefined : true })}>Бесплатное пробное занятие</button>
          </div>
        </div>

        <div className="fgroup">
          <p>Возраст ребёнка, лет</p>
          <div className="chips chips-num">
            {AGES.map((a) => (
              <button key={a} type="button" className={`chip${age === a ? " chip-on" : ""}`} onClick={() => set(age === a ? { ageFrom: undefined, ageTo: undefined } : { ageFrom: a, ageTo: a })}>
                {a}
              </button>
            ))}
          </div>
        </div>

        {address && (
          <div className="fgroup">
            <p>Время пешком</p>
            <div className="chips">
              {WALKS.map((w) => (
                <button key={w} type="button" className={`chip${v.walk === w ? " chip-on" : ""}`} onClick={() => toggle("walk", w)}>
                  До {w} мин
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="fgroup">
          <p>Оценка Учи.ру</p>
          <div className="chips">
            {RATINGS.map((r) => (
              <button key={r} type="button" className={`chip${v.rating === r ? " chip-on" : ""}`} onClick={() => toggle("rating", r)}>
                От {r.toLocaleString("ru-RU")}
              </button>
            ))}
          </div>
        </div>

        <div className="fgroup">
          <p>Формат занятий</p>
          <div className="chips">
            {FMTS.map((k) => (
              <button key={k} type="button" className={`chip${v.fmt?.includes(k) ? " chip-on" : ""}`} onClick={() => set({ fmt: toggleFmt(v.fmt, k) })}>
                {FMT_NAME[k]}
              </button>
            ))}
          </div>
        </div>

        </div>

        <div className="modal-foot">
          <button type="button" className="btn btn-primary btn-lg btn-block" onClick={() => onApply(v)} disabled={count === 0}>
            {count == null ? "Показать" : count === 0 ? "Ничего не нашлось" : `Показать ${count.toLocaleString("ru-RU")} ${plural(count, "кружок", "кружка", "кружков")}`}
          </button>
        </div>
      </div>
    </div>
  );
}
