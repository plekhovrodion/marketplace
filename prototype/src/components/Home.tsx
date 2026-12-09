"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CITY, type ClubItem, type MapPoint } from "@/lib/catalog";
import { useAddress } from "./AddressProvider";
import { ClubCard } from "./ClubCard";
import { Header } from "./Header";
import { IChevron, IExpand, ILocate } from "./icons";
import { SearchField } from "./Search";
import { clubHref } from "@/lib/base";
import { apiFetch } from "@/lib/api";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: () => <div className="map-loading">Загружаем карту…</div> });

export function HomeHero({ points }: { points: MapPoint[] }) {
  const router = useRouter();
  const { address, ready, setAddress } = useAddress();
  const center = address ?? CITY;
  const [locating, setLocating] = useState(false);
  const [geoErr, setGeoErr] = useState<string | null>(null);
  // геопозиция → адрес «дома»: подписываем его через обратное геокодирование
  const locate = (silent = false) => {
    if (!navigator.geolocation) return !silent && setGeoErr("Браузер не умеет определять местоположение");
    setLocating(true);
    setGeoErr(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        let label: string | null = null;
        try {
          label = ((await (await apiFetch(`/api/geocode?lat=${lat}&lng=${lng}`)).json()) as { label: string | null }).label;
        } catch {
          /* без подписи тоже можно */
        }
        setAddress({ lat, lng, label: label ?? "Моё местоположение" });
        setLocating(false);
      },
      (e) => {
        setLocating(false);
        if (!silent) setGeoErr(e.code === e.PERMISSION_DENIED ? "Разрешите доступ к геопозиции в настройках браузера" : "Не получилось определить местоположение");
      },
      { timeout: 10000, maximumAge: 60000 },
    );
  };
  // при входе один раз за сессию спрашиваем геопозицию, если адрес ещё не выбран
  useEffect(() => {
    if (!ready || address) return;
    try {
      if (sessionStorage.getItem("proto.geoAsked")) return;
      sessionStorage.setItem("proto.geoAsked", "1");
    } catch {
      /* приватный режим */
    }
    locate(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);
  useEffect(() => {
    if (!geoErr) return;
    const t = setTimeout(() => setGeoErr(null), 4000);
    return () => clearTimeout(t);
  }, [geoErr]);
  const [near, setNear] = useState<MapPoint[] | null>(null);
  useEffect(() => {
    setNear(null);
    if (!address) return;
    apiFetch(`/api/points?lat=${address.lat}&lng=${address.lng}`)
      .then((r) => r.json())
      .then((j: { points: MapPoint[] }) => setNear(j.points))
      .catch(() => {});
  }, [address]);
  return (
    <div className="hero">
      <div className="hero-bg" />
      <div className="wrap hero-in">
        <Header onPurple />
        <h1 className="display">Кружки и секции <span className="hl">рядом с домом</span></h1>
        <SearchField className="hero-search" placeholder="Введите направление, название кружка или адрес" button />
        <div className="hero-map">
          <MapView
            key={address ? `${address.lat},${address.lng}` : "city"}
            center={center}
            zoom={address ? 14 : 11}
            points={address && near ? near : points}
            home={address}
            fit={false}
            controls={false}
            scrollZoom={false}
            onSelect={(id) => router.push(clubHref(id))}
            onMapClick={() => router.push("/kruzhki")}
          />
          <Link href="/kruzhki" className="hero-map-link" aria-label="Открыть карту кружков" tabIndex={-1} />
          <Link href="/kruzhki" className="hero-map-expand" aria-label="Открыть карту">
            <IExpand />
          </Link>
          <button type="button" className={`hero-map-locate${locating ? " is-busy" : ""}`} aria-label="Найти меня" title="Найти меня" onClick={() => locate()} disabled={locating}>
            <ILocate />
          </button>
          {geoErr && <div className="hero-map-toast" role="status">{geoErr}</div>}
        </div>
      </div>
      <div className="hero-wave" />
    </div>
  );
}

export function TopRated() {
  const { address, ready } = useAddress();
  const [items, setItems] = useState<ClubItem[] | null>(null);
  const seq = useRef(0);
  const rail = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const onScroll = () => {
    const r = rail.current;
    if (r) setEdge({ start: r.scrollLeft < 4, end: r.scrollLeft + r.clientWidth > r.scrollWidth - 4 });
  };
  useEffect(onScroll, [items]);
  const scroll = (d: number) => rail.current?.scrollBy({ left: d * (rail.current.clientWidth + 16), behavior: "smooth" });
  useEffect(() => {
    if (!ready) return;
    const my = ++seq.current;
    const q = address ? `?lat=${address.lat}&lng=${address.lng}` : "";
    apiFetch(`/api/top${q}`)
      .then((r) => r.json())
      .then((j: { items: ClubItem[] }) => my === seq.current && setItems(j.items))
      .catch(() => {});
  }, [address, ready]);
  return (
    <section className="section">
      <div className="section-head">
        <h2 className="h2">Высокий рейтинг</h2>
        <Link href="/kruzhki?sort=rating&rating=4.7" className="chip chip-all">
          Все
          <IChevron />
        </Link>
      </div>
      <div className="rail-wrap">
        <div ref={rail} className="rail" style={{ minHeight: 300 }} onScroll={onScroll}>
          {items?.map((c) => <ClubCard key={c.id} c={c} />)}
        </div>
        {/* стрелки по краям ленты, поверх фото — как в Яндекс Еде */}
        {!edge.start && (
          <button type="button" className="rail-btn l" aria-label="Назад" onClick={() => scroll(-1)}>
            <IChevron dir="left" />
          </button>
        )}
        {!edge.end && (
          <button type="button" className="rail-btn r" aria-label="Дальше" onClick={() => scroll(1)}>
            <IChevron />
          </button>
        )}
      </div>
    </section>
  );
}
