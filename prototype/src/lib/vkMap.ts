import type { Map as VKMap } from "mmr-gl";

export type Coordinates = [number, number];
export type { VKMap };

const token = process.env.NEXT_PUBLIC_VK_MAPS_API_KEY;
const lightStyle = "mmr://api/styles/light_style.json";

export async function loadVK() {
  if (!token) throw new Error("Не задан NEXT_PUBLIC_VK_MAPS_API_KEY");
  const { default: vk } = await import("mmr-gl");
  vk.accessToken = token;
  return vk;
}

export function createMap(vk: Awaited<ReturnType<typeof loadVK>>,
  container: HTMLElement, center: Coordinates, zoom: number, interactive = true, scrollZoom = true) {
  const map = new vk.Map({
    container, center, zoom, interactive, style: lightStyle,
    scrollZoom: interactive && scrollZoom,
    dragRotate: false, pitchWithRotate: false, maxPitch: 0,
    renderWorldCopies: false,
  });
  map.touchZoomRotate.disableRotation();
  const observer = new ResizeObserver(() => map.resize());
  observer.observe(container);
  map.once("remove", () => observer.disconnect());
  return map;
}
