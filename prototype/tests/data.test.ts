import { describe, expect, it } from "vitest";
import { CATEGORIES, SPORT_GROUP, km, travel } from "@/lib/catalog";
import { countByCat, getClub, nearPoints, photosOf, search, similar, suggest, featuredClubs } from "@/lib/data";
import { exampleProgram } from "@/lib/programs";
import { details } from "@/lib/mock";

const HOME = { lat: 55.7337, lng: 37.5893 };
const all = (f: Parameters<typeof search>[0]) => search(f, 0, 10_000).items;

describe("каталог", () => {
  it("кружков достаточно и у каждого есть фото", () => {
    const r = search({});
    expect(r.total).toBeGreaterThan(5000);
    expect(r.items).toHaveLength(24);
    expect(r.points).toHaveLength(r.total);
    for (const c of r.items) expect(c.photos.length).toBeGreaterThan(0);
  });

  it("страницы не пересекаются", () => {
    const a = search({}, 0).items.map((c) => c.id);
    const b = search({}, 24).items.map((c) => c.id);
    expect(a.filter((id) => b.includes(id))).toEqual([]);
  });

  it("направление; «Спорт» включает подвиды", () => {
    for (const c of all({ cat: "robototekhnika" })) expect(c.cats).toContain("robototekhnika");
    for (const c of all({ cat: "sport" })) expect(c.cats.some((s) => SPORT_GROUP.includes(s))).toBe(true);
    expect(search({ cat: "sport" }).total).toBe(countByCat().sport);
  });

  it("цена, пробное, возраст", () => {
    for (const c of all({ priceMax: 1000 })) expect(c.price).toBeLessThanOrEqual(1000);
    for (const c of all({ trial: true })) expect(c.trial).toBe(true);
    for (const c of all({ ageFrom: 7, ageTo: 7 })) {
      expect(c.ageMin).toBeLessThanOrEqual(7);
      expect(c.ageMax).toBeGreaterThanOrEqual(7);
    }
  });

  it("оценки 2ГИС передаются без подстановок, фильтр исключает пустые", () => {
    const items = all({});
    expect(items.some(c => c.rating === null)).toBe(true);
    expect(items.every(c => c.rating === getClub(c.id)?.rating)).toBe(true);
    expect(all({ rating: 4.8 })).toEqual(items.filter(c => c.rating != null && c.rating >= 4.8));
  });

  it("время пешком считается от адреса", () => {
    const r = all({ walk: 10, ...HOME });
    expect(r.length).toBeGreaterThan(0);
    for (const c of r) expect(travel(km(HOME, c)).walk).toBeLessThanOrEqual(10);
    // без адреса фильтр не применяется
    expect(search({ walk: 10 }).total).toBe(search({}).total);
  });

  it("формат: онлайн и индивидуально", () => {
    for (const c of all({ fmt: ["online"] })) expect(getClub(c.id)!.online).toBe(true);
    const ind = all({ fmt: ["individual"] });
    expect(ind.length).toBeGreaterThan(0);
    for (const c of ind.slice(0, 50)) expect(details(getClub(c.id)!).format).toMatch(/индивидуально/);
    const both = all({ fmt: ["individual", "online"] });
    expect(both.length).toBeGreaterThan(0);
    for (const c of both.slice(0, 50)) expect(getClub(c.id)!.online && /индивидуально/.test(details(getClub(c.id)!).format)).toBe(true);
  });

  it("поиск по словам и началу слова", () => {
    expect(search({ q: "рисование" }).total).toBeGreaterThan(0);
    const robot = all({ q: "робот" });
    expect(robot.length).toBeGreaterThan(0);
    expect(search({ q: "ъъъъъъ" }).total).toBe(0);
    expect(search({ q: "Рисование" }).total).toBe(search({ q: "рисование" }).total);
  });

  it("сортировки", () => {
    const near = search({ sort: "near", ...HOME }).items;
    for (let i = 1; i < near.length; i++) expect(near[i].km!).toBeGreaterThanOrEqual(near[i - 1].km!);
    const price = search({ sort: "price" }).items;
    for (let i = 1; i < price.length; i++) expect(price[i].price).toBeGreaterThanOrEqual(price[i - 1].price);
    const rated = all({ sort: "rating" });
    for (let i = 1; i < rated.length; i++) expect(rated[i].rating ?? 0).toBeLessThanOrEqual(rated[i - 1].rating ?? 0);
    // с адресом по умолчанию — ближе к дому
    expect(search({ ...HOME }).items.map((c) => c.id)).toEqual(near.map((c) => c.id));
  });

  it("время в пути появляется только с адресом", () => {
    expect(search({}).items[0].walk).toBeNull();
    const c = search({ ...HOME }).items[0];
    expect(c.walk).toBeGreaterThan(0);
    expect(c.car).toBeGreaterThan(0);
  });
});

