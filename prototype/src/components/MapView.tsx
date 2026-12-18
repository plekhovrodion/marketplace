"use client";

import { load } from "@2gis/mapgl";
import { Clusterer, type InputMarker } from "@2gis/mapgl-clusterer";
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import type { MapPoint } from "@/lib/catalog";
import { markerLayout } from "@/lib/mapLayout";
import { simplifyMap } from "@/lib/mapStyle";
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

type MapGL = Awaited<ReturnType<typeof load>>;
type GLMap = InstanceType<MapGL["Map"]>;
type Destroyable = { destroy(): void };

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

const photoHtml = (photo: string, cls = "", name = "") =>
  `<div class="pin-photo ${cls}"${photo ? ` style="background-image:url('${asset(`/photos/${photo}`)}')"` : ""}>${captionHtml(name)}</div>`;

/** Масштаб, с которого метки больше не группируются. */
const FULL_ZOOM = 18;

function spread(pts: MapPoint[], map: GLMap) {
  const place = markerLayout();
  const zoom = map.getZoom();
  // Размещаем метки для нижней границы текущей ступени масштаба.
  const scale = 2 ** (zoom - Math.floor(zoom));
  return pts.map(p => {
    const [lng, lat] = [p[2], p[1]];
    if (zoom < FULL_ZOOM || pts.length < 2) return { p, lng, lat };
    const [x, y] = map.project([lng, lat]);
    const [left, top] = place(x / scale, y / scale);
    if (left === x / scale && top === y / scale) return { p, lng, lat };
    const shifted = map.unproject([left * scale, top * scale]);
    return { p, lng: shifted[0], lat: shifted[1] };
  });
}

