import { ApplicationsProvider } from "@/components/Applications";
import type { Metadata } from "next";
import localFont from "next/font/local";
import { AddressProvider } from "@/components/AddressProvider";
import "mmr-gl/dist/mmr-gl.css";
import "./globals.css";
import "./applications.css";
import "./skeleton.css";
import "./mobile.css";
import { asset } from "@/lib/base";

const body = localFont({
  src: [
    { path: "../fonts/FactorA-Regular.woff2", weight: "400", style: "normal" },
    { path: "../fonts/FactorA-Bold.woff2", weight: "700", style: "normal" },
    { path: "../fonts/FactorA-Extrabold.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-body",
  display: "swap",
});
const display = localFont({
  src: [{ path: "../fonts/OceanicGroteskCondensed-Extrabold.woff2", weight: "800", style: "normal" }],
  variable: "--font-display",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Кружки и секции рядом с домом — Учи.ру", template: "%s — Учи.ру" },
  icons: { icon: asset("/icons/map-favicon.svg") },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${body.variable} ${display.variable}`}>
      <body>
        <AddressProvider>
          <ApplicationsProvider>{children}</ApplicationsProvider>
        </AddressProvider>
      </body>
    </html>
  );
}
