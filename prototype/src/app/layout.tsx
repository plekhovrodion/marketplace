import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { AddressModal } from "@/components/AddressModal";
import { AddressProvider } from "@/components/AddressProvider";
import "./globals.css";
import { abs, asset } from "@/lib/base";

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

// По умолчанию — noindex: страница индексируется, только если сама это разрешила (lib/seo.ts → meta).
export const metadata: Metadata = {
  title: { default: "Кружки и секции рядом с домом — Учи.ру", template: "%s — Учи.ру" },
  robots: { index: false, follow: true },
  openGraph: { siteName: "Учи.ру — кружки и секции", locale: "ru_RU", type: "website", images: [{ url: abs("/og.jpg"), width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${body.variable} ${display.variable}`}>
      <body>
        <AddressProvider>
          {children}
          <AddressModal />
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
