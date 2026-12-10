"use client";

import { load } from "@2gis/mapgl";
import { useEffect, useRef, useState } from "react";
import { simplifyMap } from "@/lib/mapStyle";
import { useMobile } from "@/lib/useMobile";
import { useAddress } from "./AddressProvider";
import { asset } from "@/lib/base";
import { apiFetch } from "@/lib/api";

type Suggestion = { id: string; title: string; subtitle: string; lat: number; lng: number };
type City = { slug: string; name: string; lat: number; lng: number };
type Point = { lat: number; lng: number };

/** Полный адрес — с номером дома: «Казань, улица Баумана, 58». Без него («Казань», «улица Баумана») сохранять нельзя. */
const hasHouse = (t: string | null) => !!t && /,\s*\d+(?!-?[яйе]\b)[^,]*$/i.test(t);

const MAX_KM = 45; // дальше этого расстояния от центра города данных у нас нет

function km(a: Point, b: Point) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Окно адреса: одно поле «город, улица, дом» с подсказками и карта с точкой по центру. Сохранить можно только полный адрес. */
const cities: City[] = [{ slug: "moskva", name: "Москва", lat: 55.7558, lng: 37.6173 }];

export function AddressModal() {
  const { modalOpen, closeModal, setAddress, address, showLocationError } = useAddress();
  const mobile = useMobile();
  const editAt = useRef(0);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Suggestion[]>([]);
  const [point, setPoint] = useState<Point>({ lat: cities[0].lat, lng: cities[0].lng });
  const [label, setLabel] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const mapRef = useRef<{ setCenter(c: number[], o?: unknown): unknown; setZoom(z: number, o?: unknown): unknown; getZoom(): number } | null>(null);
  const seq = useRef(0);
  const geoSeq = useRef(0);
  const skipGeo = useRef(false);

  const near = [...cities].sort((a, b) => km(point, a) - km(point, b))[0];
  const covered = !!near && km(point, near) < MAX_KM;
  const full = covered && hasHouse(label);

  // стартовая точка — сохранённый адрес или центр первого города
  useEffect(() => {
    if (!modalOpen) return;
    const start = address ? { lat: address.lat, lng: address.lng } : { lat: cities[0].lat, lng: cities[0].lng };
    setPoint(start);
    setLabel(address?.label ?? null);
    setQ("");
    setItems([]);
    setOpen(!address && !mobile);
    skipGeo.current = !!address;
  }, [modalOpen, address]);

  // карта
  useEffect(() => {
    if (!modalOpen) return;
    let disposed = false;
    let map: { destroy(): void } | null = null;
    load().then((mapgl) => {
      if (disposed || !box.current) return;
      const start = address ? [address.lng, address.lat] : [cities[0].lng, cities[0].lat];
      const m = new mapgl.Map(box.current, { center: start, zoom: address ? 16 : 11, key: process.env.NEXT_PUBLIC_DGIS_API_KEY ?? "", zoomControl: false, lang: "ru" });
      map = m;
      simplifyMap(m);
      mapRef.current = m as unknown as typeof mapRef.current;
      m.on("centerstart", (e) => {
        if (e.isUser) setOpen(false);
      });
      m.on("centerend", () => {
        const [lng, lat] = m.getCenter();
        setPoint({ lat, lng });
      });
      m.on("click", (e) => {
        // на телефоне поле прыгает наверх по нажатию — тот же «клик» долетает до карты; его пропускаем
        if (Date.now() - editAt.current < 600) return;
        setOpen(false);
        m.setCenter(e.lngLat, { duration: 300 });
      });
    });
    return () => {
      disposed = true;
      mapRef.current = null;
      map?.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalOpen]);

  // подпись для точки: определяем адрес по координатам
  useEffect(() => {
    if (!modalOpen) return;
    if (skipGeo.current) {
      skipGeo.current = false;
      return;
    }
    const my = ++geoSeq.current;
    const t = setTimeout(async () => {
      try {
        const r = await apiFetch(`/api/geocode?lat=${point.lat}&lng=${point.lng}`);
        const j = (await r.json()) as { label: string | null };
        if (my === geoSeq.current) setLabel(j.label);
      } catch {
        if (my === geoSeq.current) setLabel(null);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [point, modalOpen]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeModal();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen, closeModal]);

  // подсказки адресов: можно писать с городом («Казань Баумана 58») или без — тогда ищем рядом с картой
  useEffect(() => {
    if (!modalOpen || q.trim().length < 3) {
      setItems([]);
      return;
    }
    const my = ++seq.current;
    const t = setTimeout(async () => {
      try {
        const res = await apiFetch(`/api/suggest?q=${encodeURIComponent(q)}&lat=${near.lat}&lng=${near.lng}`);
        const json = (await res.json()) as { items: Suggestion[] };
        if (my === seq.current) setItems(json.items);
      } catch {
        if (my === seq.current) setItems([]);
      }
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, modalOpen]);

  if (!modalOpen) return null;

  const moveTo = (p: Point, zoom: number, text: string | null) => {
    skipGeo.current = text != null;
    setPoint(p);
    setLabel(text);
    mapRef.current?.setCenter([p.lng, p.lat], { duration: 400 });
    mapRef.current?.setZoom(zoom, { duration: 400 });
  };

  // вернуть курсор в конец поля, чтобы можно было дописывать
  const refocus = () =>
    setTimeout(() => {
      const el = input.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    }, 50);

  const pickStreet = (s: Suggestion) => {
    const text = s.subtitle || s.title;
    moveTo({ lat: s.lat, lng: s.lng }, hasHouse(text) ? 17 : 16, text);
    if (hasHouse(text)) {
      setQ(text);
      setOpen(false);
    } else {
      // улица без дома — просим дописать номер
      setQ(`${text}, `);
      setOpen(true);
      refocus();
    }
  };

  const startEdit = () => {
    editAt.current = Date.now();
    setQ(label ?? "");
    setOpen(true);
    // старый адрес выделяем целиком: новый ввод его заменит
    setTimeout(() => input.current?.select(), 50);
  };

  const zoomBy = (d: number) => mapRef.current?.setZoom((mapRef.current.getZoom() ?? 11) + d, { duration: 250 });

  const locate = () => {
    if (!navigator.geolocation) return showLocationError();
    navigator.geolocation.getCurrentPosition(
      (pos) => moveTo({ lat: pos.coords.latitude, lng: pos.coords.longitude }, 17, null),
      showLocationError,
      { timeout: 8000 },
    );
  };

  const save = () => {
    if (!full || !label) return;
    setAddress({ lat: point.lat, lng: point.lng, label });
    closeModal();
  };

  const ql = q.trim().toLowerCase();

  // подсвечиваем в подсказке то, что набрал пользователь
  const words = ql.split(/[\s,]+/).filter((w) => w.length > 1);
  const hl = (t: string) => {
    if (!words.length) return t;
    const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "gi");
    return t.split(re).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));
  };

  const list =
    open && items.length > 0 ? (
      <ul className="addr-list" role="listbox">
        {items.map((s) => (
          <li key={s.id}>
            <button type="button" onClick={() => pickStreet(s)}>
              <i aria-hidden="true" />
              <span>
                <b>{hl(s.title)}</b>
                <small>{s.subtitle}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
    ) : null;

  const searchIcon = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={asset("/icons/search.svg")} alt="" width={22} height={22} />
  );
  // что не так с адресом — подсказка вместо серой кнопки без объяснения
  const problem = !covered ? "Пока мы знаем кружки только в Москве" : null;
  const fieldValue = open ? q : (label ?? "");

  return (
    <div className="modal-backdrop" onMouseDown={closeModal}>
      <div className={`addr-modal${open ? " is-open" : ""}`} role="dialog" aria-modal="true" aria-label="Добавить адрес" onMouseDown={(e) => e.stopPropagation()}>
        <div className="addr-head">
          <h2>Выберите адрес</h2>
        </div>

        <form
          className="addr-search"
          onSubmit={(e) => {
            e.preventDefault();
            if (open && items[0]) pickStreet(items[0]);
            else save();
          }}
        >
          <button type="button" className="addr-back" aria-label="Назад к карте" onClick={() => setOpen(false)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset("/icons/back.svg")} alt="" width={24} height={24} />
          </button>
          <div className="addr-input">
            {searchIcon}
            <input
              ref={input}
              value={fieldValue}
              onChange={(e) => {
                setQ(e.target.value);
                setOpen(true);
              }}
              onFocus={() => {
                if (!open && !mobile) startEdit();
              }}
              // на телефоне поле в шторке открывает ввод по завершённому касанию, иначе касание «проваливается» на карту
              onClick={() => {
                if (!open && mobile) startEdit();
              }}
              readOnly={mobile && !open}
              placeholder="Введите улицу и дом"
              autoComplete="off"
              autoFocus={!address && !mobile}
              aria-label="Адрес"
            />
            {open && q && (
              <button type="button" className="addr-clear" aria-label="Очистить" onClick={() => setQ("")}>
                ✕
              </button>
            )}
          </div>
          <button type="submit" className="addr-ok" disabled={!full}>
            Выбрать адрес
          </button>
        </form>

        <div className="addr-map">
          <div ref={box} className="map-box" />
          <div className="addr-pin" aria-hidden="true" />

          {list}

          <button type="button" className="addr-close" aria-label="Закрыть" onClick={closeModal}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset("/icons/back.svg")} alt="" width={24} height={24} />
          </button>

          <div className="map-ctl addr-ctl">
            <div className="map-ctl-zoom">
              <button type="button" className="map-ctl-btn" onClick={() => zoomBy(1)} aria-label="Приблизить">+</button>
              <button type="button" className="map-ctl-btn" onClick={() => zoomBy(-1)} aria-label="Отдалить">−</button>
            </div>
            <button type="button" className="map-ctl-btn" onClick={locate} aria-label="Моё местоположение" title="Моё местоположение">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M21 3 3 10.5l7.5 3L13.5 21z" /></svg>
            </button>
          </div>

          {label !== undefined && problem && (
            <div className="addr-foot">
              {!covered ? (
                <>
                  <b className="addr-warn-title">Здесь у нас нет информации о кружках</b>
                  <p className="addr-warn">Пока мы знаем кружки только в Москве</p>
                </>
              ) : (
                <p className="addr-warn">{problem}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
