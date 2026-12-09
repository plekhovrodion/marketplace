import { NextRequest, NextResponse } from "next/server";
import { toItem, topRated } from "@/lib/data";

/** «Высокий рейтинг» на главной — рядом с адресом, если он есть. */
export async function GET(req: NextRequest) {
  const lat = Number(req.nextUrl.searchParams.get("lat"));
  const lng = Number(req.nextUrl.searchParams.get("lng"));
  const from = Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 ? { lat, lng } : null;
  let list = topRated(from, 12);
  if (list.length < 8) list = topRated(null, 12);
  return NextResponse.json({ items: list.map((c) => toItem(c, from)) });
}
