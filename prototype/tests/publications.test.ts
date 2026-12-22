import { it, expect } from "vitest";
import { example } from "@/app/admin/editor/example";
import { publicationId, readRecord } from "@/app/admin/model";
import { catalogClub } from "@/lib/publications";
import { search, suggest } from "@/lib/data";

const published = { ...example(), name: "Робоквазар", status: "Опубликовано" };
const row = { id: published.id, club: published, live: published, updated: 0 };
it("сохраняет опубликованную версию при автосохранении черновика", () => {
  const club = { ...published, status: "Черновик", name: "Новое название" };
  const next = readRecord({ ...row, club });
  expect(next.live).toBe(published);
  expect(next.club).toBe(club);
});
it("подхватывает публикации из старого хранилища", () => {
  const review = { ...published, status: "На проверке" };
  const next = readRecord({ ...row, live: undefined, club: review, review });
  expect(next.club?.status).toBe("Опубликовано");
  expect(next.live?.name).toBe(published.name);
});
it("находит опубликованный кружок по названию, ключевым словам и направлению", () => {
  const id = publicationId(false, row.id);
  const club = catalogClub(id, row.live);
  expect(suggest("робоквазар", [club]).clubs[0].id).toBe(id);
  expect(search({ q: "механика" }, 0, 24, [club]).items[0].id).toBe(id);
  expect(search({ q: "робототехника" }, 0, 24, [club]).points[0]).toEqual([
    id,
    published.point!.lat,
    published.point!.lng,
    published.cover,
    published.name,
  ]);
  expect(search({ q: "робоквазар", ageFrom: 16 }, 0, 24, [club]).total).toBe(0);
  expect(search({ q: "робоквазар" }).total).toBe(0);
});

it("отделяет стоимость пробного занятия от обычной цены и фильтра бесплатных занятий", () => {
  const id = publicationId(false, row.id);
  const paid = catalogClub(id, published);
  expect(paid.trialPrice).toBe(400);
  expect(paid.trial).toBe(false);
  expect(paid.price).toBe(600);
  const free = catalogClub(id, { ...published, trial: "Бесплатное" });
  expect(free.trial).toBe(true);
  expect(free.trialPrice).toBeUndefined();
  const none = catalogClub(id, { ...published, trial: "" });
  expect(none.trial).toBe(false);
  expect(none.trialPrice).toBeUndefined();
});
