"use client";

import { MapSkeleton, SuggestionSkeleton } from "./Skeleton";
import { loadVK, createMap, type VKMap, type Coordinates } from "@/lib/vkMap";
import { useEffect, useRef, useState } from "react";
import { useMobile } from "@/lib/useMobile";
import { useAddress } from "./AddressProvider";
import { AddressButton, BackButton, Button, ClearButton, CloseButton } from "./Button";
import { MapControls } from "./MapControls";
import { asset } from "@/lib/base";
import { km } from "@/lib/catalog";
import { apiFetch, findHouse } from "@/lib/api";

type Suggestion = { id: string; title: string; subtitle: string; lat: number; lng: number };
type City = { slug: string; name: string; lat: number; lng: number };
type Point = { lat: number; lng: number };

/** Полный адрес — с номером дома: «Казань, улица Баумана, 58». Без него («Казань», «улица Баумана») сохранять нельзя. */
const hasHouse = (t: string | null) => !!t && /,\s*\d+(?!-?[яйе]\b)[^,]*$/i.test(t);

const MAX_KM = 45; // дальше этого расстояния от центра города данных у нас нет

/** Окно адреса: одно поле «город, улица, дом» с подсказками и карта с точкой по центру. Сохранить можно только полный адрес. */
const cities: City[] = [{ slug: "moskva", name: "Москва", lat: 55.7558, lng: 37.6173 }];

