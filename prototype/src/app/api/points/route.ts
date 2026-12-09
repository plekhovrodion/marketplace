import { NextRequest, NextResponse } from "next/server";
import { nearPoints } from "@/lib/data";

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const lat = Number(p.get("lat"));
  const lng = Number(p.get("lng"));
  if (!p.get("lat") || !p.get("lng") || !Number.isFinite(lat) || !Number.isFinite(lng)) return NextResponse.json({ points: [] }, { status: 400 });
  return NextResponse.json({ points: nearPoints({ lat, lng }, 3) });
}
