"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type Address = { lat: number; lng: number; label: string };
type Ctx = {
  address: Address | null;
  /** true после чтения localStorage — до этого адрес ещё неизвестен */
  ready: boolean;
  setAddress: (a: Address | null) => void;
  modalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
};

const AddressCtx = createContext<Ctx | null>(null);
const STORAGE_KEY = "proto.address";

export function AddressProvider({ children }: { children: ReactNode }) {
  const [address, setAddressState] = useState<Address | null>(null);
  const [ready, setReady] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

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

  const value = useMemo<Ctx>(
    () => ({
      address,
      ready,
      setAddress,
      modalOpen,
      openModal: () => setModalOpen(true),
      closeModal: () => setModalOpen(false),
    }),
    [address, ready, setAddress, modalOpen],
  );
  return <AddressCtx.Provider value={value}>{children}</AddressCtx.Provider>;
}

export function useAddress(): Ctx {
  const c = useContext(AddressCtx);
  if (!c) throw new Error("useAddress вне AddressProvider");
  return c;
}
