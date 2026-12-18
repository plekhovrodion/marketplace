"use client";

import dynamic from "next/dynamic";
import { MetroPicker } from "./MetroFilter";
import { useEffect, useMemo, useRef, useState } from "react";
import { CITY, FMTS, FMT_NAME, filtersToParams, toggleFmt, type ClubItem, type Filters, type MapPoint } from "@/lib/catalog";
import { plural, rub } from "@/lib/format";
import { useMobile } from "@/lib/useMobile";
import { useAddress } from "./AddressProvider";
import { ClubCard } from "./ClubCard";
import { PageBack, Header } from "./Header";
import { Button, ButtonLink, Chip, CloseButton } from "./Button";
import { IFilter, ISidebar } from "./icons";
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

function PriceChips({ value, pick }: FilterOptions) {
  return (
    <div className="chips">
      {MODAL_PRICES.map((price) => (
        <Chip key={price} selected={value.priceMax === price} onClick={() => pick({ priceMax: value.priceMax === price ? undefined : price })}>
          До {price}
        </Chip>
      ))}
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

const activeCount = (f: Filters) =>
  [f.priceMax, f.trial, f.ageFrom ?? f.ageTo, f.walk, f.fmt?.length || null, f.rating, f.metro?.length || null].filter(value => value != null).length;

const SORT_NAME = { near: "Ближе ко мне", rating: "С высокой оценкой", price: "Дешевле", expensive: "Дороже" } as const;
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
  const [listHidden, setListHidden] = useState(false);
  useEffect(() => {
    setListHidden(history.state?.clubListHidden === true);
  }, []);
  const toggleList = (hidden: boolean) => {
    history.replaceState({ ...history.state, clubListHidden: hidden }, "");
    setListHidden(hidden);
    requestAnimationFrame(() => (hidden ? showListButton : hideListButton).current?.focus());
  };
  const hideListButton = useRef<HTMLButtonElement>(null);
  const showListButton = useRef<HTMLButtonElement>(null);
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
    if (url !== location.pathname + location.search) history.replaceState(history.state, "", url + location.hash);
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

  const resetAll = () => (setQ(""), setF({}));

  return (
    <>
      <div className="cat-header">
        <Header hint="map" />
      </div>
      <div className={`catalog v-${view}${listHidden ? " list-hidden" : ""}`}>
        <div className="panel" id="club-list" ref={listRef}>
          <div className="catalog-navigation">
            <PageBack />
            <Button ref={hideListButton} variant="gray" className="list-toggle list-toggle-icon" aria-label="Скрыть список" title="Скрыть список" aria-expanded={!listHidden}
              aria-controls="club-list" onClick={() => toggleList(true)}>
              <ISidebar />
            </Button>
          </div>
          <div className="cat-top">
          <div className="cat-bar">
          <SearchField
            className="cat-search"
            placeholder="Название кружка или направление"
            value={q}
            onValue={setQ}
            onQuery={(v) => (setQ(v), set({ q: v.trim() || undefined }))}
          />

          <Button variant="gray" className="catalog-filter-button" aria-label="Фильтры"
            aria-haspopup="dialog" aria-expanded={modal} onClick={() => setModal(true)}>
            <IFilter />
            {activeCount(f) > 0 && <span className="chip-badge">{activeCount(f)}</span>}
          </Button>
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
          {listHidden && (
            <div className="list-show">
              <PageBack />
              <Button
                ref={showListButton}
                variant="gray"
                className="list-toggle"
                aria-expanded={false}
                aria-controls="club-list"
                onClick={() => toggleList(false)}
              >
                <ISidebar collapsed />Показать список
              </Button>
            </div>
          )}
          <MapView
            rememberView="catalog"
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
    let cancelled = false;
    setCount(null);
    const timer = setTimeout(() => {
      apiFetch(`/api/clubs?${filtersToParams({ ...v, lat: addr?.lat, lng: addr?.lng }, true)}&points=0`)
        .then(response => response.json())
        .then((result: Result) => { if (!cancelled) setCount(result.total); })
        .catch(() => { if (!cancelled) setCount(null); });
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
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
          <CloseButton onClick={onClose} />
        </div>

        <div className="filters-modal-body">
        <div className="fgroup">
          <p>Сначала показывать</p>
          <div className="chips">
            {(address ? ["near", "rating", "price", "expensive"] as const : ["rating", "price", "expensive"] as const).map(sort => (
              <Chip key={sort} selected={(v.sort ?? (address ? "near" : "rating")) === sort}
                onClick={() => set({ sort })}>{SORT_NAME[sort]}</Chip>
            ))}
          </div>
        </div>
        <div className="fgroup">
          <p>Метро</p>
          <MetroPicker value={v.metro} onChange={metro => set({ metro })} />
        </div>

        <div className="fgroup">
          <p>Цена занятия, ₽</p>
          <PriceChips value={v} pick={set} />
        </div>

        <div className="fgroup" role="group" aria-label="Бесплатное пробное занятие">
          <TrialChip value={v} pick={set} />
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
          <Button large variant="gray" onClick={() => setV({ q: v.q })}>Сбросить</Button>
          <Button large onClick={() => onApply(v)} disabled={count === 0}>
            {count == null ? "Показать" : count === 0 ? "Ничего не нашлось" : `Показать ${count.toLocaleString("ru-RU")} ${plural(count, "кружок", "кружка", "кружков")}`}
          </Button>
        </div>
      </div>
    </div>
  );
}
