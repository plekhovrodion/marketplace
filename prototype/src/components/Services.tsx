"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { bookHref } from "@/lib/base";
import { photoUrl } from "@/lib/catalog";
import { rub } from "@/lib/format";
import type { Details, Service } from "@/lib/mock";

export function Services({ clubId, photos, details }: { clubId: string; photos: string[]; details: Details }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<Service | null>(null);
  const image = (s: Service) => photoUrl(photos[(s.photo + 1) % photos.length]);

  return (
    <>
      <div className="services">
        {details.services.map((s) => (
          <button
            type="button"
            className="service"
            key={s.title}
            aria-haspopup="dialog"
            onClick={() => {
              setSelected(s);
              dialog.current?.showModal();
            }}
          >
            <span className="service-photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {photos.length > 0 && <img src={image(s)} alt="" loading="lazy" />}
            </span>
            <b>{s.title}</b>
            <span className="t14 muted">{s.subtitle}</span>
            <span className="service-teacher">{s.teacher}</span>
            <span className="service-price">
              <b>{rub(s.price)}</b> <span className="t14 muted">{s.lessons} занятий</span>
            </span>
          </button>
        ))}
      </div>
      <dialog
        ref={dialog}
        className="modal service-modal"
        aria-labelledby="service-title"
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
        onClose={(e) => { if (!e.currentTarget.open) setSelected(null); }}
      >
        <div className="service-content">
          <button type="button" className="icon-btn" aria-label="Закрыть" onClick={() => dialog.current?.close()}>✕</button>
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
                  <div><dt>Стоимость за {selected.lessons} занятий</dt><dd>{rub(selected.price)}</dd></div>
                </dl>
                <Link href={bookHref(clubId)} className="btn btn-primary btn-block">Оставить заявку</Link>
              </div>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
