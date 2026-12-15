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
export const metroForClub = (clubId: string): MetroAccess | null => clubs[clubId] ?? null;


export function metroJourney(access: MetroAccess) {
  return access.walkMinutes > 30
    ? { minutes: access.carMinutes, label: "на машине до метро" }
    : { minutes: access.walkMinutes, label: "пешком" };
}
