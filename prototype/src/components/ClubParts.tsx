"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { km, photoUrl, travel, type MapPoint } from "@/lib/catalog";
import { minutes } from "@/lib/format";
import { ripple } from "@/lib/ripple";
import { useMobile } from "@/lib/useMobile";
import { useAddress } from "./AddressProvider";
import { ICar, IChevron, IExpand, IWalk } from "./icons";
import { asset, bookHref } from "@/lib/base";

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
          <button key={p} type="button" onClick={() => setOpen(i)} aria-label={`Фото ${i + 1}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {/* главное фото — сразу и с приоритетом (это LCP), остальные — лениво */}
            <img
              src={photoUrl(p)}
              alt={`${name}, фото ${i + 1}`}
              width={480}
              height={360}
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : undefined}
              decoding="async"
            />
            {i === shown.length - 1 && photos.length > shown.length && <span className="more">+{photos.length - shown.length}</span>}
          </button>
        ))}
      </div>
      {open != null && (
        <div className="lightbox" onClick={() => setOpen(null)}>
          <button type="button" aria-label="Назад" onClick={(e) => (e.stopPropagation(), setOpen((open - 1 + photos.length) % photos.length))}>
            <IChevron dir="left" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoUrl(photos[open])} alt={`${name}, фото ${open + 1}`} onClick={(e) => e.stopPropagation()} />
          <button type="button" aria-label="Вперёд" onClick={(e) => (e.stopPropagation(), setOpen((open + 1) % photos.length))}>
            <IChevron />
          </button>
          <button type="button" className="close" aria-label="Закрыть">✕</button>
          <p className="lightbox-count">
            {open + 1} из {photos.length}
          </p>
        </div>
      )}
    </>
  );
}

type AsideClub = { id: string; slug: string; name: string; address: string; lat: number; lng: number; trial: boolean; photo: string };

export function ClubAside({ club }: { club: AsideClub }) {
  const { address, ready, openModal, locate } = useAddress();
  const mobile = useMobile();
  const t = address ? travel(km(address, club)) : null;
  const [big, setBig] = useState(false);
  useEffect(() => {
    if (!big) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setBig(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [big]);
  const pt: MapPoint[] = [[club.id, club.lat, club.lng, club.photo, club.slug]];
  return (
    <aside className="aside">
      <div className="where" id="where">
        <div className="where-map" role="button" tabIndex={0} onClick={() => setBig(true)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setBig(true)} aria-label="Открыть карту">
          <MapView center={club} zoom={14} points={pt} fit={false} controls={false} interactive={false} />
          <span className="hero-map-expand" aria-hidden>
            <IExpand />
          </span>
        </div>
        <div className="where-body">
          <h2 className="display h3">{mobile ? "Как добраться" : "Где находится"}</h2>
          {ready && address && t ? (
            <>
              <p className="muted t14">От адреса {address.label}</p>
              <div className="travel">
                <span><IWalk /> {minutes(t.walk)}</span>
                <span><ICar /> {minutes(t.car)}</span>
              </div>
            </>
          ) : (
            <>
              <p className="muted t14" style={{ margin: "4px 0 16px" }}>{mobile ? "Выберите адрес, а мы покажем сколько идти пешком и ехать на машине" : "Укажите адрес — покажем, сколько идти и ехать до кружка"}</p>
              <button type="button" className="btn btn-lav btn-block" onClick={openModal}>
                {mobile ? "Выбрать адрес" : "Указать адрес"}
              </button>
            </>
          )}
        </div>
      </div>
      <Link href={bookHref(club.id)} className="btn btn-primary btn-xl btn-block btn-ripple" onPointerDown={ripple}>
        Оставить заявку
      </Link>
      {big && createPortal(
        <div className="modal-backdrop" onMouseDown={() => setBig(false)}>
          <div className="modal map-modal" role="dialog" aria-modal="true" aria-label="Где находится" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h2 className="h3">{club.name}</h2>
                <p className="muted">{club.address}, Москва</p>
              </div>
              <button type="button" className="icon-btn" aria-label="Закрыть" onClick={() => setBig(false)}>✕</button>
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