export default function MapView({ center, zoom = 11, clubPin, points, fitPoints, home, activeId, hoverId, onSelect, onMapClick, fit = true, onLocate, popup, controls = true, interactive = true, bottomOverlay, rememberView, scrollZoom = true }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const state = useRef<{ mapgl: MapGL; map: GLMap; clusterer: Clusterer } | null>(null);
  const homeMarker = useRef<Destroyable | null>(null);
  const activeMarker = useRef<Destroyable | null>(null);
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
  const [ready, setReady] = useState(false);
  const layoutZoom = useRef(0);
  const draw = useRef({ points(_layoutOnly = false) {}, home() {}, active() {} });
  // где на самом деле стоит метка (после разнесения соседних меток)
  const pos = useRef(new Map<string, [number, number]>());
  const at = (p: MapPoint): [number, number] => pos.current.get(p[0]) ?? [p[2], p[1]];

  draw.current.points = (layoutOnly = false) => {
    const s = state.current;
    if (!s) return;
    const { points: pts, fitPoints: fp, home: h, fit: doFit } = latest.current;
    layoutZoom.current = Math.floor(s.map.getZoom());
    const laid = spread(pts, s.map);
    pos.current = new Map(laid.map((x) => [x.p[0], [x.lng, x.lat]]));
    s.clusterer.load(
      laid.map(({ p, lng, lat }) => ({ type: "html" as const, coordinates: [lng, lat], userData: { id: p[0], photo: p[3], name: p[4] }, html: clubPin
        ? `<img alt="" src="${asset("/club/pin.svg")}" width="42" height="68" />`
        : photoHtml(p[3], "", p[4]).replace("<div ", `<div data-id="${p[0]}" `), anchor: clubPin ? [21, 68] : [26, 26] })),
    );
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
        s.map.setCenter([lngs[0], lats[0]], { duration: 300 });
        s.map.setZoom(15, { duration: 300 });
      } else {
        const pad = Math.min(60, Math.round((box.current?.clientHeight ?? 400) / 4));
        s.map.fitBounds(
          { northEast: [maxLng, maxLat], southWest: [minLng, minLat] },
          { padding: { top: pad + 10, bottom: pad, left: pad, right: pad }, maxZoom: 15 },
        );
      }
    }
  };

  draw.current.home = () => {
    const s = state.current;
    if (!s) return;
    homeMarker.current?.destroy();
    homeMarker.current = null;
    const h = latest.current.home;
    if (h) {
      const el = document.createElement("div");
      el.className = "pin-home";
      el.title = h.label ?? "Мой адрес";
      homeMarker.current = new s.mapgl.HtmlMarker(s.map, { coordinates: [h.lng, h.lat], html: el, zIndex: 15, anchor: [16, 16], interactive: false });
    }
  };

  draw.current.active = () => {
    const s = state.current;
    if (!s) return;
    activeMarker.current?.destroy();
    activeMarker.current = null;
    const id = latest.current.activeId ?? latest.current.hoverId;
    const p = id != null ? latest.current.points.find((x) => x[0] === id) : null;
    if (p) {
      const el = document.createElement("div");
      el.innerHTML = photoHtml(p[3], "pin-active");
      activeMarker.current = new s.mapgl.HtmlMarker(s.map, { coordinates: at(p), html: el.firstElementChild as HTMLElement, zIndex: 10, anchor: [32, 32], interactive: false });
    }
  };

  useEffect(() => {
    let disposed = false;
    let unlisten = () => {};
    load().then((mapgl) => {
      if (disposed || !box.current) return;
      const entry = window.navigation?.currentEntry?.key;
      const saved = rememberView && history.state?.clubMap;
      const view = saved && saved.scope === rememberView && saved.url === location.pathname + location.search ? saved : null;
      restoring.current = !!view;
      const map = new mapgl.Map(box.current, {
        center: view?.center ?? [center.lng, center.lat],
        zoom: view?.zoom ?? zoom,
        key: process.env.NEXT_PUBLIC_DGIS_API_KEY ?? "",
        zoomControl: false,
        graphicsPreset: "light",
        styleState: { trafficOn: false, parkingOn: false, immersiveRoadsOn: false, terrainEnabled: false },
        enableTrackResize: true,
        lang: "ru",
        disableRotationByUserInteraction: true,
        disablePitchByUserInteraction: true,
        ...(interactive ? {} : { disableZoomOnScroll: true, disableDragging: true }),
        ...(scrollZoom ? {} : { disableZoomOnScroll: true }),
      });
      // упрощаем подложку: без иконок организаций и объёмных домов
      simplifyMap(map);
      if (rememberView) {
        const saveView = () => {
          if (disposed || window.navigation?.currentEntry?.key !== entry) return;
          const clubMap = {
            scope: rememberView,
            url: location.pathname + location.search,
            center: map.getCenter(),
            zoom: map.getZoom(),
          };
          history.replaceState({ ...history.state, clubMap }, "");
        };
        map.on("moveend", saveView);
        map.on("zoomend", saveView);
      }
      const clusterer = new Clusterer(map, {
        // крупная группировка: метки по 64px не должны наползать друг на друга
        radius: 260,
        disableClusteringAtZoom: FULL_ZOOM,
        // кластер — фото первого кружка «стопкой» и число
        clusterStyle: (n, target) => {
          // стопка из фото трёх разных кружков: заднее, среднее, переднее
          const clubs = target.data.map(marker =>
            (marker as InputMarker & { userData?: { photo?: string; name?: string } }).userData);
          const first = clubs[0];
          const a = first?.photo ?? "";
          const rest = [...new Set(clubs.slice(1).map(club => club?.photo).filter((photo): photo is string => !!photo && photo !== a))];
          const [b = a, c = b] = rest;
          const el = document.createElement("div");
          el.className = "pin-cluster";
          el.dataset.coords = JSON.stringify(target.data.map((m) => m.coordinates));
          el.innerHTML = photoHtml(c, "pin-back2") + photoHtml(b, "pin-back1") + photoHtml(a, "pin-front") + captionHtml(first?.name ?? "", n);
          el.title = `${n} ${n % 10 === 1 && n % 100 !== 11 ? "кружок" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "кружка" : "кружков"}`;
          return { type: "html", html: el, anchor: [32, 32] };
        },
      });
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
      const zoomTo = (pts: number[][]) => {
        const lngs = pts.map((p) => p[0]);
        const lats = pts.map((p) => p[1]);
        const [w, east] = [Math.min(...lngs), Math.max(...lngs)];
        const [so, n] = [Math.min(...lats), Math.max(...lats)];
        // приближаем так, чтобы стопка точно распалась: не меньше чем на 2 шага и до масштаба, где все кружки группы помещаются
        const [W, H] = map.getSize();
        const lat = (so + n) / 2;
        const fitLng = Math.log2(((W - 160) * 360) / (256 * Math.max(east - w, 1e-6)));
        const fitLat = Math.log2(((H - 160) * 360) / (256 * Math.max((n - so) / Math.cos((lat * Math.PI) / 180), 1e-6)));
        const target = Math.min(FULL_ZOOM, Math.max(map.getZoom() + 2, Math.min(fitLng, fitLat)));
        map.setCenter([(w + east) / 2, lat], { duration: 450, easing: "easeOutCubic" });
        map.setZoom(target, { duration: 450, easing: "easeOutCubic" });
      };
      map.on("click", (e) => {
        const el = hit(e.point[0], e.point[1]);
        if (el?.dataset.id) return onSelectRef.current?.(el.dataset.id);
        if (el?.dataset.coords) return zoomTo(JSON.parse(el.dataset.coords) as number[][]);
        onMapClickRef.current?.();
      });
      // курсор-«рука» над метками
      const onMove = (e: MouseEvent) => {
        const base = root.getBoundingClientRect();
        root.classList.toggle("map-over-pin", !!hit(e.clientX - base.left, e.clientY - base.top));
      };
      root.addEventListener("mousemove", onMove);
      unlisten = () => root.removeEventListener("mousemove", onMove);
      state.current = { mapgl, map, clusterer };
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
    });
    return () => {
      disposed = true;
      unlisten();
      homeMarker.current?.destroy();
      activeMarker.current?.destroy();
      homeMarker.current = activeMarker.current = null;
      state.current?.clusterer.destroy();
      state.current?.map.destroy();
      state.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Центрируем метку в видимой части карты над карточкой адреса.
  useEffect(() => {
    const overlay = bottomOverlay?.current;
    const container = box.current;
    const map = state.current?.map;
    if (!ready || !overlay || !container || !map) return;
    const observer = new ResizeObserver(() => {
      const bottom = container.getBoundingClientRect().bottom - overlay.getBoundingClientRect().top;
      map.setPadding({ bottom: Math.max(0, bottom) }, { duration: 0 });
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
    const [x, y] = s.map.project(at(p));
    const w = box.current.clientWidth;
    const H = box.current.clientHeight;
    const h = popRef.current?.offsetHeight ?? 280;
    const half = (popRef.current?.offsetWidth ?? 300) / 2 + 8;
    const need = h + 80;
    // карточка над точкой, если сверху хватает места; иначе под ней; если нигде — сдвигаем карту
    if (y < need && H - y < need && popRef.current && !panned.current) {
      panned.current = true;
      const c = s.map.unproject([w / 2, H / 2 - (need - y)]);
      s.map.setCenter(c as [number, number], { duration: 300 });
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
    const [x, y] = s.map.project(at(p));
    if (x < 40 || y < 40 || x > box.current.clientWidth - 40 || y > box.current.clientHeight - 40) s.map.setCenter(at(p), { duration: 300 });
  }, [activeId, points]);

  const zoomBy = (d: number) => {
    const m = state.current?.map;
    if (m) m.setZoom(m.getZoom() + d, { duration: 250 });
  };
  const toHome = () => {
    const m = state.current?.map;
    if (m && home) {
      m.setCenter([home.lng, home.lat], { duration: 400 });
      m.setZoom(15, { duration: 400 });
    }
  };

  return (
    <>
      <div ref={box} className="map-box" role="application" aria-label="Карта кружков" />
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
