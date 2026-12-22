import type { Metadata } from "next";
import localFont from "next/font/local";
import { AddressProvider } from "@/components/AddressProvider";
import "mmr-gl/dist/mmr-gl.css";
import "./globals.css";
import "./skeleton.css";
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
          {children}
          <div className="small-screen" role="alert">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset("/ill/binoculars.svg")} alt="" width={128} height={96} />
            <b>Сделайте окно пошире</b>
            Пока сайт работает на экранах от 1024 px — откройте его на компьютере или растяните окно браузера
          </div>
        </AddressProvider>
      </body>
    </html>
  );
}
