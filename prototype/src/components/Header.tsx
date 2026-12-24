"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "./Button";
import { asset } from "@/lib/base";

export function Header({ hint, back, onBack }: { hint?: "home" | "map" | "club"; back?: string; onBack?: () => void }) {
  return (
    <header className={`header${back ? " compact-header" : ""}${hint === "home" ? " header-on-purple" : ""}`}>
      {back && <PageBack fallback={back} onClick={onBack} />}
      <Link href="/" className="logo" aria-label="Учи.ру — на главную">
        <img src={asset("/logo.svg")} alt="Учи.ру" />
      </Link>
    </header>
  );
}

// Anchor changes, filter updates and different trailing slashes stay on the same page.
function pageKey(url: URL) {
  const path = url.pathname.replace(/\/+$/, "");
  const id = url.searchParams.get("id");
  const query = url.searchParams.get("query");
  return JSON.stringify([path, id, query]);
}

export function PageBack({ fallback = "/", onClick }: { fallback?: string; onClick?: () => void }) {
  const router = useRouter();
  const back = () => {
    if (onClick) return onClick();
    const navigation = window.navigation;
    if (navigation?.currentEntry) {
      const currentIndex = navigation.currentEntry.index;
      const currentUrl = new URL(window.location.href);
      const previousPage = [...navigation.entries()].reverse().find(entry => {
        if (entry.index >= currentIndex || !entry.url) return false;
        const url = new URL(entry.url);
        return url.origin === currentUrl.origin && pageKey(url) !== pageKey(currentUrl);
      });
      if (previousPage) {
        window.history.go(previousPage.index - currentIndex);
      } else {
        router.push(fallback);
      }
      return;
    }
    const referrer = document.referrer;
    if (window.history.length > 1 && (!referrer || new URL(referrer).origin === window.location.origin)) {
      // Older WebKit has no Navigation API. Skip in-page history entries there too.
      const current = pageKey(new URL(location.href));
      const skipAnchor = () => {
        if (pageKey(new URL(location.href)) !== current) return;
        window.addEventListener("popstate", skipAnchor, { once: true, signal: controller.signal });
        router.back();
      };
      const controller = new AbortController();
      window.setTimeout(() => controller.abort(), 1500);
      window.addEventListener("popstate", skipAnchor, { once: true, signal: controller.signal });
      router.back();
    } else {
      router.push(fallback);
    }
  };
  return (
    <Button variant="plain" className="page-back" onClick={back}>
      <img src={asset("/icons/back.svg")} alt="" width={24} height={24} />
      <span>Назад</span>
    </Button>
  );
}
