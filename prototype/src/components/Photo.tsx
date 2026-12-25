"use client";

import { useState, type ComponentProps } from "react";

/** Preserve native lazy loading, gallery transitions and the image's dimensions. */
export function Photo({
  src,
  onLoad,
  onError,
  alt,
  ...props
}: ComponentProps<"img">) {
  const [failed, setFailed] = useState<typeof src>();
  const [settled, setSettled] = useState<typeof src>();
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...props}
      src={src}
      alt={src && failed === src ? "Фото недоступно" : alt}
      data-loading={src && settled !== src ? "" : undefined}
      onLoad={(event) => {
        setSettled(src);
        setFailed(undefined);
        onLoad?.(event);
      }}
      onError={(event) => {
        setSettled(src);
        setFailed(src);
        onError?.(event);
      }}
    />
  );
}
