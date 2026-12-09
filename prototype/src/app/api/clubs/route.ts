import { NextRequest, NextResponse } from "next/server";
import { filtersFromParams } from "@/lib/catalog";
import { search } from "@/lib/data";

/** Список кружков по фильтрам + все точки для карты. */
export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const offset = Math.max(0, Number(p.get("offset")) || 0);
  const withPoints = p.get("points") !== "0";
  const r = search(filtersFromParams(p), offset, 24);
  return NextResponse.json(withPoints ? r : { total: r.total, items: r.items });
}
