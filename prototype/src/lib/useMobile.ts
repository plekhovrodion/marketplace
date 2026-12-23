"use client";

import { useEffect, useState } from "react";

export const MOBILE_QUERY = "(max-width: 767px)";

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
