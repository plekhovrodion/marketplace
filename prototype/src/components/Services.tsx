"use client";

import { asset } from "@/lib/base";
import { ApplyButton } from "./BookingChoice";
import { Button, CloseButton } from "./Button";
import { useRef, useState } from "react";
import { photoUrl } from "@/lib/catalog";
import { plural, rub } from "@/lib/format";
import type { Details, Service } from "@/lib/mock";

export function Services({ clubId, photos, details }: { clubId: string; photos: string[]; details: Pick<Details, "services" | "lessonMinutes"> }) {
  const [all, setAll] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<Service | null>(null);
  const image = (s: Service) => photoUrl(photos[(s.photo + 1) % photos.length]);

  return (
    <>
      {(all ? details.services : details.services.slice(0, 5)).map((s, i) => (
        <Button variant="plain" className="course" key={s.title} aria-haspopup="dialog"
          onClick={() => { setSelected(s); dialog.current?.showModal(); }}>
          <span className="course-title">{s.title}<img src={asset(`/club/dots${i > 0 && i < 5 ? i+1 : ""}.svg`)} alt="" /><strong>{rub(s.price)}</strong></span>
          <span className="course-note">{s.subtitle}<span>за {s.lessons} {plural(s.lessons, "занятие", "занятия", "занятий")}</span></span>
          <span className="course-note">{s.teacher}</span>
        </Button>
      ))}
      {details.services.length > 5 && <Button variant="link" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Свернуть" : "Показать все"}</Button>}
      <dialog
        ref={dialog}
        className="modal service-modal"
        aria-labelledby="service-title"
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
        onClose={(e) => { if (!e.currentTarget.open) setSelected(null); }}
      >
        <div className="service-content">
          <CloseButton />
          {selected && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {photos.length > 0 && <img src={image(selected)} alt="" />}
              <div className="service-info">
                <h2 id="service-title" className="h3">{selected.title}</h2>
                <p>{selected.subtitle}</p>
                <dl>
                  <div><dt>Преподаватель</dt><dd>{selected.teacher}</dd></div>
                  <div><dt>Длительность занятия</dt><dd>{details.lessonMinutes} мин</dd></div>
                  <div><dt>Стоимость за {selected.lessons} {plural(selected.lessons, "занятие", "занятия", "занятий")}</dt><dd>{rub(selected.price)}</dd></div>
                </dl>
                <ApplyButton clubId={clubId} />
              </div>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
