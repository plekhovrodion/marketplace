import { ResponsiveDialog } from "@/components/ResponsiveDialog";
import { normalized } from "../clubPoint";
import { metroAt } from "@/lib/metro";
import { MetroRoute } from "@/components/MetroRoute";
import { MapSkeleton, SuggestionSkeleton } from "@/components/Skeleton";
import { LimitedInput } from "./Limited";
import { useMemo, useEffect, useRef, useState } from "react";
import { closeDialog } from "../motion";
import { Button, CloseButton } from "@/components/Button";
import { apiFetch, findHouse, useData } from "@/lib/api";
import { CITY, km } from "@/lib/catalog";
import { asset } from "@/lib/base";
import { createMap, loadVK, type VKMap } from "@/lib/vkMap";
import { MapControls } from "@/components/MapControls";
import type { Club } from "../model";

type Point = NonNullable<Club["point"]>;
type Place = Point & { title: string };
export default function Address({
  club,
  update,
  invalid,
  expanded = false,
}: {
  expanded?: boolean;
  invalid: boolean;
  club: Club;
  update: (patch: Partial<Club>) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<Club | null>(null);
  const listId = expanded ? "cab-dialog-places" : "cab-places";
  const data = useData();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<VKMap | null>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [suggestions, setSuggestions] = useState<Place[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);
  const [hint, setHint] = useState("");
  const controller = useRef<AbortController | null>(null);
  const [active, setActive] = useState(-1);
  const [retry, setRetry] = useState(0);
  const manualPin = useRef<Point | null>(null);
  const initial = useRef(club.point);
  const places = data?.allClubs() || [];
  const key = normalized(club.address);
  const point = club.point;
  const metro = useMemo(() => point && metroAt(point), [point]);
  initial.current = point;
  const latest = useRef({ update, places });
  latest.current = { update, places };

  useEffect(() => {
    setPending(false);
    setSuggestions([]);
    setActive(-1);
    if (!open || key.length < 3) return;
    let current = true;
    const timer = setTimeout(async () => {
      const local = new Map<string, Place>();
      for (const c of places) {
        const address = normalized(c.address);
        if (address.includes(key))
          local.set(address, {
            title: c.address,
            lat: c.lat,
            lng: c.lng,
            catalogId: c.id,
          });
        if (local.size >= 6) break;
      }
      setSuggestions([...local.values()]);
      setPending(!local.size);
      try {
        const response = await apiFetch(
          "/api/suggest?scope=all&q=" + encodeURIComponent(club.address),
        );
        const { items } = (await response.json()) as { items: Place[] };
        if (!current) return;
        const results = new Map<string, Place>();
        for (const item of [...items, ...local.values()])
          results.set(normalized(item.title), item);
        setSuggestions([...results.values()].slice(0, 6));
      } catch {
        /* Local matches remain available. */
      } finally {
        if (current) setPending(false);
      }
    }, 220);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [open, club.address, key, data]);

  function choose(item: Place) {
    controller.current?.abort();
    manualPin.current = null;
    const { title, lat, lng, catalogId } = item;
    update({ address: title, point: { lat, lng, catalogId } });
    setOpen(false);
    setHint("");
  }

  useEffect(() => {
    let disposed = false;
    setLoaded(false);

    loadVK()
      .then((vk) => {
        if (disposed || !box.current) return;
        const start = initial.current || CITY;
        const m = createMap(
          vk,
          box.current,
          [start.lng, start.lat],
          initial.current ? 16 : 11,
          true,
          expanded,
        );
        map.current = m;
        m.on("error", () => {
          if (!m.isStyleLoaded()) setError(true);
        });
        m.on("load", () => {
          if (!disposed) {
            setLoaded(true);
            setError(false);
          }
        });
        let picking = false;
        const startPicking = () => {
          setOpen(false);
          picking = true;
          if (expanded) latest.current.update({ point: null });
        };
        m.on("dragstart", startPicking);
        m.on("click", (e) => {
          startPicking();
          m.easeTo({ center: e.lngLat, duration: 260 });
        });
        m.on("movestart", () => {
          controller.current?.abort();
          setHint("");
        });
        m.on("moveend", async () => {
          if (!picking) return;
          picking = false;
          const { lat, lng } = m.getCenter();
          const pin = { lat, lng };
          const ctrl = new AbortController();
          controller.current = ctrl;
          setHint("Ищем ближайший дом…");
          setOpen(false);
          const house = await findHouse(pin, ctrl.signal).catch(() => null);
          if (disposed || ctrl.signal.aborted) return;
          let best = 0.1;
          let nearby: Place | undefined;
          if (!house)
            for (const c of latest.current.places) {
              const dist = km(c, pin);
              if (dist < best) {
                best = dist;
                nearby = {
                  title: c.address,
                  lat: c.lat,
                  lng: c.lng,
                  catalogId: c.id,
                };
              }
            }
          const chosen = house
            ? { title: house.label, lat: house.lat, lng: house.lng }
            : nearby;
          if (!chosen) {
            manualPin.current = pin;
            latest.current.update({ point: pin, address: "" });
            setHint("Введите адрес для выбранной точки");
            return;
          }
          manualPin.current = null;
          const { title, ...point } = chosen;
          latest.current.update({ address: title, point });
          setHint("");
        });
      })
      .catch(() => {
        if (!disposed) setError(true);
      });
    return () => {
      disposed = true;
      controller.current?.abort();
      map.current?.remove();
      map.current = null;
    };
  }, [retry, expanded]);
  // Programmatic centering must not trigger reverse geocoding or overwrite a typed address.
  useEffect(() => {
    const m = map.current;
    if (!m || !point) return;
    const center = m.getCenter();
    if (km(point, center) < 0.001) return;
    m.jumpTo({ center: [point.lng, point.lat], zoom: 16 });
    controller.current?.abort();
    setHint("");
  }, [point?.lat, point?.lng]);
  return (
    <div className="cab-address">
      <label>
        Адрес
        <LimitedInput
          maxLength={200}
          role="combobox"
          aria-invalid={invalid}
          autoComplete="off"
          placeholder="Город, улица, дом"
          value={club.address}
          aria-expanded={open && (pending || !!suggestions.length)}
          aria-controls={listId}
          aria-activedescendant={
            active >= 0 ? listId + "-" + active : undefined
          }
          onChange={(e) => {
            controller.current?.abort();
            setHint("");
            update({ address: e.target.value, point: manualPin.current });
            setOpen(true);
          }}
          onBlur={() => setOpen(false)}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape" && open) {
              e.preventDefault();
              setOpen(false);
            }
            if (!open || !suggestions.length) return;
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setActive(
                (active +
                  (e.key === "ArrowDown" ? 1 : -1) +
                  suggestions.length) %
                  suggestions.length,
              );
            }
            if (e.key === "Enter") {
              e.preventDefault();
              choose(suggestions[active] || suggestions[0]);
            }
          }}
        />
      </label>
      {open && (pending || !!suggestions.length) && (
        <div role="listbox" id={listId} aria-busy={pending}>
          {pending && <SuggestionSkeleton />}
          {suggestions.map((s, i) => (
            <button
              id={listId + "-" + i}
              role="option"
              key={s.title}
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(s)}
            >
              {s.title}
            </button>
          ))}
        </div>
      )}
      {metro && club.address.trim() && <MetroRoute metro={metro} />}
      <div className="cab-map">
        {!loaded && !error && <MapSkeleton />}
        <div ref={box} className="map-box" aria-label="Карта адреса кружка" />
        {error ? (
          <div className="map-failure">
            Карта недоступна
            <Button
              variant="link"
              onClick={() => {
                setError(false);
                setRetry((r) => r + 1);
              }}
            >
              Повторить
            </Button>
          </div>
        ) : (
          <>
            <img
              className="cab-pin"
              alt=""
              src={asset("/club/pin.svg")}
              width={42}
              height={68}
            />
            <MapControls
              clubIcons
              zoomBy={(n) =>
                map.current?.zoomTo((map.current?.getZoom() || 11) + n)
              }
            />
          </>
        )}
        {!expanded && (
          <Button
            variant="plain"
            className="cab-expand-map"
            aria-label="Развернуть карту"
            title="Развернуть карту"
            onClick={() => {
              setDraft(club);
              dialog.current?.showModal();
            }}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5" />
            </svg>
          </Button>
        )}
      </div>
      {!expanded && (
        <ResponsiveDialog
          ref={dialog}
          className="cab-dialog cab-address-dialog"
          aria-label="Адрес кружка"
          onClose={() => setDraft(null)}
          onCancel={(e) => {
            e.preventDefault();
            closeDialog(dialog.current);
          }}
        >
          <CloseButton onClick={() => closeDialog(dialog.current)} />
          <h2 className="display">Адрес кружка</h2>
          {draft && (
            <>
              <Address
                expanded
                club={draft}
                update={(patch) =>
                  setDraft((prev) => prev && { ...prev, ...patch })
                }
                invalid={false}
              />
              <Button
                disabled={!draft.point || !draft.address.trim()}
                onClick={() => {
                  manualPin.current = null;
                  controller.current?.abort();
                  setHint("");
                  update({ address: draft.address, point: draft.point });
                  closeDialog(dialog.current);
                }}
              >
                Выбрать адрес
              </Button>
            </>
          )}
        </ResponsiveDialog>
      )}
      {hint && <small role="status">{hint}</small>}
    </div>
  );
}
