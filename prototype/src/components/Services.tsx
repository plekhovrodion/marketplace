"use client";

import { asset } from "@/lib/base";
import { Button } from "./Button";
import { useState } from "react";
import { plural, rub } from "@/lib/format";
import type { Service } from "@/lib/mock";

export function Services({ services }: { services: Service[] }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <ul>
        {(all ? services : services.slice(0, 5)).map((s, i) => (
          <li className="course" key={s.title}>
            <span className="course-title">{s.title}<img src={asset(`/club/dots${i > 0 && i < 5 ? i + 1 : ""}.svg`)} alt="" /><strong>{rub(s.price)}</strong></span>
            <span className="course-note">{s.subtitle}<span>за {s.lessons} {plural(s.lessons, "занятие", "занятия", "занятий")}</span></span>
            <span className="course-note">{s.teacher}</span>
          </li>
        ))}
      </ul>
      {services.length > 5 && <Button variant="link" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Свернуть" : "Показать все"}</Button>}
    </>
  );
}
