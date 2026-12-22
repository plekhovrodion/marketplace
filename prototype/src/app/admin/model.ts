import { publicContacts } from "./editor/presentation";
import { asset } from "@/lib/base";

export const media = (file: string) => asset("/admin/" + file);
export const draft = (id: string) => ({
  team: [] as Entry[],
  services: [] as Entry[],
  lessons: [] as Entry[],
  id,
  name: "",
  address: "",
  point: null as { lat: number; lng: number; catalogId?: string } | null,
  capacity: "",
  status: "Черновик",
  cover: "",
  photos: [] as string[],
  hours: "",
  keywords: [] as string[],
  directions: [] as string[],
  directionRequests: [] as string[],
  minAge: "",
  maxAge: "",
  audience: "",
  format: "",
  location: "",
  price: "",
  trial: "",
  trialPrice: "",
  offer: "",
  offers: [] as string[],
  description: "",
  contacts: [] as { kind: string; value: string }[],
});
export type Club = ReturnType<typeof draft>;

const examples = [
  ["Гоголевский бул., 14", "Русская шахматная школа", "Опубликовано"],
  [
    "Братеевская ул., 25, корп. 2",
    "Детская школа искусств № 10",
    "Опубликовано",
  ],
  ["Кировоградская ул., 36", "Акваклуб Nemo", "Черновик"],
  ["просп. Мира, 119, стр. 34", "КулибинПро", "Черновик"],
  ["ул. Рокотова, 10, корп. 2", "IQ007", "Опубликовано"],
  ["М. Олений пер., 23, стр. 1А", "Спартак Юниор", "Опубликовано"],
  ["ул. Маршала Катукова, 8", "Культурный центр Строгино", "Опубликовано"],
  ["Кантемировская ул., 29 к2", "Робот и Я", "Опубликовано"],
  ["4-я Магистральная, 5с1", "Кибер Класс", "Опубликовано"],
];
export const demo = examples.map(([address, name, status], index) => ({
  ...draft(String(index)),
  address,
  name,
  status,
  cover: media("club-" + index + ".webp"),
}));

// Each account has its own database. Only modified examples and new drafts are stored.
export const publicationId = (empty: boolean, id: string, owner = "") =>
  owner ? "local-owner-" + id : "local-" + (empty ? "empty-" : "demo-") + id;
// Published demo branches already have permanent pages in the catalog.
export const demoSlugs: Record<string, string> = {
  "0": "russkaya-shakhmatnaya-shkola",
  "1": "detskaya-shkola-iskusstv-10-brateevskaya-25-2",
  "4": "iq007-rokotova-10-2",
  "5": "spartak-yunior-malyy-oleniy-23-1a",
  "6": "kulturnyy-tsentr-strogino-marshala-katukova-8",
  "7": "robot-i-ya",
  "8": "kiber-klass-4-ya-magistralnaya-5",
};
export type RecordData = {
  id: string;
  club: Club | null;
  updated: number;
  ownerSnapshot?: boolean;
  live?: Club;
};

// Older databases kept even approved versions in the review field.
export function readRecord({
  id,
  updated,
  club,
  live,
  ownerSnapshot,
  review,
}: RecordData & { review?: Club }): RecordData {
  if (review?.point) {
    const valid = review.contacts.every(
      (contact) =>
        !contact.value.trim() ||
        (contact.kind === "Номер телефона"
          ? contact.value.replace(/\D/g, "").length === 11
          : publicContacts({ ...review, contacts: [contact] }).length > 0),
    );
    if (valid) live = { ...review, status: "Опубликовано" };
    if (club?.status === "На проверке")
      club = valid ? live! : { ...club, status: "Черновик" };
  }
  if (club && club.status !== "Опубликовано" && club.status !== "Черновик")
    club = { ...club, status: "Черновик" };
  return {
    id,
    updated,
    club,
    live,
    ...(ownerSnapshot ? { ownerSnapshot } : {}),
  };
}

export async function records(empty: boolean) {
  const rows: RecordData[] = await transaction(empty, "readonly", (store) =>
    store.getAll(),
  );
  return rows.map(readRecord);
}
export function watchPublications(refresh: () => void) {
  const channel =
    typeof BroadcastChannel !== "undefined"
      ? new BroadcastChannel("club-publications")
      : null;
  channel?.addEventListener("message", refresh);
  window.addEventListener("club-publications", refresh);
  window.addEventListener("pageshow", refresh);
  return () => {
    channel?.close();
    window.removeEventListener("club-publications", refresh);
    window.removeEventListener("pageshow", refresh);
  };
}

function transaction<T>(
  empty: boolean,
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
) {
  return new Promise<T>((resolve, reject) => {
    const open = indexedDB.open(empty ? "clubs-empty" : "clubs-demo", 1);
    open.onupgradeneeded = () =>
      open.result.createObjectStore("clubs", { keyPath: "id" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("clubs", mode);
      tx.onabort = () => reject(tx.error);
      try {
        const request = run(tx.objectStore("clubs"));
        tx.oncomplete = () => resolve(request.result);
      } catch (error) {
        reject(error);
      }
      db.close();
    };
  });
}

async function ownerRecords(
  owner: string,
  change?: { id: string; club: Club | null; submit: boolean },
) {
  const response = await fetch(asset("/api/owner-clubs"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ owner, change }),
  });
  if (!response.ok) throw new Error("Не удалось обновить данные кабинета");
  return (await response.json()) as Club[];
}

export async function clubs(empty: boolean, owner = "") {
  if (owner) return ownerRecords(owner);
  const saved = (await records(empty)).filter((row) => !row.ownerSnapshot);
  const changed = new Set(saved.map((row) => row.id));
  return [
    ...saved
      .sort((a, b) => b.updated - a.updated)
      .flatMap((row) => (row.club ? [row.club] : [])),
    ...(empty ? [] : demo.filter((c) => !changed.has(c.id))),
  ];
}
export async function save(
  empty: boolean,
  id: string,
  club: Club | null,
  submit = false,
  owner = "",
) {
  if (owner) {
    await ownerRecords(owner, { id, club, submit });
    // Keep the prototype's marketplace mirror local. Never cache owner drafts here.
    if (!submit && club) return;
  }
  await transaction(owner ? false : empty, "readwrite", (store) => {
    const key = owner ? "owner:" + id : id;
    const request = store.get(key);
    request.onsuccess = () => {
      const updated = Date.now();
      const live = submit
        ? club
        : club && request.result
          ? readRecord(request.result).live
          : undefined;
      const row: RecordData = {
        id: key,
        ownerSnapshot: !!owner,
        club: owner ? null : club,
        updated,
        live: live ?? undefined,
      };
      store.put(row);
    };
    return request;
  });
  if (submit || !club) {
    window.dispatchEvent(new Event("club-publications"));
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel("club-publications");
      channel.postMessage(id);
      channel.close();
    }
  }
}
export function listUrl(empty: boolean) {
  return "/admin/" + (empty ? "?empty=1" : "");
}
export function editUrl(empty: boolean, id: string) {
  return (
    "/admin/editor/?id=" + encodeURIComponent(id) + (empty ? "&empty=1" : "")
  );
}

export type Entry = { id: string; fields: Record<string, string> };
