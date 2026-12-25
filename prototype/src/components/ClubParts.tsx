"use client";
import { useTouchControls } from "@/lib/useMobile";
import { PhotoCarousel } from "./PhotoCarousel";

import { ResponsiveDialog } from "@/components/ResponsiveDialog";
import { Photo } from "@/components/Photo";
import { MapSkeleton } from "@/components/Skeleton";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { days, surnameFirst, type Lesson, type Staff } from "@/lib/profile";
import { photoUrl, type MapPoint } from "@/lib/catalog";
import { MetroRoute } from "./MetroRoute";
import { metroAt } from "@/lib/metro";
import { ILocation } from "./icons";
import { dismiss } from "./dismiss";
import { useAddress } from "./AddressProvider";
import { ArrowButton, Button, CloseButton } from "./Button";
import { asset } from "@/lib/base";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: MapSkeleton });

export function BackToTop() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const update = () => setVisible(window.scrollY > 480);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  if (!visible) return null;
  return (
    <Button variant="plain" className="club-back-top" aria-label="Наверх" title="Наверх"
      onClick={() => {
        window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
        document.querySelector<HTMLElement>(".profile > .compact-header .page-back")?.focus({ preventScroll: true });
      }}>
      <img src={asset("/icons/back.svg")} width={24} height={24} alt="" />
    </Button>
  );
}

const TABS: [string, string][] = [
  ["about", "Основное"],
  ["contacts", "Контакты"],
  ["address", "Адрес"],
  ["services", "Услуги"],
  ["team", "Команда"],
  ["schedule", "Расписание"],
  ["description", "Описание"],
];

/** Вкладки-якоря: подсвечиваем ту, до которой доскроллили. */
export function ClubTabs({ showContacts, visible, showAddress = true }: { showAddress?: boolean; showContacts: boolean; visible?: string[] }) {
  const tabs = TABS.filter(([id]) => visible ? visible.includes(id) : (id !== "address" || showAddress) && (id !== "contacts" || showContacts));
  const [on, setOn] = useState("about");
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const bar = nav.current;
    const tab = bar?.querySelector<HTMLElement>(".on");
    if (!bar || !tab || bar.scrollWidth <= bar.clientWidth) return;
    bar.scrollTo({
      left: tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }, [on]);
  useEffect(() => {
    const h = () => {
      let cur = tabs[0]?.[0] ?? "";
      const bar = nav.current;
      if (!bar) return;
      const threshold = (parseFloat(getComputedStyle(bar).top) || 0) + bar.offsetHeight + 24;
      for (const [id] of tabs) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < threshold) cur = id;
      }
      setOn(cur);
    };
    h();
    window.addEventListener("scroll", h, { passive: true });
    return () => window.removeEventListener("scroll", h);
  }, [tabs]);
  return (
    <nav ref={nav} className="tabs">
      {tabs.map(([id, label]) => (
        <a key={id} href={`#${id}`} className={on === id ? "on" : ""} aria-current={on === id ? "location" : undefined}
          onClick={event => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            document.getElementById(id)?.scrollIntoView({ block: "start" });
          }}>
          {label}
        </a>
      ))}
    </nav>
  );
}

