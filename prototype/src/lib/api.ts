"use client";

import { useEffect, useState } from "react";
import { publications } from "./publications";
import { CITY, filtersFromParams, km } from "./catalog";

/** Справочник кружков грузится в браузер один раз отдельным файлом. */
type Data = typeof import("./data");
let mod: Promise<Data> | null = null;
export const loadData = () =>
  (mod ??= import("./data").catch((e) => {
    // после нового деплоя у открытой страницы могли устареть ссылки на файлы — перезагружаем один раз
    mod = null;
    try {
      if (!sessionStorage.getItem("proto.reloaded")) {
        sessionStorage.setItem("proto.reloaded", "1");
        location.reload();
      }
    } catch {
      /* приватный режим */
    }
    throw e;
  }));
export function useData() {
  // null while loading, undefined if the data chunk could not be loaded.
  const [d, setD] = useState<Data | null | undefined>(null);
  useEffect(() => {
    loadData()
      .then((m) => {
        try {
          sessionStorage.removeItem("proto.reloaded");
        } catch {
          /* приватный режим */
        }
        return publications().then(({local}) => {
          setD(local.length ? {...m, getClub:id => local.find(c => c.id === id) ?? m.getClub(id)} : m);
        });
      })
      .catch(() => setD(undefined));
  }, []);
  return d;
}

const KEY = process.env.NEXT_PUBLIC_DGIS_API_KEY ?? "";
const json = (v: unknown) => new Response(JSON.stringify(v), { headers: { "content-type": "application/json" } });
const num = (p: URLSearchParams, k: string) => {
  const v = Number(p.get(k));
  return p.get(k) && Number.isFinite(v) ? v : null;
};

type Raw = { id: string; full_name?: string; address_name?: string; name?: string; point?: { lat: number; lon: number }; type: string };

type Point = { lat: number; lng: number };
const SNAP_RADIUS = 500; // метры

export function nearestHouse(pin: Point, items: Raw[]) {
  let closest: (Point & { label: string }) | null = null;
  let distance = SNAP_RADIUS;
  for (const item of items) {
    if (item.type !== "building" || !item.point || !item.address_name) continue;
    const label = item.address_name.split(" / ")[0];
    if (!/,\s*\d/.test(label)) continue;
    const point = { lat: item.point.lat, lng: item.point.lon };
    const meters = km(pin, point) * 1000;
    if (meters <= distance) {
      distance = meters;
      closest = { ...point, label: item.full_name?.includes(label) ? item.full_name.split(" / ")[0] : label };
    }
  }
  return closest;
}

export async function findHouse(pin: Point, signal: AbortSignal) {
  const params = new URLSearchParams({
    lat: String(pin.lat), lon: String(pin.lng), type: "building",
    radius: String(SNAP_RADIUS), sort: "distance", fields: "items.point,items.address_name,items.full_name", key: KEY,
  });
  const response = await fetch(`https://catalog.api.2gis.com/3.0/items/geocode?${params}`, { signal });
  if (!response.ok) throw new Error("Не удалось найти дом");
  const data = await response.json() as { result?: { items?: Raw[] } };
  return nearestHouse(pin, data.result?.items ?? []);
}

/** То же, что раньше отвечал сервер по /api/…, только считается в браузере. */
export async function apiFetch(url: string): Promise<Response> {
  const u = new URL(url, "http://x");
  const p = u.searchParams;
  const route = u.pathname.replace(/^\/api\//, "");
  if (route === "geocode" || route === "suggest") return json(await dgis(route, p));
  const d = await loadData();
  const {local}=await publications();
  const lat = num(p, "lat");
  const lng = num(p, "lng");
  const from = lat != null && lng != null && lat !== 0 ? { lat, lng } : null;
  switch (route) {
    case "clubs": {
      const r = d.search(filtersFromParams(p), Math.max(0, Number(p.get("offset")) || 0), 24,local);
      return json(p.get("points") !== "0" ? r : { total: r.total, items: r.items });
    }
    case "club": {
      const c = local.find(c=>c.id===p.get("id")) ?? d.getClub(p.get("id") ?? "");
      return json({ item: c ? d.toItem(c, from) : null });
    }
    case "points":
      return json({ points: from ? d.nearPoints(from, 3) : [] });
    case "search":
      return json(d.suggest(p.get("q") ?? "", local, p.get("directions") === "1"));
    case "top": {
      let list = d.featuredClubs(from, 12);
      if (list.length < 8) list = d.featuredClubs(null, 12);
      return json({ items: list.map((c) => d.toItem(c, from)) });
    }
  }
  return json({});
}

async function dgis(route: string, p: URLSearchParams) {
  if (route === "geocode") {
    const url = new URL("https://catalog.api.2gis.com/3.0/items/geocode");
    url.searchParams.set("lat", p.get("lat") ?? "");
    url.searchParams.set("lon", p.get("lng") ?? "");
    url.searchParams.set("fields", "items.full_name,items.address_name");
    url.searchParams.set("key", KEY);
    const res = await fetch(url).catch(() => null);
    if (!res?.ok) return { label: null };
    const it = ((await res.json()) as { result?: { items?: Raw[] } }).result?.items?.[0];
    return { label: it?.address_name ?? it?.full_name ?? it?.name ?? null };
  }
  const q = (p.get("q") ?? "").trim().slice(0, 120);
  if (q.length < 3) return { items: [] };
  const url = new URL("https://catalog.api.2gis.com/3.0/suggests");
  const nationwide = p.get("scope") === "all";
  url.searchParams.set("q", q);
  url.searchParams.set("type", "building,street");
  url.searchParams.set("fields", "items.point,items.full_name,items.address_name");
  url.searchParams.set("suggest_type", "address");
  url.searchParams.set("locale", "ru_RU");
  if (!nationwide) url.searchParams.set("location", `${num(p,"lng") ?? CITY.lng},${num(p,"lat") ?? CITY.lat}`);
  url.searchParams.set("key", KEY);
  const res = await fetch(url).catch(() => null);
  if (!res?.ok) return { items: [] };
  const items = (((await res.json()) as { result?: { items?: Raw[] } }).result?.items ?? [])
    .filter((i) => i.point && (i.type !== "building" || /\d/.test(i.address_name ?? "")))
    .map((i) => ({
      id: i.id,
      title: (nationwide ? i.full_name : null) ?? i.address_name ?? i.name ?? i.full_name ?? "",
      subtitle: i.address_name ? `${(i.full_name ?? "").split(",")[0]}, ${i.address_name}` : (i.full_name ?? ""),
      lat: i.point!.lat,
      lng: i.point!.lon,
    }))
    .slice(0, 7);
  return { items };
}
