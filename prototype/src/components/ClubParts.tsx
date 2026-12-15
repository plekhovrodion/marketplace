"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { km, photoUrl, travel, type MapPoint } from "@/lib/catalog";
import { minutes } from "@/lib/format";
import { metroForClub, metroJourney } from "@/lib/metro";
import { ClubBenefits } from "./ClubBenefits";
import { ApplyButton } from "./BookingChoice";
import { useMobile } from "@/lib/useMobile";
import { useAddress } from "./AddressProvider";
import { ArrowButton, Button, CloseButton } from "./Button";
import { IExpand, IWalk } from "./icons";
import { asset } from "@/lib/base";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: () => <div className="map-loading" /> });

const TABS: [string, string][] = [
  ["about", "О кружке"],
  ["where", "Как добраться"],
  ["services", "Услуги"],
  ["team", "Команда"],
  ["description", "Описание"],
  ["program", "Программа"],
];

/** Вкладки-якоря: подсвечиваем ту, до которой доскроллили. */
export function ClubTabs() {
  const mobile = useMobile();
  // «Как добраться» — отдельный блок только на телефоне; на компьютере он в правой колонке
  const tabs = mobile ? TABS : TABS.filter(([id]) => id !== "where");
  const [on, setOn] = useState("about");
  useEffect(() => {
    const h = () => {
      let cur = tabs[0][0];
      for (const [id] of tabs) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < 140) cur = id;
      }
      setOn(cur);
    };
    window.addEventListener("scroll", h, { passive: true });
    return () => window.removeEventListener("scroll", h);
  }, [tabs]);
  return (
    <nav className="tabs">
      {tabs.map(([id, label]) => (
        <a key={id} href={`#${id}`} className={on === id ? "on" : ""}>
          {label}
        </a>
      ))}
    </nav>
  );
}

export function Gallery({ photos, name }: { photos: string[]; name: string }) {
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    if (open == null) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((i) => (i! + 1) % photos.length);
      if (e.key === "ArrowLeft") setOpen((i) => (i! - 1 + photos.length) % photos.length);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, photos.length]);
  if (!photos.length)
    return (
      <div className="gallery-empty">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset("/ill/binoculars.svg")} alt="" width={96} height={72} />
        <b>Фотографий пока нет</b>
        <span>Кружок ещё не добавил фото — посмотрите описание и услуги ниже</span>
      </div>
    );
  const shown = photos.slice(0, 5);
  return (
    <>
      <div className={`gallery g-${shown.length}`}>
        {shown.map((p, i) => (
          <Button key={p} variant="plain" onClick={() => setOpen(i)} aria-label={`Фото ${i + 1}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl(p)} alt={i === 0 ? name : ""} />
            {i === shown.length - 1 && photos.length > shown.length && <span className="more">+{photos.length - shown.length}</span>}
          </Button>
        ))}
      </div>
      {open != null && (
        <div className="lightbox" onClick={() => setOpen(null)}>
          <ArrowButton direction="left" label="Назад" onClick={(e) => (e.stopPropagation(), setOpen((open - 1 + photos.length) % photos.length))} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoUrl(photos[open])} alt="" onClick={(e) => e.stopPropagation()} />
          <ArrowButton direction="right" label="Вперёд" onClick={(e) => (e.stopPropagation(), setOpen((open + 1) % photos.length))} />
          <CloseButton onClick={() => setOpen(null)} />
          <p className="lightbox-count">
            {open + 1} из {photos.length}
          </p>
        </div>
      )}
    </>
  );
}

type AsideClub = { id: string; trial: boolean; name: string; address: string; lat: number; lng: number; photo: string };

export function ClubAside({ club, onApply }: { club: AsideClub; onApply: () => void }) {
  const { address, locate } = useAddress();
  const t = address ? travel(km(address, club)) : null;
  const metro = metroForClub(club.id);
  const metroTrip = metro && metroJourney(metro);
  const addressCard = useRef<HTMLDivElement>(null);
  const [big, setBig] = useState(false);
  useEffect(() => {
    if (!big) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setBig(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [big]);
  const pt: MapPoint[] = [[club.id, club.lat, club.lng, club.photo]];
  return (
    <aside className="aside">
      <div className="where" id="where">
        <div className="where-map">
          <MapView center={club} zoom={14} points={pt} fit={false} controls={false} interactive={false} bottomOverlay={addressCard} />
          <Button variant="plain" className="where-expand" aria-label="Открыть карту" aria-haspopup="dialog" onClick={() => setBig(true)}>
            <span className="hero-map-expand"><IExpand /></span>
          </Button>
        </div>
        <div className="where-body" ref={addressCard}>
          <p className="where-address">{club.address}, Москва</p>
          {(metro || t) && (
            <div className="club-access">
              {metro && metroTrip && (
                <p className="metro-access" title={`${metro.line}. Время приблизительное: по расстоянию до станции, без учёта маршрута, переходов и пробок.`}>
                  <span className="metro-symbol" style={{ color: metro.color }} aria-label="Метро">М</span>
                  <span>{metro.name} · {metro.method === "estimate" ? "~" : ""}{minutes(metroTrip.minutes)} {metroTrip.label}</span>
                </p>
              )}
              {t && (
                <p className="home-access" title="Приблизительное время по расстоянию от указанного вами адреса, без учёта маршрута, переходов и пробок.">
                  <IWalk />
                  <span>~{minutes(t.walk)} пешком от вашего адреса</span>
                </p>
              )}
            </div>
          )}
        </div>
      </div>
      <ClubBenefits trial={club.trial} />
      <ApplyButton onApply={onApply} />
      {big && createPortal(
        <div className="modal-backdrop" onMouseDown={() => setBig(false)}>
          <div className="modal map-modal" role="dialog" aria-modal="true" aria-label="Карта кружка" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h2 className="h3">{club.name}</h2>
                <p className="muted">{club.address}, Москва</p>
              </div>
              <CloseButton onClick={() => setBig(false)} />
            </div>
            <div className="map-modal-map">
              <MapView center={club} zoom={15} points={pt} home={address} onLocate={() => locate()} fit={false} />
            </div>
          </div>
        </div>,
        document.body,
      )}
    </aside>
  );
}
