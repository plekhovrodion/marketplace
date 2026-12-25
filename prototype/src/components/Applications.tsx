"use client";

import { ResponsiveDialog } from "@/components/ResponsiveDialog";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useMobile } from "@/lib/useMobile";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { createPortal } from "react-dom";
import { clubHref, doneHref } from "@/lib/base";
import type { Booking, BookingClub } from "./Booking";
import { Button, CloseButton } from "./Button";
import { useData } from "@/lib/api";
import { photoUrl } from "@/lib/catalog";
import { Photo } from "./Photo";
import { dismiss } from "./dismiss";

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
        Math.abs(item.at) > 8.64e15 ||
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
      {!!items?.size && ["/", "/catalog", "/kruzhki"].includes(path.replace(/\/+$/, "") || "/") && (
        <HistoryButton key={path} items={items} slot={slot} />
      )}
    </Context.Provider>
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
  const mobile = useMobile();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) ref.current?.showModal();
  }, [open]);
  const close = () => dismiss(ref.current);
  const trigger = (
    <Button
      variant="white"
      className="history-trigger"
      aria-label={`Мои заявки (${items.size})`}
      aria-haspopup="dialog"
      onClick={() => setOpen(true)}
    >
      <b>Мои заявки</b> <span>{items.size}</span>
    </Button>
  );
  return (
    <>
      {slot && !mobile ? createPortal(trigger, slot) : trigger}
      {open && (
        <ResponsiveDialog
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
            <HistoryList items={items} close={close} />
          </div>
        </ResponsiveDialog>
      )}
    </>
  );
}

const day = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" });
const time = new Intl.DateTimeFormat("ru-RU", {
  hour: "2-digit",
  minute: "2-digit",
});

function HistoryList({ items, close }: { items: History; close: () => void }) {
  const data = useData();
  return (
    <ul>
      {[...items.values()]
        .sort((a, b) => b.at - a.at)
        .map((item) => {
          const club = data?.getClub(item.clubId);
          const cover = club && data?.photosOf(club)[0];
          const name = item.name || club?.name || "Открыть заявку";
          const slug = item.slug || club?.slug;
          return (
            <li key={item.clubId}>
              <Link
                className="history-entry"
                href={slug ? clubHref(slug) : doneHref(item.clubId)}
                onClick={close}
              >
                <span className="history-photo" aria-hidden="true">
                  {name[0]}
                  {cover && (
                    <Photo
                      src={photoUrl(cover)}
                      alt=""
                      width={64}
                      height={64}
                      onError={(event) => {
                        event.currentTarget.hidden = true;
                      }}
                    />
                  )}
                </span>
                <span className="history-details">
                  <strong>{name}</strong>
                  <time
                    className="muted"
                    dateTime={new Date(item.at).toISOString()}
                  >
                    {day.format(item.at)} в {time.format(item.at)}
                  </time>
                </span>
              </Link>
            </li>
          );
        })}
    </ul>
  );
}
