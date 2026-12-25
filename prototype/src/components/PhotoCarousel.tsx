"use client";

import { useLayoutEffect, useRef } from "react";
import { Photo } from "./Photo";

// A native scroll track keeps momentum and leaves vertical gestures to the page.
export function PhotoCarousel({
  photos,
  source,
  index,
  onIndex,
  alt = "",
}: {
  photos: string[];
  source: (photo: string) => string;
  index: number;
  onIndex: (i: number) => void;
  alt?: string;
}) {
  const track = useRef<HTMLSpanElement>(null);
  const last = useRef(-1);
  const start = useRef(0);
  const dragged = useRef(false);
  useLayoutEffect(() => {
    const el = track.current!;
    if (index !== last.current) {
      last.current = index;
      el.scrollLeft = index * el.clientWidth;
    }
  }, [index]);
  useLayoutEffect(() => {
    const el = track.current!;
    const observer = new ResizeObserver(() => {
      el.scrollLeft = last.current * el.clientWidth;
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <span
      className="photo-carousel"
      onPointerDown={() => {
        dragged.current = false;
      }}
      onTouchStart={(e) => {
        start.current = e.touches[0].clientX;
        dragged.current = false;
      }}
      onTouchMove={(e) => {
        if (Math.abs(e.touches[0].clientX - start.current) > 8)
          dragged.current = true;
      }}
      onClickCapture={(e) => {
        if (dragged.current && e.detail) {
          e.preventDefault();
          e.stopPropagation();
        }
        dragged.current = false;
      }}
    >
      <span
        className="photo-track"
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget;
          if (!el.clientWidth) return;
          const next = Math.max(
            0,
            Math.min(
              photos.length - 1,
              Math.round(el.scrollLeft / el.clientWidth),
            ),
          );
          if (next !== last.current) {
            last.current = next;
            onIndex(next);
          }
        }}
      >
        {photos.map((photo, i) => (
          <Photo
            key={i}
            src={source(photo)}
            alt={i === index ? alt : ""}
            loading="lazy"
            draggable={false}
          />
        ))}
      </span>
      {photos.length > 1 && (
        <span className="photo-dots" aria-hidden="true">
          {photos.map((_, i) => (
            <i key={i} className={index === i ? "on" : ""} />
          ))}
        </span>
      )}
    </span>
  );
}
