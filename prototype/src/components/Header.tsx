"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "./Button";
import { asset } from "@/lib/base";

export function Header({ hint }: { hint?: "home" | "map" | "club" }) {
  return (
    <header className={`header${hint === "home" ? " header-on-purple" : ""}`}>
      <Link href="/" className="logo" aria-label="Учи.ру — на главную">
        <img src={asset("/logo.svg")} alt="Учи.ру" />
      </Link>
    </header>
  );
}

export function PageBack({ fallback = "/", onClick }: { fallback?: string; onClick?: () => void }) {
  const router = useRouter();
  const back = () => {
    if (onClick) return onClick();
    const referrer = document.referrer;
    if (window.history.length > 1 && (!referrer || new URL(referrer).origin === window.location.origin)) {
      router.back();
    } else {
      router.push(fallback);
    }
  };
  return (
    <Button variant="plain" className="page-back" onClick={back}>
      <img src={asset("/club/back.svg")} alt="" width={24} height={24} />
      Назад
    </Button>
  );
}
