"use client";

import { ResponsiveDialog, ResponsivePopup } from "@/components/ResponsiveDialog";
import { MapSkeleton, CardSkeletons, Skeleton } from "./Skeleton";
import {usePublications} from "@/lib/publications";
import dynamic from "next/dynamic";
import { dismiss } from "./dismiss";
import { MetroPicker } from "./MetroFilter";
import { useEffect, useMemo, useRef, useState } from "react";
import { CITY, FMTS, FMT_NAME, filtersToParams, toggleFmt, type ClubItem, type Filters, type MapPoint } from "@/lib/catalog";
import { plural } from "@/lib/format";
import { useMobile, useTouchControls } from "@/lib/useMobile";
import { useAddress } from "./AddressProvider";
import { ClubCard } from "./ClubCard";
import { Header, PageBack } from "./Header";
import { Button, ButtonLink, Chip, CloseButton } from "./Button";
import { IFilter } from "./icons";
import { SearchField } from "./Search";
import { asset, catalogHref, clubHref } from "@/lib/base";
import { apiFetch } from "@/lib/api";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: MapSkeleton });

type Result = { total: number; items: ClubItem[]; points?: MapPoint[] };

const AGES = Array.from({ length: 17 }, (_, i) => i + 1);
const MODAL_PRICES = [1000, 1500, 2000];


type FilterOptions = { value: Filters; pick: (patch: Partial<Filters>) => void };

