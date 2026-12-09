import { describe, expect, it } from "vitest";
import { filtersFromParams, filtersToParams, km, toggleFmt, travel, type Filters } from "@/lib/catalog";

describe("фильтры ↔ адресная строка", () => {
  it("туда и обратно без потерь", () => {
    const f: Filters = { q: "робот", cat: "robototekhnika", ageFrom: 7, ageTo: 7, priceMax: 1500, trial: true, rating: 4.8, fmt: ["individual", "online"], walk: 20, sort: "price" };
    expect(filtersFromParams(filtersToParams(f))).toEqual({ ...f, lat: undefined, lng: undefined });
  });

  it("формат: по одному из пары «группа/индивидуально» и «очно/онлайн»", () => {
    expect(filtersFromParams(new URLSearchParams("fmt=online,individual")).fmt).toEqual(["individual", "online"]);
    expect(filtersFromParams(new URLSearchParams("fmt=group,individual")).fmt).toEqual(["individual"]);
    expect(toggleFmt(["individual", "online"], "offline")).toEqual(["individual", "offline"]);
    expect(toggleFmt(["online"], "online")).toBeUndefined();
  });

  it("мусор в параметрах отбрасывается", () => {
    const f = filtersFromParams(new URLSearchParams("priceMax=abc&fmt=hack&sort=evil&trial=0&walk="));
    expect(f.priceMax).toBeUndefined();
    expect(f.fmt).toBeUndefined();
    expect(f.sort).toBeUndefined();
    expect(f.trial).toBeUndefined();
    expect(f.walk).toBeUndefined();
  });

  it("точка адреса пишется только по запросу", () => {
    const f: Filters = { lat: 55.7337, lng: 37.5893 };
    expect(filtersToParams(f).has("lat")).toBe(false);
    expect(filtersToParams(f, true).get("lat")).toBe("55.73370");
  });
});

describe("расстояние и время в пути", () => {
  it("км по прямой", () => {
    // Кремль — МГУ ≈ 6 км
    const d = km({ lat: 55.752, lng: 37.6175 }, { lat: 55.7033, lng: 37.5302 });
    expect(d).toBeGreaterThan(7);
    expect(d).toBeLessThan(8);
  });

  it("пешком и на машине", () => {
    expect(travel(0)).toEqual({ walk: 1, car: 4 });
    expect(travel(1)).toEqual({ walk: 17, car: 8 });
    const t = travel(5);
    expect(t.walk).toBeGreaterThan(t.car);
  });
});
