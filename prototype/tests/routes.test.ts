import { describe, expect, it } from "vitest";
import { bookHref, clubHref, catalogHref } from "../src/lib/base";
import { allClubs, getClubBySlug } from "../src/lib/data";
import { canonicalDestination } from "../src/lib/routes";

describe("публичные адреса каталога", () => {
  it("открывает заявку без даты и пробное занятие по разным ссылкам", () => {
    expect(bookHref("42", "lead")).toBe("/kruzhok/zayavka/?id=42");
    expect(bookHref("42", "trial")).toBe("/kruzhok/zapis/?id=42");
    expect(bookHref("42")).toBe(bookHref("42", "trial"));
  });

  it("использует стабильные, уникальные ЧПУ для всех организаций", () => {
    const clubs = allClubs();
    expect(new Set(clubs.map((club) => club.slug)).size).toBe(clubs.length);
    for (const club of clubs) {
      expect(club.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(getClubBySlug(club.slug)?.id).toBe(club.id);
      expect(canonicalDestination("/kruzhok", new URLSearchParams({ id: club.id }))).toBe(clubHref(club.slug));
    }
  });

  it("переносит запрос и фильтры на один канонический URL", () => {
    const params = new URLSearchParams({ q: "  ФУТБОЛ!!  ", priceMax: "1000", fmt: "individual,online" });
    const href = catalogHref(params);
    expect(href).toBe("/?query=%D1%84%D1%83%D1%82%D0%B1%D0%BE%D0%BB&priceMax=1000&fmt=individual%2Conline");
    expect(canonicalDestination("/kruzhki/", params)).toBe(href);
    expect(canonicalDestination("/", new URLSearchParams(href.split("?")[1]))).toBeNull();
  });

  it("сохраняет фильтры опубликованной ранее возрастной подборки", () => {
    expect(canonicalDestination("/catalog/moscow/robototekhnika/7-10-let/", new URLSearchParams())).toBe(
      catalogHref(new URLSearchParams({ q: "робототехника", ageFrom: "7", ageTo: "10" })),
    );
  });

  it("не перенаправляет рабочие служебные URL и неизвестные адреса", () => {
    const params = new URLSearchParams("id=6547825330&tab=lead");
    expect(canonicalDestination("/kruzhok/zapis/", params)).toBeNull();
    expect(canonicalDestination("/catalog/vymyslennyy-razdel/", params)).toBeNull();
    expect(canonicalDestination("/kruzhok/", new URLSearchParams("id=nope"))).toBeNull();
  });
});

const server = process.env.SMOKE_URL?.replace(/\/$/, "");

describe.skipIf(!server)("переходы на локальном HTTP-сервере", () => {
  const club = allClubs()[0];
  const routes = [
    ["/index.php", "/"],
    ["/kruzhki", "/catalog/"],
    ["/catalog", "/catalog/"],
    [`/kruzhok/zayavka?id=${club.id}`, bookHref(club.id, "lead")],
    ["/kruzhki/?q=Футбол&priceMax=1000", catalogHref(new URLSearchParams("q=Футбол&priceMax=1000"))],
    [`/kruzhok/?id=${club.id}`, clubHref(club.slug)],
    [clubHref(club.slug).slice(0, -1), clubHref(club.slug)],
  ];

  it.each(routes)("перенаправляет %s одним 301", async (from, to) => {
    const before = await fetch(server + from, { redirect: "manual" });
    expect(before.status).toBe(301);
    expect(new URL(before.headers.get("location")!, server).href).toBe(server + to);
    expect((await fetch(server + to, { redirect: "manual" })).status).toBe(200);
  });

  it("возвращает 404 для неизвестного кружка и сохраняет служебные ссылки", async () => {
    expect((await fetch(server + "/kruzhok/?id=unknown", { redirect: "manual" })).status).toBe(404);
    expect((await fetch(server + "/catalog/orgs/unknown-slug/", { redirect: "manual" })).status).toBe(404);
    expect((await fetch(server + `/kruzhok/zapis/?id=${club.id}&tab=lead`, { redirect: "manual" })).status).toBe(200);
  });
});
