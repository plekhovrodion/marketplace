const P = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

export const IClose = ({ size = 20 }: { size?: number }) => (
  <svg {...P} width={size} height={size}><path d="M5 5l14 14M19 5 5 19" /></svg>
);

export const ILocation = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path fillRule="evenodd" d="M12 2a8 8 0 0 0-8 8c0 5.4 6.6 11.1 7.4 11.8a1 1 0 0 0 1.2 0C13.4 21.1 20 15.4 20 10a8 8 0 0 0-8-8Zm0 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />
  </svg>
);

export const IWalk = () => (
  <svg {...P}><circle cx="13" cy="4" r="2" /><path d="M10 21l2-6 3 3v3M8 12l2-4 3 1 2 3 3 1M10 8l-1 5" /></svg>
);
export const ICar = () => (
  <svg {...P}><path d="M5 17h14v-5l-2-5H7l-2 5zM5 12h14" /><circle cx="8" cy="17" r="1.5" /><circle cx="16" cy="17" r="1.5" /></svg>
);
export const ICheck = ({ size = 18 }: { size?: number }) => (
  <svg {...P} width={size} height={size}><circle cx="12" cy="12" r="10" fill="currentColor" stroke="none" /><path d="M7.5 12.5l3 3 6-6.5" stroke="#fff" /></svg>
);
export const ISearch = () => (
  <svg {...P} width={22} height={22}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
);
export const ILocate = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M21 3 3 10.5l7.5 3L13.5 21z" /></svg>
);
export const IExpand = () => (
  <svg {...P}><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" /></svg>
);
export const IFilter = () => (
  <svg {...P} width={16} height={16}><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></svg>
);
export const IDown = () => (
  <svg {...P} width={14} height={14}><path d="M6 9l6 6 6-6" /></svg>
);
export const IChevron = ({ dir = "right" }: { dir?: "left" | "right" }) => (
  <svg {...P}><path d={dir === "right" ? "M9 6l6 6-6 6" : "M15 6l-6 6 6 6"} /></svg>
);
export const IVk = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12.8 17.5c-5.6 0-8.8-3.9-9-10.3h2.8c.1 4.7 2.2 6.7 3.8 7.1V7.2h2.7v4.1c1.6-.2 3.3-2 3.8-4.1h2.6c-.4 2.5-2.3 4.3-3.6 5.1 1.3.6 3.4 2.2 4.2 5.2h-2.9c-.6-2-2.2-3.5-4.2-3.7v3.7z" /></svg>
);
export const ITg = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M21.5 4.3L2.9 11.5c-1.3.5-1.2 1.2-.2 1.5l4.8 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.4-1.6zM8.9 14.2l9.4-5.9c.5-.3.8-.1.4.2l-7.9 7.2-.3 3.3z" /></svg>
);
export const IWa = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2.5a9.5 9.5 0 00-8.2 14.3L2.5 21.5l4.8-1.3A9.5 9.5 0 1012 2.5zm0 17.3c-1.5 0-2.9-.4-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3a7.8 7.8 0 116.7 3.6zm4.3-5.8c-.2-.1-1.4-.7-1.6-.8s-.4-.1-.5.1-.6.8-.8.9-.3.2-.5.1a6.4 6.4 0 01-3.2-2.8c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.7-1.7c-.2-.4-.4-.4-.5-.4h-.5a.9.9 0 00-.6.3 2.7 2.7 0 00-.8 2c0 1.2.9 2.3 1 2.5s1.7 2.6 4.1 3.7c1.5.6 2.1.7 2.9.6.5-.1 1.4-.6 1.6-1.1s.2-1 .1-1.1-.2-.2-.5-.3z" /></svg>
);
export const IPhone = () => (
  <svg {...P}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2" /></svg>
);
export const IGlobe = () => (
  <svg {...P}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18" /></svg>
);

export const ISidebar = ({ collapsed = false }: { collapsed?: boolean }) => (
  <svg {...P}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16" /><path d={collapsed ? "m13 9 3 3-3 3" : "m16 9-3 3 3 3"} /></svg>
);
