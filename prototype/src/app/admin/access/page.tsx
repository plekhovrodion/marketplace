"use client";
import { useEffect, useState } from "react";
import Sidebar from "../Sidebar";
import { access } from "../Session";
import { Button } from "@/components/Button";

type Credentials = { login: string; password: string };
export default function AccessPage() {
  const [users, setUsers] = useState<{ login: string }[]>([]);
  const [issued, setIssued] = useState<Credentials | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [login, setLogin] = useState("");
  useEffect(() => {
    access<{ login: string }[]>("list")
      .then(setUsers)
      .catch(() => setError("Не удалось загрузить список"));
  }, []);
  async function issue(name: string, reset = false) {
    if (
      reset &&
      !confirm(
        "Заменить пароль для " +
          name +
          "? Все сеансы этого владельца завершатся.",
      )
    )
      return;
    setBusy(true);
    setError("");
    setIssued(null);
    try {
      const credentials = await access<Credentials>(reset ? "reset" : "issue", {
        login: name,
      });
      setIssued(credentials);
      if (!reset) {
        setLogin("");
        setUsers((prev) => [...prev, { login: credentials.login }]);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Sidebar section="access">
      {() => (
        <div className="owner-access">
          <h1>Доступы кружков</h1>
          <form
            className="owner-form"
            onSubmit={(e) => {
              e.preventDefault();
              issue(login);
            }}
          >
            <label>
              Логин
              <input
                value={login}
                required
                minLength={3}
                maxLength={32}
                placeholder="Например, kulibinpro"
                onChange={(e) => setLogin(e.target.value)}
                autoComplete="off"
              />
            </label>
            <Button type="submit" disabled={busy}>
              Создать доступ
            </Button>
            {error && <p role="alert">{error}</p>}
          </form>
          {issued && (
            <section role="status" className="owner-form">
              <h2>Доступ создан</h2>
              <p>
                Передайте владельцу логин и пароль. Пароль показывается только
                один раз.
              </p>
              <label>
                Логин
                <input
                  readOnly
                  onFocus={(e) => e.target.select()}
                  value={issued.login}
                />
              </label>
              <label>
                Пароль
                <input
                  readOnly
                  onFocus={(e) => e.target.select()}
                  value={issued.password}
                />
              </label>
              <Button variant="gray" onClick={() => setIssued(null)}>
                Готово
              </Button>
            </section>
          )}
          {users.map((u) => (
            <div className="owner-row" key={u.login}>
              <b>{u.login}</b>
              <Button
                variant="link"
                disabled={busy}
                onClick={() => issue(u.login, true)}
              >
                Заменить пароль
              </Button>
            </div>
          ))}
        </div>
      )}
    </Sidebar>
  );
}
