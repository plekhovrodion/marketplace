"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { days, surnameFirst, type Lesson, type Staff } from "@/lib/profile";
import { km, photoUrl, travel, type MapPoint } from "@/lib/catalog";
import { minutes } from "@/lib/format";
import { metroForClub, metroJourney } from "@/lib/metro";
import { ILocation } from "./icons";
import { ClubBenefits } from "./ClubBenefits";
import { useAddress } from "./AddressProvider";
import { ArrowButton, Button, CloseButton } from "./Button";
import { asset } from "@/lib/base";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: () => <div className="map-loading" /> });

const TABS: [string, string][] = [
  ["about", "О кружке"],
  ["services", "Услуги"],
  ["team", "Команда"],
  ["schedule", "Расписание"],
  ["description", "Описание"],
];

/** Вкладки-якоря: подсвечиваем ту, до которой доскроллили. */
export function ClubTabs() {
  const tabs = TABS;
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
    h();
    window.addEventListener("scroll", h, { passive: true });
    return () => window.removeEventListener("scroll", h);
  }, [tabs]);
  return (
    <nav className="tabs">
      {tabs.map(([id, label]) => (
        <a key={id} href={`#${id}`} className={on === id ? "on" : ""} aria-current={on === id ? "location" : undefined}>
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

function Popup({ kind, close, children }: { kind: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className={kind} aria-labelledby={kind + "-title"} onClose={close}
      onClick={e => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      <div>
        <CloseButton />
        {children}
      </div>
    </dialog>
  );
}

export function Team({ people }: { people: Staff[] }) {
  const [person, select] = useState<Staff | null>(null);
  return (
    <section id="team">
      <h2 className="h3">Команда</h2>
      <div className="team">
        {people.map(p => (
          <button key={p.name} className="person" aria-haspopup="dialog" onClick={() => select(p)}>
            <img src={asset("/club/" + (p.photo ?? "avatar.svg"))} alt="" width={80} height={80} />
            <span>
              <span className="person-name">{surnameFirst(p.name)}<img src={asset("/club/right.svg")} width={20} height={20} alt="" /></span>
              <small>{p.role}</small>
            </span>
          </button>
        ))}
      </div>
      {person && <Popup kind="staff-dialog" close={() => select(null)}>
        <img src={asset("/club/" + (person.portrait ?? person.photo ?? "avatar.svg"))} alt="" width={120} height={120} />
        <h2 id="staff-dialog-title" className="display">{person.name}</h2>
        <div><p>{person.position ?? person.role}</p>{person.experience && <p>Опыт работы {person.experience}</p>}</div>
        {person.education && <div><b>Образование</b><p>{person.education}</p></div>}
        {person.bio && <div><b>Дополнительная информация</b><p>{person.bio}</p></div>}
      </Popup>}
    </section>
  );
}

const columns = ["День", "Время", "Занятие", "Возраст, лет", "Преподаватель"];
export function Schedule({ rows }: { rows: Lesson[] }) {
  const [sort, setSort] = useState({ index: -1, dir: 1 });
  const { index, dir } = sort;
  const ordered = index < 0 ? rows : [...rows].sort((a,b) =>
    dir * String(a[index]).localeCompare(String(b[index]), "ru", { numeric: true }));
  return (
    <section id="schedule">
      <h2 className="h3">Расписание занятий</h2>
      {rows.length ? <div className="timetable">
        <table>
          <thead><tr>{columns.map((title, i) => (
            <th key={title} aria-sort={i !== index ? "none" : dir === 1 ? "ascending" : "descending"}>
              <button onClick={() => setSort({ index: i, dir: i === index ? -dir : 1 })}>
                {title}<span><img alt="" src={asset("/club/up.svg")} /><img alt="" src={asset("/club/down.svg")} /></span>
              </button>
            </th>
          ))}</tr></thead>
          <tbody>{ordered.map(([day, ...cells], i) => (
            <tr key={i}><td>{days[day]}</td>{cells.map((value, j) => <td key={j}>{value}</td>)}</tr>
          ))}</tbody>
        </table>
      </div> : <p>Расписание уточняйте у кружка</p>}
    </section>
  );
}
type AsideClub = {
  id: string; slug: string; name: string; address: string; lat: number; lng: number;
  trial: boolean; hours: string;
};

export function ClubAside({ club }: { club: AsideClub }) {
  const { address, openModal, locate } = useAddress();
  const [big, setBig] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<number | undefined>(undefined);
  const waitForExit = useRef(false);
  const cancelHover = () => {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = undefined;
  };
  useEffect(() => cancelHover, []);
  const openMap = () => {
    cancelHover();
    setBig(true);
  };
  const closeMap = () => {
    // Escape может оставить курсор над виджетом.
    waitForExit.current = !!card.current?.matches(":hover");
    setBig(false);
  };
  const demo = club.slug === "brick-star-lego";
  const points: MapPoint[] = [[club.id, club.lat, club.lng, ""]];
  const metro = metroForClub(club.id);
  const trip = metro && metroJourney(metro);
  const location = (
    <>
      <p className="route">
        <ILocation />
        <span>{/^Москва(?:,|$)/i.test(club.address) ? club.address : `Москва, ${club.address}`}</span>
      </p>
      {metro && trip && (
        <p className="route" title={metro.line}>
          <b style={{ color: metro.color }} aria-label="Метро">М</b>
          <span>{metro.name} • {minutes(trip.minutes)} {trip.label.replace(" до метро", "")}</span>
        </p>
      )}
      {address ? (
        <p className="route">
          <img src={asset("/club/walk.svg")} width={24} height={24} alt="" />
          <span>{minutes(travel(km(address, club)).walk)} пешком от вашего адреса</span>
        </p>
      ) : (
        <Button variant="link" className="route choose-address" onClick={() => { cancelHover(); setBig(false); openModal(); }}>
          <span className="walk-icon" aria-hidden style={{ maskImage: `url("${asset("/club/walk.svg")}")` }} />
          <span className="address-sweep">Выбрать адрес для расчёта пути</span>
        </Button>
      )}
    </>
  );
  return (
    <aside className="aside">
      <div className="location-card" ref={card}
        onPointerMove={e => {
          if (e.pointerType !== "mouse" || big || waitForExit.current) return;
          if ((e.target as Element).closest(".choose-address")) return cancelHover();
          if (hoverTimer.current === undefined) hoverTimer.current = window.setTimeout(openMap, 450);
        }}
        onPointerLeave={() => { cancelHover(); waitForExit.current = false; }}
        onClick={e => { if (!(e.target as Element).closest(".choose-address")) openMap(); }}
      >
        <div className="where-map" role="button" tabIndex={0} aria-haspopup="dialog"
          onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openMap(); } }} aria-label="Открыть карту">
          {demo ? <>
            <img className="map-image" src={asset("/club/mini.png")} alt="" />
            <img className="map-pin" src={asset("/club/pin.svg")} width={42} height={68} alt="" />
          </> : <MapView center={club} zoom={14} points={points} clubPin fit={false} controls={false} interactive={false} />}
        </div>
        <div className="location-body">{location}</div>
      </div>
      <ClubBenefits trial={club.trial} clubId={club.id} />
      {big && <Popup kind="location-dialog" close={closeMap}>
        <h2 className="display" id="location-dialog-title">{club.name}</h2>
        <div className="map-details">
          {location}
          <div><p className="fact-label">Время работы</p>{club.hours}</div>
        </div>
        <div className="location-map">
          {demo && <>
            <img className="map-image" src={asset("/club/map.png")} alt="" />
            <img className="map-pin" src={asset("/club/bigpin.svg")} width={42} height={68} alt="" />
          </>}
          <MapView center={club} zoom={13} points={points} clubPin home={address} onLocate={() => locate()} fit={false} />
        </div>
      </Popup>}
    </aside>
  );
}
