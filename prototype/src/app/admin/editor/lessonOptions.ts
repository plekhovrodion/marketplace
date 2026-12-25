import type { Club } from "../model";

const choices = {
  format: ["В группах", "Индивидуально"],
  location: ["Очно", "Онлайн"],
} as const;
type Key = keyof typeof choices;
const combined = {
  format: "В группах и индивидуально",
  location: "Очно и онлайн",
};

export function selectedLessonOptions(
  key: Key,
  value: string,
): readonly string[] {
  return value === combined[key] ? choices[key] : value ? [value] : [];
}

export function toggleLessonOption(key: Key, current: string, value: string) {
  const selected = new Set(selectedLessonOptions(key, current));
  if (selected.has(value)) selected.delete(value);
  else selected.add(value);
  const next = choices[key].filter((option) => selected.has(option));
  return next.length === 2 ? combined[key] : (next[0] ?? "");
}

export function lessonFormat(club: Pick<Club, "format" | "capacity">) {
  return selectedLessonOptions("format", club.format)
    .map((option) =>
      option === "В группах" && club.capacity
        ? "В группах до " + club.capacity + " человек"
        : option,
    )
    .join(" • ");
}
