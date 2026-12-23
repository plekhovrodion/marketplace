"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { createPortal } from "react-dom";
import { clubHref, doneHref } from "@/lib/base";
import type { Booking, BookingClub } from "./Booking";
import { Button, CloseButton } from "./Button";
import { dismiss } from "./dismiss";
import { ICheck } from "./icons";

type Application = Pick<
  Booking,
  "clubId" | "kind" | "date" | "part" | "at" | "channel"
> & { name: string; address: string; slug: string };
type History = Map<string, Application>;
const Context = createContext<{
  items: History | null;
  setSlot: (node: HTMLDivElement | null) => void;
  save: (club: BookingClub, booking: Booking) => void;
} | null>(null);
export const useApplications = () => useContext(Context)!;
const prefix = "proto.booking.";

function read(storage: Storage, items: History) {
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (!key?.startsWith(prefix)) continue;
    try {
      const item = JSON.parse(storage.getItem(key) ?? "null");
      if (
        !item ||
        typeof item.clubId !== "string" ||
        key !== prefix + item.clubId ||
        !Number.isFinite(item.at) ||
        !["lead", "trial"].includes(item.kind)
      )
        continue;
      if (
        ["slug", "name", "address", "date", "part", "channel"].some(
          (field) => item[field] != null && typeof item[field] !== "string",
        )
      )
        continue;
      if ((items.get(item.clubId)?.at ?? 0) < item.at)
        items.set(item.clubId, item);
    } catch {
      /* Ignore an unreadable entry without losing the rest of the history. */
    }
  }
}

function persist(item: Application) {
  const key = prefix + item.clubId;
  try {
    localStorage.setItem(key, JSON.stringify(item));
  } catch {
    try {
      sessionStorage.setItem(key, JSON.stringify(item));
    } catch {
      /* Keep in memory. */
    }
  }
}

export function ApplicationsProvider({ children }: { children: ReactNode }) {
  const path = usePathname()!;
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const [items, setItems] = useState<History | null>(null);
  useEffect(() => {
    let current = true;
    async function refresh() {
      const next: History = new Map();
      try {
        read(localStorage, next);
      } catch {
        /* Storage may be blocked. */
      }
      try {
        read(sessionStorage, next);
      } catch {
        /* Storage may be blocked. */
      }
      // Previous builds kept bookings only in the current tab, without club details.
      const legacy = [...next.values()].filter((item) => !item.slug);
      if (legacy.length) {
        const data = await import("@/lib/api")
          .then((api) => api.loadData())
          .catch(() => null);
        const local = legacy.some((row) => row.clubId.startsWith("local-"))
          ? await import("@/lib/publications")
              .then((api) => api.publications())
              .catch(() => null)
          : null;
        if (!current) return;
        for (const { clubId, at, kind, date, part, channel } of legacy) {
          const club =
            data?.getClub(clubId) ?? local?.local.find((c) => c.id === clubId);
          if (!club) continue;
          const item = {
            clubId,
            at,
            kind,
            date,
            part,
            channel,
            name: club.name,
            address: club.address,
            slug: club.slug,
          };
          next.set(clubId, item);
          persist(item);
        }
      }
      if (current) setItems(next);
    }
    const change = (e: StorageEvent) => {
      if (!e.key || e.key.startsWith(prefix)) void refresh();
    };
    void refresh();
    window.addEventListener("storage", change);
    window.addEventListener("pageshow", refresh);
    return () => {
      current = false;
      window.removeEventListener("storage", change);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);
  function save(
    { name, address, slug }: BookingClub,
    { clubId, kind, date, part, at, channel }: Booking,
  ) {
    const item = { clubId, name, address, slug, kind, date, part, at, channel };
    persist(item);
    setItems((prev) => new Map(prev).set(clubId, item));
  }
  return (
    <Context.Provider value={{ items, save, setSlot }}>
      {children}
      {!!items?.size && !path.startsWith("/admin") && (
        <HistoryButton key={path} items={items} slot={slot} />
      )}
    </Context.Provider>
  );
}

export function SentLabel({ clubId }: { clubId: string }) {
  const { items } = useApplications();
  if (!items?.has(clubId)) return null;
  return (
    <span
      className="sent-label"
      role="img"
      aria-label="Заявка отправлена"
      title="Заявка отправлена"
    >
      <ICheck size={22} />
    </span>
  );
}

export function HistorySlot() {
  const { setSlot } = useApplications();
  return <div ref={setSlot} className="history-slot" />;
}

function HistoryButton({
  items,
  slot,
}: {
  items: History;
  slot: HTMLDivElement | null;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) ref.current?.showModal();
  }, [open]);
  const close = () => dismiss(ref.current);
  const trigger = (
    <Button
      className="history-trigger"
      aria-label={`Мои заявки (${items.size})`}
      aria-haspopup="dialog"
      onClick={() => setOpen(true)}
    >
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="4" y="3" width="16" height="18" rx="4" />
        <path d="m8 12 3 3 5-6" />
      </svg>
      Мои заявки <span>{items.size}</span>
    </Button>
  );
  return (
    <>
      {slot ? createPortal(trigger, slot) : trigger}
      {open && (
        <dialog
          className="history-dialog"
          ref={ref}
          aria-labelledby="history-title"
          onClose={() => setOpen(false)}
          onCancel={(e) => {
            e.preventDefault();
            close();
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <div>
            <header>
              <h2 className="h2" id="history-title">
                Мои заявки
              </h2>
              <CloseButton onClick={close} />
            </header>
            <ul>
              {[...items.values()]
                .sort((a, b) => b.at - a.at)
                .map((item) => (
                  <li key={item.clubId}>
                    <Link
                      className="history-name"
                      href={
                        item.slug ? clubHref(item.slug) : doneHref(item.clubId)
                      }
                      onClick={close}
                    >
                      {item.name || "Открыть заявку"}{" "}
                      <span aria-hidden="true">›</span>
                    </Link>
                    <time className="muted">
                      {new Date(item.at).toLocaleString("ru-RU", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </time>
                  </li>
                ))}
            </ul>
          </div>
        </dialog>
      )}
    </>
  );
}
