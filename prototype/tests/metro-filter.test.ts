import { describe, expect, it } from "vitest";
import { filtersFromParams, filtersToParams } from "@/lib/catalog";
import { search } from "@/lib/data";
import { metroForClub } from "@/lib/metro";
import { normalizeMetro, toggleMetro, METRO_STATIONS } from "@/lib/metroStations";

describe("Фильтр по метро", () => {
  it("сохраняет несколько станций в ссылке и удаляет дубли и неизвестные значения", () => {
    const value = ["Тульская", "ВДНХ", "ВДНХ"];
    const params = filtersToParams({ metro: value, q: "бокс", rating: 4.5 });
    expect(filtersFromParams(params).metro).toEqual(["ВДНХ", "Тульская"]);
    expect(filtersFromParams(new URLSearchParams("metro=ВДНХ&metro=Тульская,нет")).metro).toEqual(["ВДНХ", "Тульская"]);
    expect(normalizeMetro(["нет", " "])).toBeUndefined();
    expect(toggleMetro(["ВДНХ"], "ВДНХ")).toBeUndefined();
  });

  it("показывает кружки и точки карты только у выбранных станций", () => {
    const selected = ["ВДНХ", "Тульская"];
    const result = search({ metro: selected }, 0, 10000);
    expect(result.total).toBeGreaterThan(0);
    expect(result.items.every(c => selected.includes(metroForClub(c.id)!.name))).toBe(true);
    const one = search({ metro: ["ВДНХ"] }).total;
    const two = search({ metro: ["Тульская"] }).total;
    expect(result.total).toBe(one + two);
    expect(result.points.map(p => p[0])).toEqual(result.items.map(c => c.id));
  });

  it("совмещает метро с направлением и ценой, не теряет фильтр при пагинации", () => {
    const f = { metro: ["ВДНХ"], priceMax: 1500, cat: "sport", sort: "price" as const };
    const all = search(f, 0, 10000);
    expect(all.total).toBeGreaterThan(0);
    expect(all.items.every(c => c.price <= 1500 && metroForClub(c.id)?.name === "ВДНХ")).toBe(true);
    expect(search(f, 1, 2).items.map(c => c.id)).toEqual(all.items.slice(1, 3).map(c => c.id));
  });

  it("группирует пересадочные станции с одинаковым названием", () => {
    const station = METRO_STATIONS.find(s => s.name === "Парк культуры")!;
    expect(METRO_STATIONS.filter(s => s.name === station.name)).toHaveLength(1);
    expect(station.lines.length).toBeGreaterThan(1);
    expect(search({ metro: [station.name] }).total).toBeGreaterThan(0);
  });
});

