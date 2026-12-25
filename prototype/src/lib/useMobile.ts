"use client";

import { useEffect, useState } from "react";

export const MOBILE_QUERY = "((max-width: 767px) or ((pointer: coarse) and (max-width: 1023px) and (max-height: 540px)))";

/** true на телефоне. До монтирования — false (сервер рендерит десктоп, CSS уже подстраивает вёрстку). */
export function useMobile() {
  return useMediaQuery(MOBILE_QUERY);
}

export function useMediaQuery(query: string) {
  const [m, setM] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return m;
}

/** Use platform controls on phones and touchscreen tablets. */
export function useTouchControls() {
  return useMediaQuery("(pointer: coarse), (max-width: 767px)");
}
