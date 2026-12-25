import { expect, it } from "vitest";
import {
  lessonFormat,
  selectedLessonOptions,
} from "@/app/admin/editor/lessonOptions";

it.each([
  ["format", "В группах", "Индивидуально", "В группах и индивидуально"],
  ["location", "Очно", "Онлайн", "Очно и онлайн"],
] as const)(
  "читает одиночные и объединённые варианты %s без потери старых данных",
  (key, first, second, both) => {
    expect(selectedLessonOptions(key, "")).toEqual([]);
    expect(selectedLessonOptions(key, first)).toEqual([first]);
    expect(selectedLessonOptions(key, second)).toEqual([second]);
    expect(selectedLessonOptions(key, both)).toEqual([first, second]);
  },
);

it("показывает размер группы при совмещении форматов", () => {
  expect(
    lessonFormat({ format: "В группах и индивидуально", capacity: "8" }),
  ).toBe("В группах до 8 человек • Индивидуально");
  expect(lessonFormat({ format: "В группах", capacity: "8" })).toBe(
    "В группах до 8 человек",
  );
  expect(lessonFormat({ format: "Индивидуально", capacity: "8" })).toBe(
    "Индивидуально",
  );
  expect(
    lessonFormat({ format: "В группах и индивидуально", capacity: "" }),
  ).toBe("В группах • Индивидуально");
});
