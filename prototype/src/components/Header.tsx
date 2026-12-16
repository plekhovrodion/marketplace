"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { IChevron } from "./icons";
import { AddressButton, Button, CloseButton } from "./Button";
import { useAddress } from "./AddressProvider";
import { asset } from "@/lib/base";

type HintPage = "home" | "map" | "club";

function AddressPrompt({ page }: { page?: HintPage }) {
  const { openModal, modalOpen } = useAddress();
  const prompt = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const key = page === "home" ? "proto.addressHintDismissed.home" : undefined;

  const dismiss = useCallback(() => {
    setVisible(false);
    if (!key) return;
    try {
      sessionStorage.setItem(key, "1");
    } catch {
      // Если хранилище недоступно, закрываем до ухода со страницы.
    }
  }, [key]);

  useEffect(() => {
    if (!key) return;
    try {
      if (sessionStorage.getItem(key)) return;
    } catch {
      // Подсказка доступна и без хранилища.
    }
    setVisible(true);
  }, [key]);

  useEffect(() => {
    if (!visible) return;
    const outside = (e: Event) => {
      if (!prompt.current?.contains(e.target as Node)) dismiss();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [visible, dismiss]);

  const showHint = visible && !modalOpen;
  const enterAddress = () => {
    if (showHint) dismiss();
    openModal();
  };
  return (
    <div className="address-prompt" ref={prompt}>
      <AddressButton
        variant={page === "home" ? "white" : page ? "gray" : "primary"}
        aria-haspopup="dialog"
        aria-describedby={showHint ? "hint-description" : undefined}
        onClick={enterAddress}
      />
      {showHint && (
        <div className="address-hint" role="region" aria-labelledby="hint-title">
          <CloseButton label="Закрыть подсказку" onClick={dismiss} />
          <h2 id="hint-title" className="h3">{page === "club" ? "Как добраться?" : "Где искать кружки?"}</h2>
          <p id="hint-description">{page === "club"
            ? "Узнайте время в пути пешком и на машине"
            : "Укажите адрес, чтобы увидеть кружки рядом и узнать время в пути"}</p>
          <AddressButton block aria-haspopup="dialog" onClick={enterAddress} />
        </div>
      )}
    </div>
  );
}

export function Header({ hint }: { hint?: HintPage }) {
  const { address, ready, openModal } = useAddress();
  return (
    <header className={`header${hint === "home" ? " header-on-purple" : ""}`}>
      <Link href="/" className="logo" aria-label="Учи.ру — на главную">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={asset("/logo.svg")} alt="Учи.ру" />
      </Link>
      {ready && (address ? (
        <Button variant="lav" className="addr-chip" aria-haspopup="dialog" onClick={openModal} title="Изменить адрес">
          <span>{address.label}</span>
        </Button>
      ) : (
        <AddressPrompt key={hint} page={hint} />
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
