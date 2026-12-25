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

export function PageBack({ fallback = "/", onClick }: { fallback?: string; onClick?: () => void }) {
  const router = useRouter();
  return (
    <Button variant="plain" className="page-back" onClick={() => onClick ? onClick() : router.push(fallback)}>
      <img src={asset("/icons/back.svg")} alt="" width={24} height={24} />
      <span>Назад</span>
    </Button>
  );
}
