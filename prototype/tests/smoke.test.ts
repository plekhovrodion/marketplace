import { describe, expect, it, vi } from "vitest";
import { apiFetch } from "@/lib/api";
import { bookHref, clubHref, doneHref } from "@/lib/base";
import { allClubs } from "@/lib/data";

const BASE = process.env.SMOKE_URL;
const HOME = "lat=55.7337&lng=37.5893";
const club = allClubs()[0];

// The static export serves catalog data via apiFetch in the browser.
describe("клиентский API маркетплейса", () => {
  it("каталог с расстояниями и точками карты", async () => {
    const j = await (
      await apiFetch(`/api/clubs?cat=robototekhnika&${HOME}`)
    ).json();
    expect(j.total).toBeGreaterThan(0);
    expect(j.items[0].walk).toBeGreaterThan(0);
    expect(j.points.length).toBe(j.total);
    expect(j.points.some(([id]: string[]) => id === j.items[0].id)).toBe(true);
    const noPts = await (await apiFetch("/api/clubs?points=0")).json();
    expect(noPts.points).toBeUndefined();
  });

  it("карточка, подборка и точки рядом с адресом", async () => {
    const { item } = await (await apiFetch(`/api/club?id=${club.id}`)).json();
    expect(item).toMatchObject({
      id: club.id,
      name: club.name,
      slug: club.slug,
    });
    expect(Array.isArray(item.photos)).toBe(true);
    expect(
      (await (await apiFetch("/api/club?id=nope")).json()).item,
    ).toBeNull();
    expect((await (await apiFetch("/api/top")).json()).items).toHaveLength(12);
    expect(
      (await (await apiFetch(`/api/points?${HOME}`)).json()).points.length,
    ).toBeGreaterThan(0);
    expect((await (await apiFetch("/api/points")).json()).points).toEqual([]);
  });

  it("преобразует ответ 2ГИС в подсказки адреса", async () => {
    const address = "Тимура Фрунзе, 30";
    const request = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      Response.json({
        result: {
          items: [
            {
              id: "1",
              address_name: address,
              type: "building",
              point: { lat: 55.73, lon: 37.58 },
            },
          ],
        },
      }),
    );
    try {
      const response = await apiFetch(
        "/api/suggest?q=" + encodeURIComponent(address),
      );
      const url = new URL(String(request.mock.calls[0][0]));
      expect(url.hostname).toBe("catalog.api.2gis.com");
      expect(url.searchParams.get("q")).toBe(address);
      expect((await response.json()).items).toMatchObject([
        { title: address, lat: 55.73, lng: 37.58 },
      ]);
    } finally {
      request.mockRestore();
    }
  });

  it("поиск популярных направлений и кружков", async () => {
    const empty = await (await apiFetch("/api/search")).json();
    expect(empty.cats.length).toBeGreaterThan(3);
    expect(empty.clubs).toHaveLength(0);
    const j = await (
      await apiFetch("/api/search?q=" + encodeURIComponent("фут"))
    ).json();
    expect(j.cats.map((c: { slug: string }) => c.slug)).toContain("futbol");
    expect(j.clubs.length).toBeGreaterThan(0);
  });
});

// Next renders loading states before hydration. Interactive content needs a browser.
describe.skipIf(!BASE)("страницы прототипа", () => {
  it.each([
    [
      "/",
      [
        "Кружки и секции рядом с домом",
        "Популярные запросы",
        "Высокий рейтинг",
        "Направления",
      ],
    ],
    ["/catalog/", ["Кружки и секции в Москве на карте", "Загрузка каталога"]],
    [clubHref(club.slug), ["Загрузка кружка", "gallery-main"]],
    [bookHref(club.id, "lead"), ["Загрузка формы"]],
    [bookHref(club.id, "trial"), ["Загрузка формы"]],
    [doneHref(club.id), ["Загрузка заявки"]],
  ] as const)("страница %s", async (path, texts) => {
    const response = await fetch(BASE! + path);
    expect(response.status).toBe(200);
    const html = await response.text();
    for (const text of texts) expect(html).toContain(text);
  });

  it("несуществующий кружок — 404", async () => {
    for (const path of [
      "/kruzhok/nope",
      "/kruzhok/nope/zapis",
      clubHref("unknown-slug"),
    ]) {
      expect((await fetch(BASE! + path)).status).toBe(404);
    }
  });
});
