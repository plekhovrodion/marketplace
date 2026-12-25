"use client";

import { MapSkeleton, CardSkeletons } from "./Skeleton";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CITY, type ClubItem, type MapPoint } from "@/lib/catalog";
import { useAddress } from "./AddressProvider";
import { ClubCard } from "./ClubCard";
import { ArrowButton, ButtonLink } from "./Button";
import { Header } from "./Header";
import { SearchField } from "./Search";
import { CATALOG_PATH } from "@/lib/base";
import { apiFetch } from "@/lib/api";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: MapSkeleton });

export function HomeHero({ points }: { points: MapPoint[] }) {
  const { address } = useAddress();
  const center = address ?? CITY;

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
        <Header hint="home" />
        <h1 className="display">Кружки и секции <span className="hl">рядом с домом</span></h1>
        <SearchField className="hero-search" button />
        <div className="hero-map">
          <MapView
            key={address ? `${address.lat},${address.lng}` : "city"}
            center={center}
            zoom={address ? 14 : 11}
            points={address && near ? near : points}
            home={address}
            fit={false}
            controls={false}
            interactive={false}
          />
          <Link href={CATALOG_PATH} className="hero-map-link" aria-hidden="true" tabIndex={-1} />
          <ButtonLink href={CATALOG_PATH} className="hero-map-expand" aria-label="Открыть карту">
            <span>Открыть карту</span>
          </ButtonLink>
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
  const [failed, setFailed] = useState(false);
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
    setFailed(false);
    const my = ++seq.current;
    const q = address ? `?lat=${address.lat}&lng=${address.lng}` : "";
    apiFetch(`/api/top${q}`)
      .then((r) => r.json())
      .then((j: { items: ClubItem[] }) => my === seq.current && setItems(j.items))
      .catch(() => my === seq.current && setFailed(true));
  }, [address, ready]);
  if (failed) return <HomeSection><p role="alert">Не удалось загрузить подборку кружков.</p></HomeSection>;
  if (items && !items.length) return null;
  return (
    <HomeSection>
      <h2 className="sr-only">Высокий рейтинг</h2>
      <div className="rail-wrap">
        <div ref={rail} className="rail" aria-busy={!items} onScroll={onScroll}>
          {!items && <CardSkeletons count={4} />}
          {items?.map((c) => <ClubCard key={c.id} c={c} />)}
        </div>
        {/* стрелки по краям ленты, поверх фото — как в Яндекс Еде */}
        {items && !edge.start && (
          <ArrowButton className="rail-btn l" direction="left" label="Назад" onClick={() => scroll(-1)} />
        )}
        {items && !edge.end && (
          <ArrowButton className="rail-btn r" direction="right" label="Дальше" onClick={() => scroll(1)} />
        )}
      </div>
    </HomeSection>
  );
}
