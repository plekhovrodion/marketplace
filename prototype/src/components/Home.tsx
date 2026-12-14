"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CITY, type ClubItem, type MapPoint } from "@/lib/catalog";
import { useAddress } from "./AddressProvider";
import { ClubCard } from "./ClubCard";
import { Header } from "./Header";
import { IChevron, IExpand } from "./icons";
import { SearchField } from "./Search";
import { CATALOG_PATH, catalogHref, clubHref } from "@/lib/base";
import { apiFetch, loadData } from "@/lib/api";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: () => <div className="map-loading">Загружаем карту…</div> });

export function HomeHero({ points }: { points: MapPoint[] }) {
  const router = useRouter();
  const { address, ready, locate } = useAddress();
  const center = address ?? CITY;
  // при входе один раз за сессию спрашиваем геопозицию, если адрес ещё не выбран
  useEffect(() => {
    if (!ready || address) return;
    try {
      if (sessionStorage.getItem("proto.geoAsked")) return;
      sessionStorage.setItem("proto.geoAsked", "1");
    } catch {
      /* приватный режим */
    }
    locate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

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
            onSelect={async (id) => {
              const club = (await loadData()).getClub(id);
              if (club) router.push(clubHref(club.slug));
            }}
            onMapClick={() => router.push(CATALOG_PATH)}
          />
          <Link href={CATALOG_PATH} className="hero-map-link" aria-label="Открыть карту кружков" tabIndex={-1} />
          <Link href={CATALOG_PATH} className="hero-map-expand" aria-label="Открыть карту">
            <IExpand />
          </Link>
        </div>
      </div>
      <div className="hero-wave" />
    </div>
  );
}

export function HomeSection({ children }: { children: ReactNode }) {
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = section.current;
    if (!node || !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      node.classList.add("revealed");
      observer.disconnect();
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return <section ref={section} className="section">{children}</section>;
}

export function FeaturedClubs() {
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
    <HomeSection>
      <div className="section-head">
        <h2 className="h2">Высокий рейтинг в 2ГИС</h2>
        <Link href={catalogHref(new URLSearchParams({ sort: "rating", rating: "4.7" }))} className="chip chip-all">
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
    </HomeSection>
  );
}
