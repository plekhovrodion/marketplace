"use client";

import Link from "next/link";
import { IChevron } from "./icons";
import { useAddress } from "./AddressProvider";
import { asset } from "@/lib/base";

/** Шапка: логотип и адрес. Без адреса — коралловая кнопка, с адресом — сиреневая плашка. */
export function Header({ onPurple = false }: { onPurple?: boolean }) {
  const { address, ready, openModal } = useAddress();
  return (
    <header className={`header${onPurple ? " header-on-purple" : ""}`}>
      <Link href="/" className="logo" aria-label="Учи.ру — на главную">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset("/logo.svg")} alt="Учи.ру" />
      </Link>
      {ready &&
        (address ? (
          <button type="button" className="btn btn-lav addr-chip" onClick={openModal} title="Изменить адрес">
            <span>{address.label}</span>
          </button>
        ) : (
          <button type="button" className="btn btn-coral" onClick={openModal}>
            Выбрать адрес
          </button>
        ))}
    </header>
  );
}

export function Crumbs({ items }: { items: { href?: string; label: string }[] }) {
  return (
    <nav className="crumbs" aria-label="Навигация">
      {items.map((it, i) => (
        <span key={i} style={{ display: "contents" }}>
          {i > 0 && <IChevron />}
          {it.href ? <Link href={it.href}>{it.label}</Link> : <span>{it.label}</span>}
        </span>
      ))}
    </nav>
  );
}