function useHorizontalScroll(count: number, reserveControls = false) {
  const viewport = useRef<HTMLDivElement>(null);
  const [arrows, setArrows] = useState({ left: false, right: false });
  useEffect(() => {
    const box = viewport.current;
    if (!box) return;
    const update = () => {
      // Compare against the whole row so arrows can disappear again after resize.
      const fits = reserveControls && box.scrollWidth <= box.parentElement!.clientWidth + 6;
      const left = !fits && box.scrollLeft > 1;
      const right = !fits && box.scrollWidth - box.clientWidth - box.scrollLeft > 1;
      setArrows(prev => prev.left === left && prev.right === right ? prev : { left, right });
    };
    const observer = new ResizeObserver(update);
    observer.observe(box);
    if (box.firstElementChild) observer.observe(box.firstElementChild);
    update();
    box.addEventListener("scroll", update);
    return () => {
      observer.disconnect();
      box.removeEventListener("scroll", update);
    };
  }, [count, reserveControls]);
  const scroll = (direction: number) => {
    const box = viewport.current;
    box?.scrollBy({ left: direction * box.clientWidth * 0.8, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };
  return { viewport, arrows, scroll };
}

export function Gallery({ photos, name, source = photoUrl }: { photos: string[]; name: string; source?: (photo:string)=>string }) {
  const [open, setOpen] = useState<number | null>(null);
  const swipe = useTouchControls();
  const [current, setCurrent] = useState(0);
  const [ratios, setRatios] = useState<Record<number, number>>({});
  const rememberSize = (index: number, image: HTMLImageElement) => {
    if (!image.naturalHeight) return;
    const ratio = image.naturalWidth / image.naturalHeight;
    setRatios(previous => previous[index] === ratio ? previous : {...previous, [index]: ratio});
  };
  const { viewport, arrows, scroll } = useHorizontalScroll(photos.length, true);
  const viewer = useRef<HTMLDialogElement>(null);
  const requested = useRef(0);
  const loaded = useRef(new Set<number>());
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [automatic, setAutomatic] = useState(false);

  function showPhoto(index: number) {
    requested.current = index;
    if (swipe || loaded.current.has(index)) setCurrent(index);
  }

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAutomatic(!preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (swipe || !automatic || hovered || focused || open !== null || photos.length < 2) return;
    const interval = window.setInterval(() => {
      if (!document.hidden) showPhoto((requested.current + 1) % photos.length);
    }, 4000);
    return () => window.clearInterval(interval);
  }, [swipe, automatic, hovered, focused, open, photos.length]);
  useEffect(() => {
    if (open == null) return;
    const dialog = viewer.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [open]);
  useEffect(() => {
    const strip = viewport.current;
    const thumb = strip?.children[current];
    if (!strip || !thumb || strip.matches(":hover")) return;
    const item = thumb.getBoundingClientRect();
    const bounds = strip.getBoundingClientRect();
    const delta = item.left < bounds.left ? item.left - bounds.left - 3 :
      item.right > bounds.right ? item.right - bounds.right + 3 : 0;
    if (delta) strip.scrollBy({ left: delta, behavior: automatic ? "smooth" : "instant" });
  }, [current, automatic, viewport]);

  if (!photos.length)
    return (
      <div className="gallery-empty">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset("/ill/binoculars.svg")} alt="" width={96} height={72} />
        <b>Фотографий пока нет</b>
        <span>Кружок ещё не добавил фото — посмотрите описание и услуги ниже</span>
      </div>
    );
  return (
    <>
      <div className="club-gallery"
        onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
        onFocusCapture={() => setFocused(true)}
        onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}>
        <Button variant="plain" className="gallery-main" onClick={() => setOpen(current)}
          aria-label={`Открыть фото ${current + 1} из ${photos.length}`}>
          {swipe ? <PhotoCarousel photos={photos} source={source} alt={name} index={current} onIndex={setCurrent} /> : photos.map((photo, index) => (
            <Photo key={index} src={source(photo)} alt={index === current ? name : ""}
              aria-hidden={index !== current} loading={index === 0 ? "eager" : "lazy"}
              className={index <= current ? "is-visible" : ""}
              onLoad={event => {
                rememberSize(index, event.currentTarget);
                loaded.current.add(index);
                if (requested.current === index) setCurrent(index);
              }} />
          ))}
        </Button>
        {photos.length > 1 && <div className="gallery-navigation">
          <div className="gallery-thumbs" ref={viewport} aria-label="Фотографии кружка">
            {photos.map((photo, index) => (
              <Button key={index} variant="plain" aria-label={`Показать фото ${index + 1}`}
                aria-pressed={index === current} onMouseEnter={() => showPhoto(index)}
                onFocus={() => showPhoto(index)} onClick={() => showPhoto(index)}>
                <Photo src={source(photo)} alt="" loading="lazy" width={48} height={48} onLoad={event => rememberSize(index, event.currentTarget)} />
              </Button>
            ))}
          </div>
          {(arrows.left || arrows.right) && (
            <div className="schedule-arrows">
              <ArrowButton direction="left" label="Прокрутить миниатюры влево" disabled={!arrows.left} onClick={() => scroll(-1)} />
              <ArrowButton direction="right" label="Прокрутить миниатюры вправо" disabled={!arrows.right} onClick={() => scroll(1)} />
            </div>
          )}
        </div>}
      </div>
      {open != null && (
        <dialog ref={viewer} className="lightbox" aria-label="Фотографии кружка" style={{"--photo-ratio": ratios[open] ?? 1.5} as CSSProperties}
          onCancel={e => { e.preventDefault(); dismiss(viewer.current); }}
          onClose={() => { if (swipe) setCurrent(open); else showPhoto(open); setOpen(null); }}
          onKeyDown={e => {
            if (e.key === "ArrowRight") setOpen((open + 1) % photos.length);
            if (e.key === "ArrowLeft") setOpen((open - 1 + photos.length) % photos.length);
          }}>
          <p className="lightbox-count" aria-live="polite">{open + 1} из {photos.length}</p>
          <CloseButton onClick={() => dismiss(viewer.current)} />
          <div className="photo-stage">
            {swipe ? <PhotoCarousel photos={photos} source={source} alt={name} index={open} onIndex={setOpen} /> : <>
            {photos.length > 1 && <ArrowButton direction="left" label="Назад" onClick={() => setOpen((open - 1 + photos.length) % photos.length)} />}
            <Photo src={source(photos[open])} alt={name} />
            {photos.length > 1 && <ArrowButton direction="right" label="Вперёд" onClick={() => setOpen((open + 1) % photos.length)} />}
          </>}
          </div>
          <div className="photo-strip">
            {photos.map((photo, i) => (
              <Button key={i} variant="plain" aria-label={`Фото ${i + 1}`} aria-pressed={open === i} onClick={() => setOpen(i)}>
                <Photo src={source(photo)} alt="" />
              </Button>
            ))}
          </div>
        </dialog>
      )}
    </>
  );
}

