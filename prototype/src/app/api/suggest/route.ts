import { NextRequest, NextResponse } from "next/server";
import { CITY } from "@/lib/catalog";

type Raw = { id: string; full_name?: string; address_name?: string; name?: string; point?: { lat: number; lon: number }; type: string };
type Item = { id: string; title: string; subtitle: string; lat: number; lng: number };

const cache = new Map<string, { at: number; items: Item[] }>();

/** Подсказки адреса 2ГИС (только Москва). Ключ остаётся на сервере. */
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 120);
  if (q.length < 3) return NextResponse.json({ items: [] });
  const key = q.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < 300_000) return NextResponse.json({ items: hit.items });

  const url = new URL("https://catalog.api.2gis.com/3.0/suggests");
  url.searchParams.set("q", /москв/i.test(q) ? q : `Москва ${q}`);
  url.searchParams.set("type", "building,street");
  url.searchParams.set("fields", "items.point,items.full_name,items.address_name");
  url.searchParams.set("suggest_type", "address");
  url.searchParams.set("locale", "ru_RU");
  url.searchParams.set("location", `${CITY.lng},${CITY.lat}`);
  url.searchParams.set("key", process.env.DGIS_API_KEY ?? "");

  let res = await fetch(url, { signal: AbortSignal.timeout(5000) }).catch(() => null);
  if (!res?.ok && res?.status !== 404) {
    await new Promise((r) => setTimeout(r, 400));
    res = await fetch(url, { signal: AbortSignal.timeout(5000) }).catch(() => null);
  }
  if (res?.status === 404) return NextResponse.json({ items: [] });
  if (!res?.ok) return NextResponse.json({ items: [] }, { status: 502 });
  const json = (await res.json()) as { result?: { items?: Raw[] } };
  const items: Item[] = (json.result?.items ?? [])
    .filter((i) => i.point && (i.type !== "building" || /\d/.test(i.address_name ?? "")))
    .map((i) => ({
      id: i.id,
      title: i.address_name ?? i.name ?? i.full_name ?? "",
      subtitle: i.address_name ? `${(i.full_name ?? "").split(",")[0]}, ${i.address_name}` : (i.full_name ?? ""),
      lat: i.point!.lat,
      lng: i.point!.lon,
    }))
    .slice(0, 7);
  if (cache.size > 500) cache.clear();
  cache.set(key, { at: Date.now(), items });
  return NextResponse.json({ items });
}