function PriceChips({ value, pick }: FilterOptions) {
  return (
    <div className="chips">
      {MODAL_PRICES.map((price) => (
        <Chip key={price} selected={value.priceMax === price} onClick={() => pick({ priceMax: value.priceMax === price ? undefined : price })}>
          До {price} ₽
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
  [f.priceMax, f.trial, f.ageFrom ?? f.ageTo, f.fmt?.length || null, f.rating, f.metro?.length || null].filter(value => value != null).length;

const SORT_NAME = { price: "Дешевле", expensive: "Дороже" } as const;
export function Catalog({ initial,focusId="" }: { initial: Filters;focusId?:string }) {
  const publications=usePublications();
  const [located, setLocated] = useState<{lat:number;lng:number} | null>(null);
  const [focus,setFocus]=useState(focusId);
  const focused=publications?.rows.find(row=>row.id===focus);
  const target=focused?.live;
  const version=publications?.rows.map(row=>[row.id,row.updated].join(":")).join(",")??"";
  const { address, ready, locate } = useAddress();
  const [f, setF] = useState<Filters>(() => ({
    ...initial,
    walk: undefined,
    sort: initial.sort === "near" ? undefined : initial.sort,
  }));
  const [q, setQ] = useState(initial.q ?? "");
  const [res, setRes] = useState<Result | null>(null);
  const [points, setPoints] = useState<MapPoint[]>([]);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const mobile = useMobile();
  const touch = useTouchControls();
  // на телефоне карта и список — два экрана, как в макете
  const [view, setView] = useState<"map" | "list">("map");
  const seq = useRef(0);
  const sheet = touch && (!mobile || view === "map");
  const mapCard = useRef<HTMLDialogElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const query = useMemo(() => {
    const p = filtersToParams({ ...f, lat: address?.lat, lng: address?.lng }, true);
    return p.toString();
  }, [f, address]);

  // адресная строка повторяет фильтры — можно вернуться «Назад» и поделиться ссылкой
  useEffect(() => {
    const params=filtersToParams(f);
    if(focus)params.set("focus",focus);
    const url = asset(catalogHref(params));
    if (url !== location.pathname + location.search) history.replaceState(history.state, "", url + location.hash);
  }, [f,focus]);

  useEffect(() => {
    if (!ready || !publications) return;
    const my = ++seq.current;
    setFailed(false);
    setLoading(true);
    apiFetch(`/api/clubs?${query}`)
      .then((r) => r.json())
      .then((j: Result) => {
        if (my !== seq.current) return;
        setRes(j);
        setPoints(j.points ?? []);
        setActive(focus && j.points?.some(p=>p[0]===focus)?focus:null);
        listRef.current?.scrollTo({ top: 0 });
      })
      .catch(() => { if (my === seq.current) setFailed(true); })
      .finally(() => my === seq.current && setLoading(false));
  }, [query, ready,version,!!publications,focus]);

  // поиск по мере ввода
  useEffect(() => {
    const t = setTimeout(() => { if(q.trim()!==(f.q??""))setFocus("");setF((x) => (x.q === (q.trim() || undefined) ? x : { ...x, q: q.trim() || undefined }));}, 350);
    return () => clearTimeout(t);
  }, [q]);

  const loadMore = async () => {
    if (!res || more || loading) return;
    const my = seq.current;
    setFailed(false);
    setMore(true);
    try {
      const r = await apiFetch(`/api/clubs?${query}&offset=${res.items.length}&points=0`);
      const j = (await r.json()) as Result;
      if (my !== seq.current) return;
      setRes((x) => (x ? { ...x, items: [...x.items, ...j.items] } : j));
    } catch {
      if (my === seq.current) setFailed(true);
    } finally {
      setMore(false);
    }
  };

  const set = (patch: Partial<Filters>) => {setLocated(null);setFocus("");setF((x) => ({ ...x, ...patch }));};
  const activeItem = res?.items.find((c) => c.id === active) ?? null;
  const [popupFailure, setPopupFailure] = useState("");
  const [remoteItem, setRemoteItem] = useState<ClubItem | null>(null);
  const popupItem = activeItem ?? (remoteItem?.id === active ? remoteItem : null);

  // A pin can be outside the current page of results.
  useEffect(() => {
    if (!active || activeItem) return;
    setPopupFailure("");
    let current = true;
    const p = new URLSearchParams(query);
    p.set("id", active);
    apiFetch(`/api/club?${p}`)
      .then(r => r.json())
      .then(({ item }: { item: ClubItem | null }) => {
        if (!current) return;
        if (item) setRemoteItem(item);
        else setPopupFailure(active);
      })
      .catch(() => { if (current) setPopupFailure(active); });
    return () => { current = false; };
  }, [active, activeItem, query]);

  const pendingCard = popupFailure === active ? (
    <p role="alert">Не удалось загрузить кружок. Откройте карточку ещё раз.</p>
  ) : (
    <>
      <CardSkeletons count={1} />
      <Skeleton height={48} />
    </>
  );
  const resetAll = () => (setLocated(null), setQ(""), setF({}));

  return (
    <>
      <div className={`catalog v-${view}`}>
        <div className="panel" id="club-list" ref={listRef}>
          <div className="catalog-navigation">
            <Header hint="map" back="/" />
          </div>
          <div className="cat-top">
          <div className="cat-bar">
          <PageBack />
          <SearchField
            className="cat-search"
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
              <Button variant="gray" onClick={resetAll}>
                Сбросить фильтры
              </Button>
            </div>
          )}

          {failed && <p role="alert">Не удалось загрузить кружки. Попробуйте ещё раз.</p>}
          <div className="cards2" aria-busy={loading || more} style={{ opacity: loading && res ? 0.5 : 1, transition: "opacity .15s" }}>
            {!res && loading && <CardSkeletons count={4} />}
            {res?.items.map((c) => <ClubCard key={c.id} c={c} hl={c.id === active} />)}
            {more && <CardSkeletons count={2} />}
          </div>
          {res && res.items.length < res.total && (
            <Button variant="gray" block className="cat-more" onClick={loadMore} disabled={more}>
              {more ? "Загружаем…" : "Показать ещё"}
            </Button>
          )}
        </div>

        <div className="map-wrap">
          <MapView
            rememberView="catalog"
            key={target?.point?focus:"catalog"}
            center={target?.point ?? located ?? address ?? CITY}
            zoom={target?.point ? 17 : located ? 15 : address ? 13 : 10}
            points={points}
            home={address}
            onLocate={centerAt => locate(true, point => {
              setActive(null);
              setFocus("");
              setLocated(point);
              centerAt(point);
            })}
            activeId={active}
            onSelect={setActive}
            onMapClick={() => setActive(null)}
            fit={!target && !(located && located.lat === address?.lat && located.lng === address.lng)}
            fitPoints={address && res ? res.items.slice(0, 8).map((c) => [c.id, c.lat, c.lng, c.photos[0] ?? ""] as MapPoint) : undefined}
            popup={
              active && !touch && (popupItem ? (
                <>
                  <ClubCard c={popupItem} />
                  <ButtonLink href={clubHref(popupItem.slug)} block className="map-pop-more">
                    Подробнее
                  </ButtonLink>
                </>
              ) : pendingCard)
            }
          />
        </div>
      </div>
      {sheet && active && (
        <ResponsiveDialog ref={mapCard} touchSheet className="m-card" showOnMount
          aria-label={popupItem?.name || "Кружок"} onClose={() => setActive(null)}>
          <CloseButton onClick={() => dismiss(mapCard.current)} />
          {popupItem ? (
            <>
              <ClubCard c={popupItem} />
              <ButtonLink href={clubHref(popupItem.slug)} block>Подробнее</ButtonLink>
            </>
          ) : pendingCard}
        </ResponsiveDialog>
      )}
      {mobile && !(view === "map" && active) && (
        <Button className="view-toggle" onClick={() => (setView(view === "map" ? "list" : "map"), setActive(null), window.scrollTo({ top: 0 }))}>
          <span>{view === "map" ? "Показать списком" : "На карте"}</span>
        </Button>
      )}
      {modal && <FiltersModal value={{ ...f }} onClose={() => setModal(false)} onApply={(v) => (setLocated(null), setF(v), setModal(false))} />}
    </>
  );
}

function FiltersModal({ value, onClose, onApply }: { value: Filters; onClose: () => void; onApply: (f: Filters) => void }) {
  const backdrop = useRef<HTMLDivElement | HTMLDialogElement>(null);
  const applyAfterClose = useRef(false);
  const finish = () => applyAfterClose.current ? onApply(v) : onClose();
  const close = (apply = false) => {
    applyAfterClose.current = apply;
    dismiss(backdrop.current, finish);
  };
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
  return (
    <ResponsivePopup backdrop={backdrop} className="modal filters-modal" label="Фильтры" onClose={finish}>
        <div className="modal-head">
          <h2 className="h3">Фильтры</h2>
          <CloseButton onClick={() => close()} />
        </div>

        <div className="filters-modal-body">
        <div className="fgroup">
          <p>Сначала показывать</p>
          <div className="chips">
            {(["price", "expensive"] as const).map(sort => (
              <Chip key={sort} selected={v.sort === sort}
                onClick={() => set({ sort: v.sort === sort ? undefined : sort })}>{SORT_NAME[sort]}</Chip>
            ))}
          </div>
        </div>
        <label className="fgroup trial-filter">
          <input
            type="checkbox"
            checked={!!v.trial}
            onChange={event => set({ trial: event.target.checked || undefined })}
          />
          Бесплатное пробное занятие
        </label>

        <div className="fgroup">
          <p>Метро</p>
          <MetroPicker value={v.metro} onChange={metro => set({ metro })} />
        </div>

        <div className="fgroup">
          <p>Цена занятия</p>
          <PriceChips value={v} pick={set} />
        </div>

        <div className="fgroup">
          <p>Возраст ребёнка, лет</p>
          <AgeChips value={v} pick={set} />
        </div>

        {["Как проходят занятия", "Где проходят занятия"].map((heading, i) => (
          <div className="fgroup" key={heading}>
            <p>{heading}</p>
            <div className="chips">
              {FMTS.slice(i * 2, i * 2 + 2).map(k => (
                <Chip key={k} selected={!!v.fmt?.includes(k)} onClick={() => set({ fmt: toggleFmt(v.fmt, k) })}>
                  {FMT_NAME[k]}
                </Chip>
              ))}
            </div>
          </div>
        ))}
        </div>

        <div className="modal-foot">
          <Button large variant="gray" onClick={() => setV({ q: v.q })}>Сбросить</Button>
          <Button large onClick={() => close(true)} disabled={count === 0}>
            {count == null ? "Показать" : count === 0 ? "Ничего не нашлось" : `Показать ${count.toLocaleString("ru-RU")} ${plural(count, "кружок", "кружка", "кружков")}`}
          </Button>
        </div>
    </ResponsivePopup>
  );
}
