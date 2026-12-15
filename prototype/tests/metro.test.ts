import { describe, expect, it } from "vitest";
import { metroForClub, metroJourney } from "@/lib/metro";
import { allClubs } from "@/lib/data";
import { km, travel } from "@/lib/catalog";
import raw from "../data/metro.json";

describe("Ближайшее метро", () => {
  it("выбирает пеший путь до 30 минут включительно, затем автомобильный", () => {
    const access = metroForClub("1766868480")!;
    expect(metroJourney({ ...access, walkMinutes: 30, carMinutes: 8 })).toEqual({ minutes: 30, label: "пешком" });
    expect(metroJourney({ ...access, walkMinutes: 31, carMinutes: 9 })).toEqual({ minutes: 9, label: "на машине до метро" });
  });

  it("связывает только существующие кружки и станции и сохраняет оценку времени", () => {
    const stations = new Map(raw.stations.map(s => [s.id, s]));
    const clubs = new Map(allClubs().map(c => [c.id, c]));
    for (const [id, access] of Object.entries(raw.clubs)) {
      const club = clubs.get(id);
      const station = stations.get(access.stationId);
      expect(club).toBeDefined();
      expect(station).toBeDefined();
      if (!club || !station) throw Error(id);
      expect(access.walkMinutes).toBe(travel(km(club, station)).walk);
      expect(access.carMinutes).toBe(travel(km(club, station)).car);
      expect(access.method).toBe("estimate");
      expect(access.color).toMatch(/^#[0-9a-f]{6}$/i);
      expect(access.line).not.toMatch(/МЦД|МЦК|Каховская|Рублёво/);

      expect(stations.size).toBeGreaterThan(200);
    }
  });

  it("выбирает ближайшую станцию для примеров в разных районах", () => {
    for (const club of allClubs().filter((_, i) => i % 100 === 0)) {
      const access = metroForClub(club.id);
      if (!access) continue;
      const selected = raw.stations.find(s => s.id === access.stationId)!;
      const nearest = Math.min(...raw.stations.map(s => km(club, s)));
      expect(km(club, selected)).toBeCloseTo(nearest, 6);
    }
  });

  it("не подставляет станцию неизвестному кружку", () => {
    expect(metroForClub("missing")).toBeNull();
    expect(metroForClub("1766868480")?.name).toBe("ВДНХ");
  });
});
