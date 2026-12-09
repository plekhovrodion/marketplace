import { NextRequest, NextResponse } from "next/server";
import { getClub, toItem } from "@/lib/data";

/** Один кружок для карточки на карте. */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const c = getClub(p.get("id") ?? "");
  const lat = Number(p.get("lat"));
  const lng = Number(p.get("lng"));
  const from = p.get("lat") && Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
  return NextResponse.json({ item: c ? toItem(c, from) : null });
}
