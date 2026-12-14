"use client";

import Link from "next/link";
import { useState } from "react";
import { photoUrl, type ClubItem } from "@/lib/catalog";
import { ageText, rub } from "@/lib/format";
import { clubHref } from "@/lib/base";

/** Карточка кружка: фото-карусель, адрес, возраст, цена. */
export function ClubCard({ c, hl, onHover }: { c: ClubItem; hl?: boolean; onHover?: (id: string | null) => void }) {
  const [i, setI] = useState(0);
  const n = Math.min(c.photos.length, 5);
  // фото меняется по положению курсора: фото поделено на n полос, ведёшь мышью — листаешь
  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (n < 2) return;
    const r = e.currentTarget.getBoundingClientRect();
    setI(Math.min(n - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * n))));
  };
  return (
    <Link
      href={clubHref(c.slug)}
      className={`card${hl ? " hl" : ""}`}
      onMouseEnter={() => {
        // подгружаем остальные фото заранее, чтобы они менялись без задержки
        c.photos.slice(1, n).forEach((f) => (new Image().src = photoUrl(f)));
        onHover?.(c.id);
      }}
      onMouseLeave={() => (setI(0), onHover?.(null))}
    >
      <div className="card-photo" onMouseMove={onMove}>
        {n > 0 && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photoUrl(c.photos[i])} alt="" loading="lazy" />
        )}
        {c.rating != null && <span className="badge" aria-label={`Рейтинг 2ГИС ${c.rating.toFixed(1)}`}>{c.rating.toFixed(1)}</span>}
        {n > 1 && (
          <div className="card-dots">
            {c.photos.slice(0, n).map((_, k) => (
              <i key={k} className={k === i ? "on" : ""} />
            ))}
          </div>
        )}
      </div>
      <div className="card-body">
        <p className="card-name">{c.name}</p>
        <p className="card-meta ellipsis">{c.address}</p>
        <p className="card-meta">{ageText(c.ageMin, c.ageMax)}</p>
        <p className="card-price">
          от {rub(c.price)}
          <small>за занятие</small>
        </p>
      </div>
    </Link>
  );
}
