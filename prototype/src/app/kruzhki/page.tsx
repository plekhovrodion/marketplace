import { PageLoading } from "@/components/PageStates";
import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogFromUrl } from "@/components/CatalogFromUrl";

export const metadata: Metadata = { title: "Кружки и секции в Москве на карте" };

export default function CatalogPage() {
  return (
    <Suspense fallback={<PageLoading hint="map" />}>
      <CatalogFromUrl />
    </Suspense>
  );
}
