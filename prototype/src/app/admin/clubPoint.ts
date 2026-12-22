import { useMemo } from "react";
import { useData } from "@/lib/api";
import { demo, demoSlugs, type Club } from "./model";

export const normalized = (s: string) =>
  s
    .toLowerCase()
    .replace(/^москва,?\s*/, "")
    .replace(/[^а-яё0-9a-z]/g, "");

export function useClubPoints() {
  const data = useData();
  return useMemo(() => {
    const points = new Map<string, NonNullable<Club["point"]>>();
    for (const c of data?.allClubs() ?? []) {
      const key = normalized(c.address);
      if (!points.has(key))
        points.set(key, { lat: c.lat, lng: c.lng, catalogId: c.id });
    }
    // Some example addresses use abbreviations different from the catalog.
    for (const c of demo) {
      const source = data?.getClubBySlug(demoSlugs[c.id]);
      if (source)
        points.set(normalized(c.address), {
          lat: source.lat,
          lng: source.lng,
          catalogId: source.id,
        });
    }
    return (club: Club) =>
      club.point ??
      ((club.address.trim() && points.get(normalized(club.address))) || null);
  }, [data]);
}
