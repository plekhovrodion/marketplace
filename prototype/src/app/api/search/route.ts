import { NextRequest, NextResponse } from "next/server";
import { suggest } from "@/lib/data";

/** Подсказки строки поиска: направления и кружки. */
export async function GET(req: NextRequest) {
  return NextResponse.json(suggest(req.nextUrl.searchParams.get("q") ?? ""));
}
