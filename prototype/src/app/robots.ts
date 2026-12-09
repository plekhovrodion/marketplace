import type { MetadataRoute } from "next";
import { abs, INDEX } from "@/lib/base";

export const dynamic = "force-static";

// Боевой вариант: закрыты запись, переадресации со старых адресов и служебное.
// ИИ-краулеры не ограничены: кружкам выгодно, чтобы ассистенты их находили (решение можно пересмотреть).
// Внимание: поисковики читают robots.txt только в корне домена — на GitHub Pages (/marketplace/robots.txt) он не применяется.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      INDEX
        ? { userAgent: "*", allow: "/", disallow: ["/zapis/", "/kruzhki/", "/kruzhok/"] }
        : { userAgent: "*", disallow: "/" },
    ],
    sitemap: abs("/sitemap.xml"),
  };
}
