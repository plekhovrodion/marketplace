import { describe, expect, it } from "vitest";
import { ageText, dayLong, formatPhone, minutes, phoneDigits, plural, rub } from "@/lib/format";

describe("format", () => {
  it("рубли с неразрывным пробелом", () => {
    expect(rub(1500)).toBe("1\u202f500\u00a0₽");
    expect(rub(800)).toBe("800\u00a0₽");
    expect(rub(14900)).toBe("14\u202f900\u00a0₽");
  });

  it("склонения", () => {
    const w = (n: number) => plural(n, "кружок", "кружка", "кружков");
    expect([1, 2, 5, 11, 12, 21, 22, 25, 101, 111].map(w)).toEqual([
      "кружок", "кружка", "кружков", "кружков", "кружков", "кружок", "кружка", "кружков", "кружок", "кружков",
    ]);
  });

  it("возраст", () => {
    expect(ageText(4, 15)).toBe("4–15 лет");
    expect(ageText(3, 21)).toBe("3–21 год");
    expect(ageText(5, 12)).toBe("5–12 лет");
  });

  it("минуты", () => {
    expect(minutes(38)).toBe("38 мин");
    expect(minutes(60)).toBe("1 ч");
    expect(minutes(75)).toBe("1 ч 15 мин");
  });

  it("маска телефона", () => {
    expect(formatPhone("9161234567")).toBe("+7 (916) 123-45-67");
    expect(formatPhone("89161234567")).toBe("+7 (916) 123-45-67");
    expect(formatPhone("+7 916 123 45 67 99")).toBe("+7 (916) 123-45-67");
    expect(formatPhone("916")).toBe("+7 (916)");
    expect(phoneDigits("+7 (916) 123-45-67")).toBe(11);
  });

  it("дата для сводки", () => {
    expect(dayLong(new Date(2026, 11, 10))).toBe("Четверг, 10 декабря");
  });
});
