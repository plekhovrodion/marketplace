import { ResponsiveDialog } from "@/components/ResponsiveDialog";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/Button";
import { results, type Result, type RequestRow } from "./activity";
import { asset } from "@/lib/base";
import { closeDialog } from "./motion";
import { Status } from "./RequestTable";

export default function RequestDrawer({
  row,
  onFinish,
  onClose,
}: {
  row: RequestRow;
  onFinish: (n: number, value: Result) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [menu, setMenu] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const choices = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (menu)
      choices.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [menu]);
  const telegram = row.contact.startsWith("@");
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  function close() {
    closeDialog(dialog.current);
  }
  return (
    <ResponsiveDialog
      ref={dialog}
      className="request-drawer"
      aria-labelledby="request-title"
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        if (menu) {
          setMenu(false);
          trigger.current?.focus();
        } else close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="request-detail" onClick={() => setMenu(false)}>
        <header>
          <Status status={row.status} />
          <button aria-label="Закрыть" onClick={close}>
            <img src={asset("/club/close.svg")} alt="" />
          </button>
        </header>
        <div>
          <h1 id="request-title">№ {row.number}</h1>
          <p>
            {row.club.name} •{" "}
            {row.date
              .replace(" дек,", " декабря,")
              .replace(" ноя,", " ноября,")}{" "}
            • {row.club.address}
          </p>
        </div>
        <div>
          <h3>
            {row.trial
              ? "Пробное занятие выбрано"
              : "Пробное занятие не выбрано"}
          </h3>
          {row.trial && (
            <>
              <small>Когда удобно</small>
              {row.trial}
            </>
          )}
        </div>
        <div>
          <h3>Контакты</h3>
          <small>Как удобнее связаться</small>
          {telegram ? "Telegram" : "Телефон"}
        </div>
        <div>
          <small>{telegram ? "Ник" : "Номер телефона"}</small>
          <span className="request-contact">{row.contact}</span>
        </div>
        {row.number === 1024 && (
          <div>
            <small>Комментарий</small>Ребёнку 8 лет, раньше не занимался. Можно
            прийти с младшим братом посмотреть?
          </div>
        )}
        {row.status === "Новая" && (
          <footer onClick={(e) => e.stopPropagation()}>
            {menu && (
              <div ref={choices} className="request-results">
                {results.map((result) => (
                  <button
                    key={result}
                    onClick={() => {
                      onFinish(row.number, result);
                      close();
                    }}
                  >
                    {result}
                  </button>
                ))}
              </div>
            )}
            <Button
              ref={trigger}
              block
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              Закрыть заявку
            </Button>
          </footer>
        )}
      </div>
    </ResponsiveDialog>
  );
}
