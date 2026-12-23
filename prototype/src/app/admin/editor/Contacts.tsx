import { PhoneInput } from "@/components/PhoneInput";
import { formatPhone } from "@/lib/format";
import { LimitedInput } from "./Limited";
import { useRef, useState } from "react";
import { Button } from "@/components/Button";
import { media, type Club } from "../model";

const contactHints: Record<string, string> = {
  "Номер телефона": "+7 (___) ___-__-__",
  "Электронная почта": "info@example.ru",
  "Веб-сайт": "https://example.ru",
  MAX: "Вставьте ссылку на профиль или канал",
  ВКонтакте: "https://vk.com/club",
  RUTUBE: "Вставьте ссылку на канал RUTUBE",
};

export default function Contacts({
  contacts,
  change,
}: {
  contacts: Club["contacts"];
  change: (items: Club["contacts"]) => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  function setContact(index: number, value: string) {
    change(contacts.map((row, i) => (i === index ? { ...row, value } : row)));
  }
  return (
    <>
      {contacts.map((c, i) => (
        <div key={i} className="cab-entry">
          <label>
            {c.kind}
            {c.kind === "Номер телефона" ? (
              <PhoneInput
                autoComplete="tel"
                placeholder={contactHints[c.kind]}
                value={c.value ? formatPhone(c.value) : ""}
                onValueChange={(value) => setContact(i, value)}
                onPaste={(event) => {
                  // Replace the automatic +7 prefix when pasting a whole number.
                  const digits = event.clipboardData
                    .getData("text")
                    .replace(/\D/g, "");
                  if (/^[78]\d{10}$/.test(digits) || digits.length === 10) {
                    event.preventDefault();
                    setContact(
                      i,
                      formatPhone(digits.length === 10 ? "7" + digits : digits),
                    );
                  }
                }}
              />
            ) : (
              <LimitedInput
                maxLength={c.kind === "Электронная почта" ? 254 : 500}
                type={c.kind === "Электронная почта" ? "email" : "text"}
                placeholder={contactHints[c.kind] ?? "Введите контакт"}
                value={c.value}
                onChange={(e) => setContact(i, e.target.value)}
              />
            )}
          </label>
          <button
            className="cab-delete"
            aria-label={"Удалить контакт " + c.kind}
            onClick={() => change(contacts.filter((_, n) => i !== n))}
          >
            <img alt="" src={media("delete.svg")} />
          </button>
        </div>
      ))}
      <div
        ref={root}
        className="cab-contact"
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
        }}
      >
        <Button
          variant="link"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          Добавить
        </Button>
        {open && (
          <div className="cab-menu" onMouseDown={(e) => e.preventDefault()}>
            {Object.keys(contactHints).map((kind) => (
              <button
                key={kind}
                onClick={() => {
                  change([...contacts, { kind, value: "" }]);
                  setOpen(false);
                  requestAnimationFrame(() =>
                    root.current?.previousElementSibling
                      ?.querySelector("input")
                      ?.focus(),
                  );
                }}
              >
                {kind}
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
