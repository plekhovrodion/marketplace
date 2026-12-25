"use client";
import { useTouchControls } from "@/lib/useMobile";
import { PhotoCarousel } from "./PhotoCarousel";

import { Photo } from "@/components/Photo";
import Link from "next/link";
import { useRef, useState } from "react";
import { photoUrl, type ClubItem } from "@/lib/catalog";
import { ageText, rub } from "@/lib/format";
import { clubHref } from "@/lib/base";

/** Карточка кружка: фото-карусель, адрес, возраст, цена. */
export function ClubCard({
  c,
  hl,
  onHover,
}: {
  c: ClubItem;
  hl?: boolean;
  onHover?: (id: string | null) => void;
}) {
  const swipe = useTouchControls();
  const [active, setActive] = useState(0);
  const requested = useRef(0);
  const [preload, setPreload] = useState(false);
  const [loaded, setLoaded] = useState<string[]>([]);
  const n = Math.min(c.photos.length, 5);
  // фото меняется по положению курсора: фото поделено на n полос, ведёшь мышью — листаешь
  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (n < 2) return;
    const r = e.currentTarget.getBoundingClientRect();
    const index = Math.min(
      n - 1,
      Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * n)),
    );
    requested.current = index;
    if (!index || loaded.includes(c.photos[index])) setActive(index);
  };
  return (
    <Link
      href={clubHref(c.slug)}
      className={`card${hl ? " hl" : ""}`}
      onMouseEnter={() => {
        // подгружаем остальные фото заранее, чтобы они менялись без задержки
        if (!swipe && n > 1) setPreload(true);
        onHover?.(c.id);
      }}
      onMouseLeave={() => {
        requested.current = 0;
        if (!swipe) setActive(0);
        onHover?.(null);
      }}
    >
      <div className="card-photo" onMouseMove={swipe ? undefined : onMove}>
        {swipe && c.photos.length ? (
          <PhotoCarousel
            photos={c.photos}
            source={photoUrl}
            index={active}
            onIndex={setActive}
          />
        ) : (
          <>
            {c.photos.slice(0, preload ? n : 1).map((photo, index) => (
              <Photo
                key={photo + index}
                src={photoUrl(photo)}
                alt=""
                loading={index ? "eager" : "lazy"}
                className={
                  index <= active && (!index || loaded.includes(photo))
                    ? "visible"
                    : ""
                }
                onLoad={
                  index
                    ? () => {
                        setLoaded((previous) => [...previous, photo]);
                        if (requested.current === index) setActive(index);
                      }
                    : undefined
                }
              />
            ))}
            {n > 1 && (
              <div className="card-dots">
                {c.photos.slice(0, n).map((_, k) => (
                  <i key={k} className={k === active ? "on" : ""} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
      <div className="card-body">
        <p className="card-name">{c.name}</p>
        {c.address.trim() && <p className="card-meta ellipsis">{c.address}</p>}
        {c.ageMin > 0 && c.ageMax > 0 ? (
          <p className="card-meta">{ageText(c.ageMin, c.ageMax)}</p>
        ) : c.ageMin || c.ageMax ? (
          <p className="card-meta">
            {c.ageMin ? "от " + c.ageMin : "до " + c.ageMax} лет
          </p>
        ) : null}
        {c.price > 0 && (
          <p className="card-price">
            от {rub(c.price)}
            <small>за занятие</small>
          </p>
        )}
      </div>
    </Link>
  );
}
