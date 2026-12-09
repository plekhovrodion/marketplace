import { NextRequest, NextResponse } from "next/server";

/** Обратное геокодирование: координаты (из геолокации браузера) → подпись адреса. */
export async function GET(req: NextRequest) {
  const lat = Number(req.nextUrl.searchParams.get("lat"));
  const lng = Number(req.nextUrl.searchParams.get("lng"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return NextResponse.json({ label: null }, { status: 400 });

  const url = new URL("https://catalog.api.2gis.com/3.0/items/geocode");
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lng));
  url.searchParams.set("fields", "items.full_name,items.address_name");
  url.searchParams.set("key", process.env.DGIS_API_KEY ?? "");
  const res = await fetch(url, { signal: AbortSignal.timeout(5000) }).catch(() => null);
  if (!res?.ok) return NextResponse.json({ label: null });
  const json = (await res.json()) as { result?: { items?: { address_name?: string; full_name?: string; name?: string }[] } };
  const it = json.result?.items?.[0];
  return NextResponse.json({ label: it?.address_name ?? it?.full_name ?? it?.name ?? null });
}
