import { metroForClub } from "@/lib/metro";
import { existsSync } from "node:fs";
import { it, expect } from "vitest";
import { allClubs, galleryFor } from "@/lib/data";
import { details } from "@/lib/mock";
import { profile, surnameFirst } from "@/lib/profile";

it("у всех кружков заполнены анкеты, услуги и расписание согласованы", () => {
  const photos = new Set<string>();
  const issues: string[] = [];
  for (const c of allClubs()) {
    const d = details(c);
    const p = profile(c, d);
    galleryFor(c).forEach(f => photos.add(f));
    if (!metroForClub(c.id) || !p.rows.length || galleryFor(c).length < 5 || !p.description ||
      p.team.some(t => !t.name || !t.role || !t.bio || !t.education || !t.experience) ||
      p.services.some(s => !p.team.some(t => t.name === s.teacher) || !s.price) ||
      p.rows.some(([day,time,title,age,name]) => !age || !time || !d.week[(day+1)%7] ||
        !p.services.some(s => s.title === title && surnameFirst(s.teacher) === name))) issues.push(c.slug);
  }
  expect([...photos].filter(f => !existsSync("public/photos/" + f))).toEqual([]);
  expect(issues).toEqual([]);
}, 30000);