function Popup({ kind, close, children }: { kind: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <ResponsiveDialog ref={ref} className={kind} aria-labelledby={kind + "-title"} onClose={close} onCancel={e => { e.preventDefault(); dismiss(ref.current); }}
      onClick={e => { if (e.target === e.currentTarget) dismiss(ref.current); }}>
      <div>
        <CloseButton onClick={() => dismiss(ref.current)} />
        {children}
      </div>
    </ResponsiveDialog>
  );
}

function portrait(file?:string) {
  return file?.startsWith("data:image/") ? file : asset("/club/"+(file || "avatar.svg"));
}

export function Team({ people }: { people: Staff[] }) {
  const [person, select] = useState<Staff | null>(null);
  const [all, setAll] = useState(false);
  return (
    <section id="team">
      <h2 className="h3">Команда</h2>
      <div className="team">
        {(all ? people : people.slice(0, 4)).map((p,index) => (
          <button key={index} className="person" aria-haspopup="dialog" onClick={() => select(p)}>
            <Photo src={portrait(p.photo)} alt="" width={80} height={80} />
            <span>
              <span className="person-name">{surnameFirst(p.name)}<img src={asset("/club/right.svg")} width={20} height={20} alt="" /></span>
              <small>{p.role}</small>
            </span>
          </button>
        ))}
      </div>
      {people.length > 4 && <Button variant="link" className="team-more" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Свернуть" : "Показать все"}</Button>}
      {person && <Popup kind="staff-dialog" close={() => select(null)}>
        <Photo src={portrait(person.portrait ?? person.photo)} alt="" width={120} height={120} />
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
  const { viewport, arrows, scroll } = useHorizontalScroll(rows.length);
  const [sort, setSort] = useState({ index: -1, dir: 1 });
  const { index, dir } = sort;
  const ordered = index < 0 ? rows : [...rows].sort((a,b) =>
    dir * String(a[index]).localeCompare(String(b[index]), "ru", { numeric: true }));
  return (
    <section id="schedule">
      <div className="schedule-heading">
        <h2 className="h3">Расписание</h2>
        {rows.length > 0 && (arrows.left || arrows.right) && (
          <div className="schedule-arrows">
            <ArrowButton direction="left" label="Прокрутить расписание влево" disabled={!arrows.left} onClick={() => scroll(-1)} />
            <ArrowButton direction="right" label="Прокрутить расписание вправо" disabled={!arrows.right} onClick={() => scroll(1)} />
          </div>
        )}
      </div>
      {rows.length ? <div className="timetable" ref={viewport}>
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
type AddressClub = {
  id: string; slug: string; name: string; address: string; lat: number; lng: number; hours: string;
};

export function ClubAddress({ club }: { club: AddressClub }) {
  const { address, locate } = useAddress();
  const [big, setBig] = useState(false);
  const points: MapPoint[] = [[club.id, club.lat, club.lng, ""]];
  const metro = metroAt({ ...club, catalogId: club.id });
  const label = club.address;
  const metroRoute = metro && <MetroRoute metro={metro} />;
  return (
    <section id="address">
      <h2 className="h3">Адрес</h2>
      <div className="location-card" role="button" tabIndex={0} aria-haspopup="dialog"
        aria-label="Открыть карту"
        onClick={() => setBig(true)}
        onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setBig(true); } }}>
        <div className="where-map">
          <MapView center={club} zoom={14} points={points} clubPin fit={false} controls={false} interactive={false} />
        </div>
        <div className="location-body">
          <p className="route"><ILocation /><span>{label}</span></p>
          {metroRoute}
        </div>
      </div>
      {big && <Popup kind="location-dialog" close={() => setBig(false)}>
        <h2 className="display" id="location-dialog-title">Адрес кружка</h2>
        <div className="map-details">
          <div><p className="fact-label">Адрес</p><p>{label.replace(/, (\d[^,]*)$/, ",\u00a0$1")}</p>{metroRoute}</div>
          {club.hours && <div><p className="fact-label">Время работы</p>{club.hours}</div>}
        </div>
        <div className="location-map">
          <MapView center={club} zoom={16} points={points} clubPin home={address} onLocate={centerAt => locate(true, centerAt)} fit={false} />
        </div>
      </Popup>}
    </section>
  );
}