describe("подборки", () => {
  it("4 кружка разных направлений", () => {
    for (const from of [null, HOME]) {
      const r = featuredClubs(from);
      expect(r).toHaveLength(4);
      for (const c of r) expect(c.rating).toBeGreaterThanOrEqual(4.7);
      expect(new Set(r.map((c) => c.cats[0])).size).toBe(4);
    }
  });

  it("похожие: то же направление, без самого кружка", () => {
    const c = getClub(search({ cat: "robototekhnika" }).items[0].id)!;
    const s = similar(c);
    expect(s).toHaveLength(4);
    for (const x of s) {
      expect(x.id).not.toBe(c.id);
      expect(x.cats[0]).toBe(c.cats[0]);
    }
  });

  it("точки рядом с домом — в радиусе 3 км", () => {
    const p = nearPoints(HOME);
    expect(p.length).toBeGreaterThan(0);
    for (const [, lat, lng] of p) expect(km(HOME, { lat, lng })).toBeLessThanOrEqual(3);
  });

  it("неизвестный кружок", () => {
    expect(getClub("nope")).toBeNull();
  });
});

describe("мок-детали кружка", () => {
  const sample = search({}, 0, 300).items.map((c) => getClub(c.id)!);

  it("у каждого направления свой пример программы без условных месяцев", () => {
    const programs = CATEGORIES.map(c => exampleProgram(c.slug));
    expect(new Set(programs.map(p => p.practice)).size).toBe(CATEGORIES.length);
    for (const p of programs) {
      for (const text of [p.start, p.practice, p.result]) expect(text).not.toMatch(/месяц/i);
    }
  });

  it("детерминированы", () => {
    expect(details(sample[0])).toEqual(details(sample[0]));
  });

  it("правдоподобны", () => {
    for (const c of sample) {
      const d = details(c);
      expect(d.week).toHaveLength(7);
      expect(d.week.filter(Boolean).length).toBeGreaterThanOrEqual(3);
      for (const span of d.week) {
        if (!span) continue;
        const [start, end] = span;
        // У некоторых клубов рабочий день заканчивается после полуночи.
        if (end < start) {
          expect(c.hours).toContain(`${start}:00–${String(end).padStart(2, "0")}:00`);
        } else if (start === end) {
          // В модели хранятся целые часы, например 17:10–17:55 даёт [17, 17].
          const short = c.hours?.match(new RegExp(`${start}:([0-5][0-9])–${end}:([0-5][0-9])`));
          expect(Number(short?.[2])).toBeGreaterThan(Number(short?.[1]));
        } else {
          expect(end).toBeGreaterThan(start);
        }
      }
      expect(d.teachers.length).toBeGreaterThan(0);
      expect(d.services.length).toBeGreaterThan(0);
      for (const s of d.services) expect(d.teachers.map(t => t.name)).toContain(s.teacher);
      expect(d.description.join(" ")).toContain(c.name);
      expect(photosOf(c).length).toBeGreaterThan(0);
    }
  });
});

describe("подсказки поиска", () => {
  it("без запроса — популярные направления с числом кружков", () => {
    const r = suggest("");
    expect(r.clubs).toHaveLength(0);
    expect(r.cats.length).toBeGreaterThan(3);
    for (const c of r.cats) expect(c.count).toBeGreaterThan(0);
  });

  it("мобильный поиск показывает направления главной до ввода запроса", () => {
    const directions = CATEGORIES.filter(c => c.ill).map(c => c.slug);
    expect(suggest("", [], true).cats.map(c => c.slug)).toEqual(directions);
    expect(suggest("фут", [], true)).toEqual(suggest("фут"));
  });

  it("по началу слова — направление и кружки, не больше лимита", () => {
    const r = suggest("фут");
    expect(r.cats[0].slug).toBe("futbol");
    expect(r.cats.length).toBeLessThanOrEqual(3);
    expect(r.clubs.length).toBeGreaterThan(0);
    expect(r.clubs.length).toBeLessThanOrEqual(4);
    for (const c of r.clubs) expect(c.name.toLowerCase()).toMatch(/(^|[^а-яё])фут/);
  });

  it("бессмыслица — пусто", () => {
    const r = suggest("zzqqxx");
    expect(r.cats).toHaveLength(0);
    expect(r.clubs).toHaveLength(0);
  });
});
