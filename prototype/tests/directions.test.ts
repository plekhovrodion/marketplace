import { describe, expect, it } from "vitest";
import { CATEGORIES } from "@/lib/catalog";
import { allClubs, countByCat, getClub, search, suggest } from "@/lib/data";
import { tags, details } from "@/lib/mock";

describe("Направления кружков", () => {
  it("проверяет теги всех карточек и согласованность подсказок с выдачей", () => {
    const valid = new Set(CATEGORIES.map(c => c.slug));
    const counts = countByCat();
    for (const club of allClubs()) {
      expect(club.cats.length).toBeGreaterThan(0);
      expect(club.cats.every(s => valid.has(s))).toBe(true);
      expect(new Set(club.cats).size).toBe(club.cats.length);
      expect(tags(club)).toHaveLength(club.cats.length);
    }
    for (const { slug, name } of CATEGORIES) {
      const count = counts[slug] ?? 0;
      expect(search({ q: name }).total, name).toBe(count);
      if (count) expect(suggest(name).cats[0], name).toEqual({ slug, name, count });
    }
  });

  it.each(["бокс", "Бокс для детей", "секция бокса", "занятия по боксу", "boxing"])("точно ищет %s", q => {
    const result = search({ q }, 0, 10000);
    expect(result.total).toBeGreaterThan(0);
    expect(result.items.every(x => x.cats.includes("boks"))).toBe(true);
    expect(result.items.some(x => /айкидо|тайский|schoolbox/i.test(x.name))).toBe(false);
    expect(suggest(q).cats.map(c => c.slug)).toEqual(["boks"]);
    expect(result.points.map(p => p[0])).toEqual(result.items.map(c => c.id));
    for (const item of result.items) expect(details(getClub(item.id)!).services[0].title).toBe("Бокс");
  });

  it.each([["айкидо", "aikido"], ["тайский бокс", "thai-boxing"], ["каратэ", "karate"],
    ["дзюдо", "dzyudo"], ["фигурное катание", "figurnoe-katanie"], ["хоккей", "khokkey"],
    ["волейбол", "voleybol"], ["баскетбол", "basketbol"], ["бадминтон", "badminton"],
    ["настольный теннис", "nastolnyy-tennis"], ["гитара", "gitara"], ["рисование", "risovanie"],
    ["логопед", "logoped"], ["английский", "angliyskiy"]])("%s выдаёт только свою категорию", (q, slug) => {
    const result = search({ q }, 0, 10000);
    expect(result.total).toBeGreaterThan(0);
    expect(result.items.every(x => x.cats.includes(slug))).toBe(true);
  });
});
