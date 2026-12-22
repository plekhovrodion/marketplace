import { useId, useLayoutEffect, useRef, useState } from "react";
import { ICheck } from "@/components/icons";
import { useFieldMenu } from "../useFieldMenu";

const pattern = "([01][0-9]|2[0-3]):[0-5][0-9]";
const valid = new RegExp("^" + pattern + "$");
function minutes(value: string) {
  return Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
}
function format(n: number) {
  return [Math.floor(n / 60), n % 60]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
}
function duration(n: number) {
  return [n >= 60 && Math.floor(n / 60) + " ч", n % 60 && (n % 60) + " мин"]
    .filter(Boolean)
    .join(" ");
}
const slots = Array.from({ length: 96 }, (_, i) => i * 15);

export function TimeField({
  label,
  value,
  after = "",
  onChange,
}: {
  label: string;
  value: string;
  after?: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const start = valid.test(after) ? minutes(after) : -1;
  const choices = slots.filter((t) => t > start);
  const current = valid.test(value) ? minutes(value) : -1;
  if (current > start && !choices.includes(current)) choices.push(current);
  if (start >= 0 && start % 15 !== 0) {
    for (const delta of [30, 45, 60, 90]) {
      const t = start + delta;
      if (t < 1440 && t !== current) choices.push(t);
    }
  }
  choices.sort((a, b) => a - b);
  const preferred = current >= 0 ? current : start >= 0 ? start + 45 : 9 * 60;
  const index = choices.findIndex((n) => n >= preferred);
  const initial = index < 0 ? choices.length - 1 : index;
  useFieldMenu(input, menu, open, setOpen);
  useLayoutEffect(() => {
    const field = input.current;
    if (!field) return;
    field.setCustomValidity(
      value && !valid.test(value)
        ? "Введите время в формате ЧЧ:ММ"
        : value && current <= start
          ? "Окончание должно быть позже начала"
          : "",
    );
  }, [value, current, start]);
  useLayoutEffect(() => {
    if (!open) return;
    const item = menu.current?.children[active >= 0 ? active : initial];
    item?.scrollIntoView({
      block: active >= 0 ? "nearest" : "center",
      behavior: "instant",
    });
  }, [open, active, initial]);
  function show() {
    if (open) return;
    setActive(-1);
    setOpen(true);
  }
  function select(t: number) {
    onChange(format(t));
    setOpen(false);
  }
  return (
    <div className="cab-half">
      <label>
        {label}
        <input
          className="cab-time"
          ref={input}
          type="text"
          role="combobox"
          inputMode="numeric"
          autoComplete="off"
          required
          pattern={pattern}
          value={value}
          placeholder={
            label === "Начало" ? "Например, 16:00" : "Например, 17:00"
          }
          aria-controls={id}
          aria-expanded={open}
          aria-autocomplete="none"
          aria-activedescendant={
            open && active >= 0 ? id + "-" + active : undefined
          }
          onClick={show}
          onFocus={(e) => {
            e.target.select();
            show();
          }}
          onBlur={() => setOpen(false)}
          onChange={(e) => {
            const raw = e.target.value;
            const digits = raw.replace(/\D/g, "").slice(0, 4);
            const next = /^\d:\d{2}$/.test(raw)
              ? "0" + raw
              : digits.length > 2
                ? digits.slice(0, 2) + ":" + digits.slice(2)
                : digits;
            onChange(next);
            setActive(-1);
            setOpen(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape" && open) {
              e.preventDefault();
              e.stopPropagation();
              setOpen(false);
            }
            if (e.key === "Enter" && open) {
              e.preventDefault();
              if (active >= 0) select(choices[active]);
              else setOpen(false);
            }
            if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
            e.preventDefault();
            if (!choices.length) return;
            const step = e.key === "ArrowDown" ? 1 : -1;
            const next =
              open && active >= 0
                ? active + step
                : choices[initial] === current
                  ? initial + step
                  : initial;
            setOpen(true);
            setActive(Math.max(0, Math.min(choices.length - 1, next)));
          }}
        />
      </label>
      <div
        ref={menu}
        id={id}
        className="cab-select-list cab-time-menu"
        role="listbox"
        aria-label={label}
        popover="manual"
        onMouseDown={(e) => e.preventDefault()}
      >
        {open &&
          choices.map((t, i) => (
            <div
              role="option"
              key={t}
              id={id + "-" + i}
              data-active={active === i}
              aria-selected={current === t}
              onClick={() => select(t)}
            >
              <span>
                {format(t)}
                {current === t && <ICheck />}
              </span>
              {start >= 0 && <small>{duration(t - start)}</small>}
            </div>
          ))}
        {open && !choices.length && <p>Введите время окончания вручную</p>}
      </div>
    </div>
  );
}
