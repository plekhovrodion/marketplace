"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { asset } from "@/lib/base";
import { AdminLoading } from "./Loading";

export type Account = { login: string; manager: number };
const Session = createContext<Account | null>(null);
export const useAccount = () => useContext(Session)!;

export function useOwner() {
  const account = useAccount();
  return account.manager ? "" : account.login;
}

export async function access<T>(
  action: string,
  payload: Record<string, string> = {},
): Promise<T> {
  if (process.env.NEXT_PUBLIC_OWNER_API !== "1")
    throw new Error("Для входа откройте серверную версию кабинета.");
  const response = await fetch(asset("/api/access"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...payload }),
  });
  if (!response.ok)
    throw new Error(
      (
        {
          400: "Используйте от 3 до 32 латинских букв, цифр или знаков . _ -",
          401: "Неверный логин или пароль",
          403: "Нет доступа",
          409: "Логин уже занят",
          429: "Слишком много попыток. Повторите через минуту.",
        } as Record<number, string>
      )[response.status] || "Сервис входа временно недоступен",
    );
  return response.json();
}

export function SessionGate({ children }: { children: ReactNode }) {
  const path = usePathname()!.replace(/\/$/, "");
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);
  const [failed, setFailed] = useState(false);
  const login = path === "/admin/login";
  useEffect(() => {
    if (login) {
      setAccount(null);
      return;
    }
    let current = true;
    const check = async () => {
      try {
        const user = await access<Account | null>("session");
        if (!current) return;
        setFailed(false);
        setAccount(user);
        if (!user)
          router.replace(
            "/admin/login/?next=" +
              encodeURIComponent(path + "/" + location.search),
          );
        else if (path === "/admin/access" && !user.manager)
          router.replace("/admin/");
      } catch {
        if (current) setFailed(true);
      }
    };
    check();
    const timer = setInterval(check, 60000);
    window.addEventListener("focus", check);
    window.addEventListener("pageshow", check);
    return () => {
      current = false;
      clearInterval(timer);
      window.removeEventListener("focus", check);
      window.removeEventListener("pageshow", check);
    };
  }, [login, path, router]);
  if (login) return children;
  if (failed)
    return (
      <div className="cab-empty">
        <p>Не удалось проверить вход. Проверьте подключение к серверу.</p>
        <button className="link" onClick={() => location.reload()}>
          Повторить
        </button>
      </div>
    );
  if (!account || (path === "/admin/access" && !account.manager))
    return <AdminLoading />;
  return (
    <Session.Provider key={account.login} value={account}>
      {children}
    </Session.Provider>
  );
}
