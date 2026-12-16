import stationsJson from "../../data/metro-stations.json";

export const METRO_STATIONS = stationsJson.sort((a, b) => a.name.localeCompare(b.name, "ru-RU"));
const names = new Set(METRO_STATIONS.map(s => s.name));

export function normalizeMetro(value: string[]): string[] | undefined {
  const selected = [...new Set(value.map(s => s.trim()).filter(s => names.has(s)))];
  return selected.length ? selected.sort((a, b) => a.localeCompare(b, "ru-RU")) : undefined;
}

export function toggleMetro(value: string[] | undefined, name: string) {
  return normalizeMetro(value?.includes(name) ? value.filter(s => s !== name) : [...(value ?? []), name]);
}

