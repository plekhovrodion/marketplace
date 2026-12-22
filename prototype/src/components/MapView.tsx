"use client";

import { MapSkeleton } from "@/components/Skeleton";
import { createMap, loadVK, type VKMap, type Coordinates } from "@/lib/vkMap";
import { addMarker, mapMarkers, FULL_ZOOM } from "@/lib/mapMarkers";
import type { Marker } from "mmr-gl";
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { photoUrl, type MapPoint } from "@/lib/catalog";
import { markerLayout } from "@/lib/mapLayout";
import { MapControls } from "./MapControls";
import { asset } from "@/lib/base";

type Props = {
  center: { lat: number; lng: number };
  zoom?: number;
  points: MapPoint[];
  clubPin?: boolean;
  home?: { lat: number; lng: number; label?: string } | null;
  /** Кнопка со стрелкой без адреса: определить, где пользователь */
  onLocate?: () => void;
  activeId?: string | null;
  /** подсветка точки при наведении на карточку в списке */
  hoverId?: string | null;
  onSelect?: (id: string) => void;
  /** клик по пустому месту карты (не по метке) */
  onMapClick?: () => void;
  /** подгонять масштаб под точки при их смене */
  fit?: boolean;
  /** по каким точкам подгонять масштаб (по умолчанию — по всем) */
  fitPoints?: MapPoint[];
  /** карточка рядом с активной точкой */
  popup?: ReactNode;
  controls?: boolean;
  interactive?: boolean;
  bottomOverlay?: RefObject<HTMLElement | null>;
  rememberView?: "home" | "catalog";
  scrollZoom?: boolean;
};

function captionHtml(name: string, count?: number) {
  if (!name) return "";
  const caption = document.createElement("span");
  caption.className = "pin-caption";
  const title = document.createElement("span");
  title.className = "pin-caption-name";
  title.textContent = name;
  title.title = name;
  caption.append(title);
  if (count !== undefined) {
    const badge = document.createElement("b");
    badge.className = "pin-caption-count";
    badge.textContent = `+${count}`;
    caption.append(badge);
  }
  return caption.outerHTML;
}

const photoHtml = (photo: string, cls: string) =>
  `<div class="pin-photo ${cls}"${photo ? ` style="background-image:url('${photoUrl(photo)}')"` : ""}></div>`;

function renderMarker(points: MapPoint[], count: number, clubPin: boolean) {
  const el = document.createElement("div");
  const first = points[0];
  if (clubPin) {
    const img = document.createElement("img");
    img.src = asset("/club/pin.svg");
    img.alt = "";
    img.width = 42;
    img.height = 68;
    img.style.display = "block";
    return img;
  }
  if (count === 1) {
    el.className = "pin-photo";
    el.dataset.id = first[0];
    if (first[3]) el.style.backgroundImage = `url("${asset("/photos/" + first[3])}")`;
    el.innerHTML = captionHtml(first[4] ?? "");
    return el;
  }
  const a = first[3];
  const [b = a, c = b] = [...new Set(points.map(p => p[3]).filter(photo => photo && photo !== a))];
  el.className = "pin-cluster";
  el.innerHTML = photoHtml(c, "pin-back2") + photoHtml(b, "pin-back1") + photoHtml(a, "pin-front") + captionHtml(first[4] ?? "", count);
  el.title = `${count} ${count % 10 === 1 && count % 100 !== 11 ? "кружок" : count % 10 >= 2 && count % 10 <= 4 && (count % 100 < 10 || count % 100 >= 20) ? "кружка" : "кружков"}`;
  return el;
}

function spread(pts: MapPoint[], map: VKMap) {
  const place = markerLayout();
  const zoom = map.getZoom();
  // Размещаем метки для нижней границы текущей ступени масштаба.
  const scale = 2 ** (zoom - Math.floor(zoom));
  return pts.map(p => {
    const [lng, lat] = [p[2], p[1]];
    if (zoom < FULL_ZOOM || pts.length < 2) return { p, lng, lat };
    const { x, y } = map.project([lng, lat]);
    const [left, top] = place(x / scale, y / scale);
    if (left === x / scale && top === y / scale) return { p, lng, lat };
    const shifted = map.unproject([left * scale, top * scale]);
    return { p, lng: shifted.lng, lat: shifted.lat };
  });
}

