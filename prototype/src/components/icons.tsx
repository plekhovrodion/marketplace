const P = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

export const IClose = ({ size = 20 }: { size?: number }) => (
  <svg {...P} width={size} height={size}><path d="M5 5l14 14M19 5 5 19" /></svg>
);

export const ILocation = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path fillRule="evenodd" d="M12 2a8 8 0 0 0-8 8c0 5.4 6.6 11.1 7.4 11.8a1 1 0 0 0 1.2 0C13.4 21.1 20 15.4 20 10a8 8 0 0 0-8-8Zm0 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />
  </svg>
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
export const IFilter = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M6.66504 4.17285C7.21702 4.17312 7.66491 4.62084 7.66504 5.17285V6.34863C8.6909 6.74923 9.41874 7.74444 9.41895 8.91211C9.41895 10.0799 8.69087 11.0748 7.66504 11.4756V18.8271C7.66478 19.379 7.21694 19.8269 6.66504 19.8271C6.11292 19.8271 5.6653 19.3792 5.66504 18.8271V11.4766C4.63858 11.0761 3.91016 10.0803 3.91016 8.91211C3.91036 7.74399 4.63855 6.74795 5.66504 6.34766V5.17285C5.66517 4.62068 6.11284 4.17285 6.66504 4.17285Z" fill="currentColor"/>
    <path d="M12.001 4.17285C12.5531 4.17285 13.0007 4.62079 13.001 5.17285V12.5225C14.0274 12.9229 14.7559 13.9197 14.7559 15.0879C14.7557 16.2558 14.0271 17.2509 13.001 17.6514V18.8271C13.0008 19.3793 12.5532 19.8271 12.001 19.8271C11.4488 19.8271 11.0011 19.3793 11.001 18.8271V17.6514C9.97494 17.2508 9.24727 16.2557 9.24707 15.0879C9.24707 13.9198 9.97463 12.923 11.001 12.5225V5.17285C11.0012 4.62083 11.4489 4.17292 12.001 4.17285Z" fill="currentColor"/>
    <path d="M17.3379 4.17285C17.89 4.17298 18.3378 4.62076 18.3379 5.17285V6.34863C19.3638 6.74922 20.0916 7.74442 20.0918 8.91211C20.0918 10.0799 19.3638 11.0749 18.3379 11.4756V18.8271C18.3376 19.3791 17.8899 19.827 17.3379 19.8271C16.7858 19.8271 16.3382 19.3792 16.3379 18.8271V11.4766C15.3115 11.0761 14.583 10.0803 14.583 8.91211C14.5832 7.74401 15.3114 6.74797 16.3379 6.34766V5.17285C16.338 4.62068 16.7857 4.17285 17.3379 4.17285Z" fill="currentColor"/>
  </svg>
);
export const IDown = () => (
  <svg {...P} width={14} height={14}><path d="M6 9l6 6 6-6" /></svg>
);
export const IChevron = ({ dir = "right" }: { dir?: "left" | "right" }) => (
  <svg {...P}><path d={dir === "right" ? "M9 6l6 6-6 6" : "M15 6l-6 6 6 6"} /></svg>
);
export const ITg = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M21.5 4.3L2.9 11.5c-1.3.5-1.2 1.2-.2 1.5l4.8 1.5 1.8 5.6c.2.6.4.8.9.8.4 0 .6-.2.9-.4l2.3-2.2 4.7 3.5c.9.5 1.5.2 1.7-.8l3.1-14.6c.3-1.3-.5-1.9-1.4-1.6zM8.9 14.2l9.4-5.9c.5-.3.8-.1.4.2l-7.9 7.2-.3 3.3z" /></svg>
);
export const IWa = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2.5a9.5 9.5 0 00-8.2 14.3L2.5 21.5l4.8-1.3A9.5 9.5 0 1012 2.5zm0 17.3c-1.5 0-2.9-.4-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3a7.8 7.8 0 116.7 3.6zm4.3-5.8c-.2-.1-1.4-.7-1.6-.8s-.4-.1-.5.1-.6.8-.8.9-.3.2-.5.1a6.4 6.4 0 01-3.2-2.8c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.7-1.7c-.2-.4-.4-.4-.5-.4h-.5a.9.9 0 00-.6.3 2.7 2.7 0 00-.8 2c0 1.2.9 2.3 1 2.5s1.7 2.6 4.1 3.7c1.5.6 2.1.7 2.9.6.5-.1 1.4-.6 1.6-1.1s.2-1 .1-1.1-.2-.2-.5-.3z" /></svg>
);

export const ISidebar = ({ collapsed = false }: { collapsed?: boolean }) => (
  <svg {...P}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16" /><path d={collapsed ? "m13 9 3 3-3 3" : "m16 9-3 3 3 3"} /></svg>
);
