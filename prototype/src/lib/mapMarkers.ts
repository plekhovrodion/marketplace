import Supercluster from "supercluster";
import type { Marker } from "mmr-gl";
import type { MapPoint } from "./catalog";
import type { Coordinates, loadVK, VKMap } from "./vkMap";

export const FULL_ZOOM = 18;
type VK = Awaited<ReturnType<typeof loadVK>>;
type Item = { point: MapPoint };

export function addMarker(vk: VK, map: VKMap, position: Coordinates, content: HTMLElement, z = 0, pin = false) {
  // The SDK translates the wrapper. The inner element owns the appearance animation.
  const element = document.createElement("div");
  element.style.pointerEvents = "none";
  element.style.zIndex = String(z);
  element.append(content);
  return new vk.Marker({ element, anchor: pin ? "bottom" : "center" }).setLngLat(position).addTo(map);
}

export function mapMarkers(vk: VK, map: VKMap, pin: boolean,
  render: (points: MapPoint[], count: number) => HTMLElement) {
  const index = new Supercluster<Item, Record<never, never>>({ radius: 140, maxZoom: FULL_ZOOM - 1 });
  const markers = new Map<string, Marker>();
  let loaded = false;
  let selected: string | undefined;
  function highlight(marker: Marker, active: boolean) {
    const wrapper = marker.getElement();
    wrapper.style.zIndex = active ? "10" : "0";
    wrapper.firstElementChild?.classList.toggle("pin-active", active);
  }
  const clear = () => {
    markers.forEach(marker => marker.remove());
    markers.clear();
  };
  const update = () => {
    if (!loaded) return;
    const container = map.getContainer();
    const sw = map.unproject([-100, container.clientHeight + 100]);
    const ne = map.unproject([container.clientWidth + 100, -100]);
    const visible = new Set<string>();
    for (const feature of index.getClusters([sw.lng, sw.lat, ne.lng, ne.lat], Math.floor(map.getZoom()))) {
      const props = feature.properties;
      const cluster = "cluster_id" in props;
      const key = cluster ? "c" + props.cluster_id : "p" + props.point[0];
      visible.add(key);
      if (markers.has(key)) continue;
      const points = cluster ? index.getLeaves(props.cluster_id, 12).map(f => f.properties.point) : [props.point];
      const el = render(points, cluster ? props.point_count : 1);
      if (cluster) el.dataset.cluster = String(props.cluster_id);
      const [lng, lat] = feature.geometry.coordinates;
      const marker = addMarker(vk, map, [lng, lat], el, 0, pin);
      markers.set(key, marker);
      if (key === selected) highlight(marker, true);
    }
    for (const [key, marker] of markers) {
      if (!visible.has(key)) {
        marker.remove();
        markers.delete(key);
      }
    }
  };
  map.on("move", update);
  return {
    load(items: { p: MapPoint; lng: number; lat: number }[]) {
      clear();
      index.load(items.map(({ p, lng, lat }) => ({
        type: "Feature", properties: { point: p }, geometry: { type: "Point", coordinates: [lng, lat] },
      })));
      loaded = true;
      update();
    },
    select(id?: string | null) {
      const next = !pin && id != null ? "p" + id : undefined;
      if (next === selected) return;
      const previous = selected && markers.get(selected);
      if (previous) highlight(previous, false);
      selected = next;
      const current = selected && markers.get(selected);
      if (current) highlight(current, true);
    },
    expand(id: number) {
      const points = index.getLeaves(id, Infinity);
      const x = points.map(f => f.geometry.coordinates[0]);
      const y = points.map(f => f.geometry.coordinates[1]);
      const center: Coordinates = [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...y) + Math.max(...y)) / 2];
      const zoom = Math.min(FULL_ZOOM, Math.max(map.getZoom() + 2, index.getClusterExpansionZoom(id)));
      map.easeTo({ center, zoom, duration: 450 });
    },
    destroy() {
      map.off("move", update);
      clear();
    },
  };
}
