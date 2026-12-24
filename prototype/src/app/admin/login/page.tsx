"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { asset } from "@/lib/base";
import { Button } from "@/components/Button";
import { access, demoMode } from "../Session";
import { media } from "../model";

export default function Login() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const next = useSearchParams()!.get("next") || "";
  return (
    <main className="owner-login">
      <Link href="/" aria-label="Учи.ру — на главную">
        <img src={media("img.svg")} alt="Учи.ру" width="154" height="24" />
      </Link>
      <form
        className="owner-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (pending) return;
          const form = new FormData(e.currentTarget);
          setPending(true);
          setError("");
          try {
            await access(
              "login",
              demoMode
                ? undefined
                : {
                    login: String(form.get("login")),
                    password: String(form.get("password")),
                  },
            );
            location.replace(
              asset(
                /^\/admin\/(?:editor\/|clubs\/|support\/|requests\/|stats\/|club\/)?(?:\?.*)?$/.test(
                  next,
                )
                  ? next
                  : "/admin/",
              ),
            );
          } catch (err) {
            setPending(false);
            setError(
              err instanceof TypeError
                ? "Проверьте подключение к интернету"
                : (err as Error).message,
            );
          }
        }}
      >
        {demoMode ? (
          <>
            <h1>Демокабинет</h1>
            <p>
              Посмотрите примеры кружков, заявок и статистики. Можно менять
              карточки и пробовать публикацию.
            </p>
            <p className="muted">
              Изменения видны только в этом браузере. Используйте тестовые
              данные.
            </p>
          </>
        ) : (
          <>
            <h1>Вход</h1>
            <label>
              Логин
              <input
                required
                name="login"
                autoComplete="username"
                autoCapitalize="none"
                maxLength={32}
                aria-invalid={!!error}
                onChange={() => setError("")}
              />
            </label>
            <label>
              Пароль
              <input
                required
                type="password"
                name="password"
                autoComplete="current-password"
                maxLength={256}
                aria-invalid={!!error}
                onChange={() => setError("")}
              />
            </label>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <Button type="submit" disabled={pending}>
          {pending ? "Входим…" : demoMode ? "Войти в деморежим" : "Войти"}
        </Button>
      </form>
      <a className="link" href="mailto:info-market@uchi.ru">
        Написать в поддержку
      </a>
    </main>
  );
}
