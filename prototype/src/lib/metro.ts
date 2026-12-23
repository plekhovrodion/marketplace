import { km, travel } from "./catalog";
import metroJson from "../../data/metro.json";

export type MetroAccess = {
  stationId: string;
  name: string;
  line: string;
  color: string;
  meters: number;
  walkMinutes: number;
  carMinutes: number;
  method: "estimate" | "route";
};

const clubs = metroJson.clubs as Record<string, MetroAccess>;

/** Станция и время привязаны к кружку заранее, запрос при открытии не нужен. */
export const metroForClub = (clubId: string): MetroAccess | null =>
  clubs[clubId] ?? null;

export function metroJourney(access: MetroAccess) {
  return access.walkMinutes > 30
    ? { minutes: access.carMinutes, label: "на машине до метро" }
    : { minutes: access.walkMinutes, label: "пешком" };
}

// New addresses have no catalog ID. Use the same estimate as scripts/build-metro.py.
export function metroAt(point: {
  lat: number;
  lng: number;
  catalogId?: string;
}): MetroAccess | null {
  const known = point.catalogId && metroForClub(point.catalogId);
  if (known) return known;
  let nearest = null;
  let distance = Infinity;
  for (const station of metroJson.stations) {
    const d = km(point, station);
    if (d < distance) {
      nearest = station;
      distance = d;
    }
  }
  // The bundled metro dataset only covers Moscow and its suburbs.
  if (!nearest || distance > 30) return null;
  const { walk, car } = travel(distance);
  return {
    stationId: nearest.id,
    name: nearest.name,
    line: nearest.line,
    color: nearest.color,
    meters: Math.round(distance * 1000),
    walkMinutes: walk,
    carMinutes: car,
    method: "estimate",
  };
}