export default function MapView({ center, zoom = 11, clubPin, points, fitPoints, home, activeId, hoverId, onSelect, onMapClick, fit = true, onLocate, popup, controls = true, interactive = true, bottomOverlay, rememberView, scrollZoom = true }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const state = useRef<{ vk: Awaited<ReturnType<typeof loadVK>>; map: VKMap; clusterer: ReturnType<typeof mapMarkers> } | null>(null);
  const homeMarker = useRef<Marker | null>(null);
  const activeMarker = useRef<Marker | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onMapClickRef = useRef(onMapClick);
  onMapClickRef.current = onMapClick;
  const latest = useRef({ points, fitPoints, home, fit, activeId, hoverId });
  latest.current = { points, fitPoints, home, fit, activeId, hoverId };
  const popRef = useRef<HTMLDivElement>(null);
  const panned = useRef(false);
  const restoring = useRef(false);
  const [popPos, setPopPos] = useState<{ x: number; y: number; below: boolean } | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [ready, setReady] = useState(false);
  const layoutZoom = useRef(0);
  const draw = useRef({ points(_layoutOnly = false) {}, home() {}, active() {} });
  // где на самом деле стоит метка (после разнесения соседних меток)
  const pos = useRef(new Map<string, [number, number]>());
  const at = (p: MapPoint): Coordinates => pos.current.get(p[0]) ?? [p[2], p[1]];

  draw.current.points = (layoutOnly = false) => {
    const s = state.current;
    if (!s) return;
    const { points: pts, fitPoints: fp, home: h, fit: doFit } = latest.current;
    layoutZoom.current = Math.floor(s.map.getZoom());
    const laid = spread(pts, s.map);
    pos.current = new Map(laid.map((x) => [x.p[0], [x.lng, x.lat]]));
    s.clusterer.load(laid);
    if (layoutOnly) return;
    const target = fp && fp.length ? fp : pts;
    // Точки могут прийти позже карты. Пропускаем только первую подгонку при возврате.
    if (restoring.current && target.length) {
      restoring.current = false;
      return;
    }
    if (doFit && target.length > 0) {
      const lats = target.map((p) => p[1]);
      const lngs = target.map((p) => p[2]);
      if (h) {
        lats.push(h.lat);
        lngs.push(h.lng);
      }
      const trim = (a: number[]) => {
        if (a.length < 50) return [Math.min(...a), Math.max(...a)];
        const b = [...a].sort((x, y) => x - y);
        return [b[Math.floor(b.length * 0.03)], b[Math.ceil(b.length * 0.97) - 1]];
      };
      const [minLat, maxLat] = trim(lats);
      const [minLng, maxLng] = trim(lngs);
      if (maxLat - minLat < 1e-4 && maxLng - minLng < 1e-4) {
        s.map.easeTo({ center: [lngs[0], lats[0]], zoom: 15, duration: 300 });
      } else {
        const pad = Math.min(60, Math.round((box.current?.clientHeight ?? 400) / 4));
        s.map.fitBounds(
          [[minLng, minLat], [maxLng, maxLat]],
          { padding: { top: pad + 10, bottom: pad, left: pad, right: pad }, maxZoom: 15, duration: 300 },
        );
      }
    }
  };

  draw.current.home = () => {
    const s = state.current;
    if (!s) return;
    homeMarker.current?.remove();
    homeMarker.current = null;
    const h = latest.current.home;
    if (h) {
      const el = document.createElement("div");
      el.className = "pin-home";
      el.title = h.label ?? "Мой адрес";
      homeMarker.current = addMarker(s.vk, s.map, [h.lng, h.lat], el, 15);
    }
  };

  draw.current.active = () => {
    const s = state.current;
    if (!s) return;
    activeMarker.current?.remove();
    activeMarker.current = null;
    const id = latest.current.activeId ?? latest.current.hoverId;
    const p = id != null ? latest.current.points.find((x) => x[0] === id) : null;
    if (p) {
      const el = document.createElement("div");
      el.innerHTML = photoHtml(p[3], "pin-active");
      activeMarker.current = addMarker(s.vk, s.map, at(p), el.firstElementChild as HTMLElement, 10);
    }
  };

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
    setReady(false);
    let disposed = false;
    let unlisten = () => {};
    loadVK().then((vk) => {
      if (disposed || !box.current) return;
      const entry = window.navigation?.currentEntry?.key;
      const saved = rememberView && history.state?.clubMap;
      const view = saved && saved.scope === rememberView && saved.url === location.pathname + location.search ? saved : null;
      restoring.current = !!view;
      const map = createMap(vk, box.current, view?.center ?? [center.lng, center.lat], view?.zoom ?? zoom, interactive, scrollZoom);
      // VK can emit load even when a required tile source failed.
      let loading = true;
      map.once("load", () => { loading = false; if (!disposed) setLoaded(true); });
      map.on("error", (event) => {
        if (!disposed && loading && !("tile" in event)) setFailed(true);
      });
      if (rememberView) {
        const saveView = () => {
          if (disposed || window.navigation?.currentEntry?.key !== entry) return;
          const clubMap = {
            scope: rememberView,
            url: location.pathname + location.search,
            center: map.getCenter().toArray(),
            zoom: map.getZoom(),
          };
          history.replaceState({ ...history.state, clubMap }, "");
        };
        map.on("moveend", saveView);
      }
      const clusterer = mapMarkers(vk, map, !!clubPin, (items, count) => renderMarker(items, count, !!clubPin));
      // Фото и стопки не ловят мышь (pointer-events: none), поэтому колесо, жест трекпада и перетаскивание
      // над ними достаются карте. Какую метку нажали, находим сами по месту клика.
      const root = box.current;
      const hit = (x: number, y: number) => {
        const base = root.getBoundingClientRect();
        let best: HTMLElement | null = null;
        let bestD = Infinity;
        const cx = x + base.left;
        const cy = y + base.top;
        const contains = (r: DOMRect) =>
          cx >= r.left - 4 && cx <= r.right + 4 && cy >= r.top - 4 && cy <= r.bottom + 4;
        root.querySelectorAll<HTMLElement>(".pin-cluster, .pin-photo[data-id]").forEach((el) => {
          const r = el.getBoundingClientRect();
          const caption = el.querySelector(".pin-caption");
          if (!contains(r) && !(caption && contains(caption.getBoundingClientRect()))) return;
          const d = Math.hypot(cx - (r.left + r.width / 2), cy - (r.top + r.height / 2));
          if (d < bestD) (best = el), (bestD = d);
        });
        return best as HTMLElement | null;
      };
      map.on("click", (e) => {
        const el = hit(e.point.x, e.point.y);
        if (el?.dataset.id) return onSelectRef.current?.(el.dataset.id);
        if (el?.dataset.cluster) return clusterer.expand(Number(el.dataset.cluster));
        onMapClickRef.current?.();
      });
      // курсор-«рука» над метками
      const onMove = (e: MouseEvent) => {
        const base = root.getBoundingClientRect();
        root.classList.toggle("map-over-pin", !!hit(e.clientX - base.left, e.clientY - base.top));
      };
      root.addEventListener("mousemove", onMove);
      unlisten = () => root.removeEventListener("mousemove", onMove);
      state.current = { vk, map, clusterer };
      map.on("zoomend", () => {
        const next = Math.floor(map.getZoom());
        if (disposed || next === layoutZoom.current || Math.max(next, layoutZoom.current) < FULL_ZOOM) return;
        draw.current.points(true);
        draw.current.active();
        requestAnimationFrame(placePopup);
      });
      draw.current.points();
      draw.current.home();
      draw.current.active();
      setReady(true);
    }).catch(() => {
      if (!disposed) setFailed(true);
    });
    return () => {
      disposed = true;
      unlisten();
      homeMarker.current?.remove();
      activeMarker.current?.remove();
      homeMarker.current = activeMarker.current = null;
      state.current?.clusterer.destroy();
      state.current?.map.remove();
      state.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  // Центрируем метку в видимой части карты над карточкой адреса.
  useEffect(() => {
    const overlay = bottomOverlay?.current;
    const container = box.current;
    const map = state.current?.map;
    if (!ready || !overlay || !container || !map) return;
    const observer = new ResizeObserver(() => {
      const bottom = container.getBoundingClientRect().bottom - overlay.getBoundingClientRect().top;
      map.setPadding({ bottom: Math.max(0, bottom), top: 0, left: 0, right: 0 });
    });
    observer.observe(container);
    observer.observe(overlay);
    return () => observer.disconnect();
  }, [ready, bottomOverlay]);

  const placePopup = useCallback(() => {
    const s = state.current;
    const { points: pts, activeId: id } = latest.current;
    const p = id != null ? pts.find((x) => x[0] === id) : null;
    if (!s || !p || !box.current) return setPopPos(null);
    const { x, y } = s.map.project(at(p));
    const w = box.current.clientWidth;
    const H = box.current.clientHeight;
    const h = popRef.current?.offsetHeight ?? 280;
    const half = (popRef.current?.offsetWidth ?? 300) / 2 + 8;
    const need = h + 80;
    // карточка над точкой, если сверху хватает места; иначе под ней; если нигде — сдвигаем карту
    if (y < need && H - y < need && popRef.current && !panned.current) {
      panned.current = true;
      const c = s.map.unproject([w / 2, H / 2 - (need - y)]);
      s.map.easeTo({ center: c, duration: 300 });
    }
    setPopPos({ x: Math.min(Math.max(x, half), Math.max(half, w - half)), y, below: y < need && H - y > y });
  }, []);

  useEffect(() => {
    const s = state.current;
    if (!s) return;
    let raf = 0;
    const tick = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(placePopup);
    };
    s.map.on("move", tick);
    s.map.on("zoom", tick);
    return () => {
      cancelAnimationFrame(raf);
      s.map.off("move", tick);
      s.map.off("zoom", tick);
    };
  }, [placePopup, ready]);

  useEffect(() => {
    panned.current = false;
  }, [activeId]);
  useEffect(() => placePopup(), [placePopup, activeId, points, popup, ready]);
  useEffect(() => draw.current.points(), [points]);
  useEffect(() => draw.current.home(), [home]);
  useEffect(() => draw.current.active(), [activeId, hoverId, points]);

  // показать активную точку, если она за краем карты
  useEffect(() => {
    const s = state.current;
    if (!s || activeId == null) return;
    const p = points.find((x) => x[0] === activeId);
    if (!p || !box.current) return;
    const { x, y } = s.map.project(at(p));
    if (x < 40 || y < 40 || x > box.current.clientWidth - 40 || y > box.current.clientHeight - 40) s.map.easeTo({ center: at(p), duration: 300 });
  }, [activeId, points]);

  const zoomBy = (d: number) => {
    const m = state.current?.map;
    if (m) m.zoomTo(m.getZoom() + d, { duration: 250 });
  };
  const toHome = () => {
    const m = state.current?.map;
    if (m && home) {
      m.easeTo({ center: [home.lng, home.lat], zoom: 15, duration: 400 });
    }
  };

  return (
    <>
      {!loaded && !failed && <MapSkeleton />}
      <div ref={box} className="map-box" role="application" aria-label="Карта кружков" />
      {failed && (
        <div className="map-failure" role="status">
          Карта временно недоступна
          {interactive && <button className="link" type="button" onClick={() => setAttempt(n => n + 1)}>Попробовать снова</button>}
        </div>
      )}
      {popup && activeId != null && (
        <div
          ref={popRef}
          className={`map-pop${popPos?.below ? " below" : ""}`}
          style={popPos ? ({ "--x": `${popPos.x}px`, "--y": `${popPos.y}px` } as React.CSSProperties) : { visibility: "hidden" }}
        >
          {popup}
        </div>
      )}
      {controls && (
        <MapControls
          clubIcons={clubPin}
          zoomBy={zoomBy}
          onLocate={home ? toHome : onLocate}
          locateLabel={home ? "К моему адресу" : undefined}
        />
      )}
    </>
  );
}
