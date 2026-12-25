"use client";

import { ResponsiveDialog } from "@/components/ResponsiveDialog";
import { apiFetch } from "@/lib/api";
import { Button, CloseButton } from "./Button";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

export type Address = { lat: number; lng: number; label: string };
type Ctx = {
  address: Address | null;
  /** true после чтения localStorage — до этого адрес ещё неизвестен */
  ready: boolean;
  setAddress: (a: Address | null) => void;
  modalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
  showLocationError: () => void;
  /** При автоматическом запросе геопозиции уведомление можно отключить. */
  locate: (showError?: boolean, onPosition?: (point: Pick<Address,"lat"|"lng">) => void) => void;
};

const AddressCtx = createContext<Ctx | null>(null);
const STORAGE_KEY = "proto.address";
/** подпись, пока адрес по координатам не найден */
export const MY_PLACE = "Моё местоположение";

export function AddressProvider({ children }: { children: ReactNode }) {
  const [address, setAddressState] = useState<Address | null>(null);
  const [ready, setReady] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const locationError = useRef<HTMLDialogElement>(null);
  const showLocationError = useCallback(() => locationError.current?.showModal(), []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const a = JSON.parse(raw) as Address;
        if (Number.isFinite(a.lat) && Number.isFinite(a.lng) && typeof a.label === "string") setAddressState(a);
      }
    } catch {
      /* битое значение — игнорируем */
    }
    setReady(true);
  }, []);

  const setAddress = useCallback((a: Address | null) => {
    setAddressState(a);
    try {
      if (a) localStorage.setItem(STORAGE_KEY, JSON.stringify(a));
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* приватный режим — адрес живёт только до перезагрузки */
    }
  }, []);

  // адрес из геопозиции, для которого не нашли подпись (например, 2ГИС не ответил), — пробуем подписать снова
  useEffect(() => {
    if (!address || address.label !== MY_PLACE) return;
    let off = false;
    apiFetch(`/api/geocode?lat=${address.lat}&lng=${address.lng}`)
      .then((r) => r.json())
      .then((j: { label: string | null }) => !off && j.label && setAddress({ ...address, label: j.label }))
      .catch(() => {});
    return () => {
      off = true;
    };
  }, [address, setAddress]);

  const locate = useCallback(
    (showError = true, onPosition?: (point: Pick<Address,"lat"|"lng">) => void) => {
      const fail = () => {
        if (showError) showLocationError();
      };
      if (!navigator.geolocation) return fail();
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          onPosition?.({ lat, lng });
          let label: string | null = null;
          try {
            label = ((await (await apiFetch(`/api/geocode?lat=${lat}&lng=${lng}`)).json()) as { label: string | null }).label;
          } catch {
            /* без подписи тоже можно — подпишем позже */
          }
          setAddress({ lat, lng, label: label ?? MY_PLACE });
        },
        fail,
        { timeout: 10000, maximumAge: 60000 },
      );
    },
    [setAddress, showLocationError],
  );

  const value = useMemo<Ctx>(
    () => ({
      address,
      ready,
      setAddress,
      modalOpen,
      openModal: () => setModalOpen(true),
      closeModal: () => setModalOpen(false),
      showLocationError,
      locate,
    }),
    [address, ready, setAddress, modalOpen, showLocationError, locate],
  );
  return (
    <AddressCtx.Provider value={value}>
      {children}
      <ResponsiveDialog ref={locationError} className="location-error" role="alertdialog" aria-labelledby="location-error-title">
        <CloseButton />
        <h2 id="location-error-title" className="h3">Не удалось определить местоположение</h2>
        <form method="dialog">
          <Button type="submit" block>Хорошо</Button>
        </form>
      </ResponsiveDialog>
    </AddressCtx.Provider>
  );
}

export function useAddress(): Ctx {
  const c = useContext(AddressCtx);
  if (!c) throw new Error("useAddress вне AddressProvider");
  return c;
}
