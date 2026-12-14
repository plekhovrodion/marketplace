/**
 * Дымовой тест запущенного прототипа: страницы и API отвечают и отдают нужное.
 * Запуск: npm run dev, затем SMOKE_URL=http://localhost:3100 npm test
 */
import { describe, expect, it } from "vitest";

const BASE = process.env.SMOKE_URL;
const get = (p: string) => fetch(BASE + p);
const HOME = "lat=55.7337&lng=37.5893";

describe.skipIf(!BASE)("дымовой тест", () => {
  let id = "";

  it("API каталога", async () => {
    const j = await (await get(`/api/clubs?cat=robototekhnika&${HOME}`)).json();
    expect(j.total).toBeGreaterThan(0);
    expect(j.items[0].walk).toBeGreaterThan(0);
    expect(j.points.length).toBe(j.total);
    id = j.items[0].id;
    const noPts = await (await get(`/api/clubs?points=0`)).json();
    expect(noPts.points).toBeUndefined();
  });

  it("API кружка, подборки и точек", async () => {
    expect((await (await get(`/api/club?id=${id}`)).json()).item.id).toBe(id);
    expect((await (await get(`/api/club?id=nope`)).json()).item).toBeNull();
    expect((await (await get(`/api/top`)).json()).items).toHaveLength(4);
    expect((await (await get(`/api/points?${HOME}`)).json()).points.length).toBeGreaterThan(0);
    expect((await get(`/api/points`)).status).toBe(400);
  });

  it("подсказки адреса 2ГИС", async () => {
    const r = await get(`/api/suggest?q=${encodeURIComponent("Тимура Фрунзе 30")}`);
    expect(r.ok).toBe(true);
  });

  it.each([
    ["/", ["Кружки и секции рядом с домом", "Популярные запросы", "Высокий рейтинг в 2ГИС", "Направления"]],
    ["/kruzhki?cat=robototekhnika", ["Кружки в Москве", "Фильтры", "Бесплатное пробное занятие"]],
  ])("страница %s", async (path, texts) => {
    const r = await get(path);
    expect(r.status).toBe(200);
    const html = await r.text();
    for (const t of texts) expect(html).toContain(t);
  });

  it("карточка кружка, запись и успех", async () => {
    const club = await (await get(`/kruzhok/${id}`)).text();
    for (const t of ["О кружке", "Услуги", "Команда", "Описание", "Программа", "Оставить заявку", "Где находится", "Похожие кружки"]) expect(club).toContain(t);
    expect(club).not.toContain("Расписание групп");
    const book = await (await get(`/kruzhok/${id}/zapis`)).text();
    for (const t of ["Записаться на пробное", "Задать вопрос", "Когда удобно", "Ваши контакты", "Как удобнее связаться"]) expect(book).toContain(t);
    expect((await get(`/kruzhok/${id}/zapis/gotovo`)).status).toBe(200);
  });

  it("API поиска: популярные направления и подсказки", async () => {
    const empty = await (await get(`/api/search`)).json();
    expect(empty.cats.length).toBeGreaterThan(3);
    expect(empty.clubs).toHaveLength(0);
    const j = await (await get(`/api/search?q=${encodeURIComponent("фут")}`)).json();
    expect(j.cats.map((c: { slug: string }) => c.slug)).toContain("futbol");
    expect(j.clubs.length).toBeGreaterThan(0);
  });

  it("несуществующий кружок — 404", async () => {
    expect((await get(`/kruzhok/nope`)).status).toBe(404);
    expect((await get(`/kruzhok/nope/zapis`)).status).toBe(404);
  });
});
