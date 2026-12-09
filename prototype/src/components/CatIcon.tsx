/** Линейные иконки направлений — для подсказок поиска и чипов «Популярные запросы». */
const P = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

const ICONS: Record<string, React.ReactNode> = {
  futbol: <><circle cx="12" cy="12" r="9" /><path d="M12 7l4 3-1.5 4.5h-5L8 10zM12 7V3M16 10l4-1M14.5 14.5l2.5 3.5M9.5 14.5L7 18M8 10l-4-1" /></>,
  "basketbol-voleybol": <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3v18M5.6 5.6c3.2 3.2 3.2 9.6 0 12.8M18.4 5.6c-3.2 3.2-3.2 9.6 0 12.8" /></>,
  tantsy: <><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></>,
  muzyka: <><path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" /></>,
  tvorchestvo: <><path d="M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.3A4.7 4.7 0 0 0 22 9.7C22 5.9 17.5 3 12 3z" /><circle cx="7.5" cy="10.5" r="1" /><circle cx="10.5" cy="7" r="1" /><circle cx="15" cy="7.5" r="1" /></>,
  risovanie: <><path d="M17 3l4 4L8 20H4v-4z" /><path d="M14 6l4 4" /></>,
  robototekhnika: <><rect x="4" y="8" width="16" height="12" rx="3" /><path d="M12 8V4M9 13h.01M15 13h.01M9 17h6M2 13v3M22 13v3" /></>,
  programmirovanie: <path d="M8 6l-6 6 6 6M16 6l6 6-6 6M14 4l-4 16" />,
  shakhmaty: <path d="M9 4h6M12 2v4M8 10c0-2 1.8-4 4-4s4 2 4 4c0 1.5-1 2.5-2 3l1 5H9l1-5c-1-.5-2-1.5-2-3zM6 22h12l-1-4H7z" />,
  sport: <><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" /></>,
  razvitie: <><path d="M4 10l8-6 8 6v10H4z" /><path d="M9 20v-6h6v6" /></>,
  dosug: <><path d="M5 3l14 9-14 9z" /></>,
  "inostrannye-yazyki": <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z" /></>,
  "intellektualnoe-razvitie": <><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.6.6 1 1.5 1 2.5h6c0-1 .4-1.9 1-2.5A6 6 0 0 0 12 3z" /></>,
  teatr: <><path d="M4 5h16v6a8 8 0 0 1-16 0z" /><path d="M9 10h.01M15 10h.01M9 14c1.7 1.3 4.3 1.3 6 0" /></>,
  plavanie: <><path d="M2 18c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5M2 14c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5" /><circle cx="16" cy="5" r="2" /><path d="M7 11l4-4 3 3" /></>,
  edinoborstva: <><path d="M6 14V8a2 2 0 0 1 4 0v-1a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v6a6 6 0 0 1-6 6h-0a6 6 0 0 1-6-6z" /></>,
  gimnastika: <><circle cx="12" cy="4" r="2" /><path d="M4 9l8 2 8-2M12 11v5l-4 6M12 16l4 6" /></>,
  tennis: <><circle cx="9" cy="9" r="6" /><path d="M13.5 13.5L21 21M5 5.5c2 1 3 3 3 5" /></>,
  khokkey: <><path d="M7 3l3 13c.3 1.2 1.3 2 2.5 2H20M3 21h6" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>,
  place: <><path d="M12 22s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z" /><circle cx="12" cy="10" r="2.5" /></>,
};

export function CatIcon({ slug, size = 20 }: { slug: string; size?: number }) {
  return (
    <svg {...P} width={size} height={size}>
      {ICONS[slug] ?? ICONS.search}
    </svg>
  );
}