export function AddressModal() {
  const { modalOpen, closeModal, setAddress, address, showLocationError } = useAddress();
  const mobile = useMobile();
  const editAt = useRef(0);
  const [q, setQ] = useState("");
  const [mapPending, setMapPending] = useState(true);
  const [pending, setPending] = useState(false);
  const [items, setItems] = useState<Suggestion[]>([]);
  const [point, setPoint] = useState<Point>({ lat: cities[0].lat, lng: cities[0].lng });
  const [label, setLabel] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const mapRef = useRef<VKMap | null>(null);
  const seq = useRef(0);
  const [pin, setPin] = useState<Point | null>(null);
  const [pinError, setPinError] = useState("");

  const near = [...cities].sort((a, b) => km(point, a) - km(point, b))[0];
  const covered = !!near && km(point, near) < MAX_KM;
  const full = covered && hasHouse(label) && (!open || q === label);

  // стартовая точка — сохранённый адрес или центр первого города
  useEffect(() => {
    if (!modalOpen) return;
    const start = address ? { lat: address.lat, lng: address.lng } : { lat: cities[0].lat, lng: cities[0].lng };
    setPoint(start);
    setLabel(address?.label ?? null);
    setQ("");
    setItems([]);
    setOpen(!address && !mobile);
    setPin(null);
    setPinError("");
  }, [modalOpen, address]);

  // карта
  useEffect(() => {
    if (!modalOpen) return;
    let disposed = false;
    setMapPending(true);
    let map: VKMap | null = null;
    loadVK().then((vk) => {
      if (disposed || !box.current) return;
      const start: Coordinates = address ? [address.lng, address.lat] : [cities[0].lng, cities[0].lat];
      const m = createMap(vk, box.current, start, address ? 16 : 11);
      const finish = () => { if (!disposed) setMapPending(false); };
      m.once("load", finish);
      m.once("error", finish);
      map = m;
      mapRef.current = m;
      // Перемещения после выбора подсказки и привязки дома не запускают повторный поиск.
      m.on("movestart", (e) => {
        if (!e.originalEvent) return;
        setPin(null);
        setPinError("");
        setOpen(false);
        setLabel(null);
      });
      m.on("moveend", (e) => {
        if (!e.originalEvent) return;
        const { lng, lat } = m.getCenter();
        setPoint({ lat, lng });
        setPin({ lat, lng });
      });
      m.on("click", (e) => {
        // на телефоне поле прыгает наверх по нажатию — тот же «клик» долетает до карты; его пропускаем
        if (mobile && Date.now() - editAt.current < 600) return;
        const { lng, lat } = e.lngLat;
        setOpen(false);
        setLabel(null);
        setPoint({ lat, lng });
        setPin({ lat, lng });
        setPinError("");
        m.easeTo({ center: e.lngLat, duration: 300 });
      });
    }).catch(() => {
      if (!disposed) setMapPending(false);
      if (!disposed) setPinError("Не удалось загрузить карту. Выберите адрес из списка.");
    });
    return () => {
      disposed = true;
      mapRef.current = null;
      map?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modalOpen]);

  useEffect(() => {
    if (!modalOpen || !pin || !covered) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const house = await findHouse(pin, controller.signal);
        if (controller.signal.aborted) return;
        if (!house) {
          setPinError("Рядом нет дома с адресом. Переместите метку.");
          return;
        }
        setPoint({ lat: house.lat, lng: house.lng });
        setLabel(house.label);
        const map = mapRef.current;
        if (map) {
          map.easeTo({ center: [house.lng, house.lat], zoom: Math.max(17, map.getZoom()), duration: 350 });
        }
      } catch {
        if (!controller.signal.aborted) setPinError("Не удалось определить адрес. Попробуйте ещё раз.");
      }
    }, 320);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [pin, covered, modalOpen]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeModal();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen, closeModal]);

  // подсказки адресов: можно писать с городом («Казань Баумана 58») или без — тогда ищем рядом с картой
  useEffect(() => {
    const my = ++seq.current;
    if (!modalOpen || !open || q.trim().length < 3) {
      setPending(false);
      setItems([]);
      return;
    }
    const t = setTimeout(async () => {
      setPending(true);
      try {
        const res = await apiFetch(`/api/suggest?q=${encodeURIComponent(q)}&lat=${near.lat}&lng=${near.lng}`);
        const json = (await res.json()) as { items: Suggestion[] };
        if (my === seq.current) setItems(json.items);
      } catch {
        if (my === seq.current) setItems([]);
      } finally {
        if (my === seq.current) setPending(false);
      }
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, modalOpen, open]);

  if (!modalOpen) return null;

  const moveTo = (p: Point, zoom: number, text: string | null) => {
    setPin(text ? null : p);
    setPinError("");
    setOpen(false);
    setPoint(p);
    setLabel(text);
    mapRef.current?.easeTo({ center: [p.lng, p.lat], zoom, duration: 400 });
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
    setItems([]);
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
    setPin(null);
    setPinError("");
    editAt.current = Date.now();
    setQ(label ?? "");
    setOpen(true);
    // старый адрес выделяем целиком: новый ввод его заменит
    setTimeout(() => input.current?.select(), 50);
  };

  const zoomBy = (d: number) => mapRef.current?.zoomTo((mapRef.current.getZoom() ?? 11) + d, { duration: 250 });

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
    open && (pending || items.length > 0) ? (
      <ul className="addr-list" role="listbox" aria-busy={pending}>
        {pending && !items.length && <li><SuggestionSkeleton /></li>}
        {items.map((s) => (
          <li key={s.id}>
            <Button variant="plain" onClick={() => pickStreet(s)}>
              <i aria-hidden="true" />
              <span>
                <b>{hl(s.title)}</b>
                <small>{s.subtitle}</small>
              </span>
            </Button>
          </li>
        ))}
      </ul>
    ) : null;

  const searchIcon = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={asset("/icons/search.svg")} alt="" width={22} height={22} />
  );
  const fieldValue = open ? q : (label ?? "");

  return (
    <div className="modal-backdrop" onMouseDown={closeModal}>
      <div className={`addr-modal${open ? " is-open" : ""}`} role="dialog" aria-modal="true" aria-labelledby="address-title" onMouseDown={(e) => e.stopPropagation()}>
        <div className="addr-head">
          <h2 id="address-title">Укажите адрес</h2>
          <CloseButton onClick={closeModal} />
        </div>

        <form
          className="addr-search"
          onSubmit={(e) => {
            e.preventDefault();
            if (open && items[0]) pickStreet(items[0]);
            else save();
          }}
        >
          <BackButton className="addr-back" label="Назад к карте" onClick={() => setOpen(false)} />
          <div className="addr-input">
            {searchIcon}
            <input
              ref={input}
              value={fieldValue}
              onChange={(e) => {
                setItems([]);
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
              <ClearButton input={input} onClear={() => setQ("")} />
            )}
          </div>
          <AddressButton type="submit" className="addr-ok" disabled={!full} />
        </form>

        <div className="addr-map">
          {mapPending && <MapSkeleton />}
          <div ref={box} className="map-box" />
          <div className="addr-pin" aria-hidden="true" />

          {list}

          <MapControls zoomBy={zoomBy} onLocate={locate} />

          {(!covered || pinError) && (
            <div className="addr-foot">
              {!covered ? (
                <>
                  <b className="addr-warn-title">Здесь у нас нет информации о кружках</b>
                  <p className="addr-warn">Пока мы знаем кружки только в Москве</p>
                </>
              ) : (
                <p className="addr-warn" role="status">{pinError}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
