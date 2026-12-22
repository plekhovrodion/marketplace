"use client";
import { useFieldMenu } from "./useFieldMenu";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { ICheck, IDown } from "@/components/icons";

type Option = { value: string; label: string };

export function Select({
  label,
  value,
  options,
  onChange,
  placeholder,
  emptyAction,
  required = false,
}: {
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  placeholder?: string;
  emptyAction?: { label: string; onClick: () => void };
  required?: boolean;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const search = useRef({ term: "", time: 0 });
  const action = !options.length && emptyAction;
  const choices = action
    ? [{ value: "", label: action.label }]
    : placeholder && !required && value
      ? [{ value: "", label: "Снять выбор" }, ...options]
      : options;
  const selected = action ? -1 : choices.findIndex((o) => o.value === value);
  function show() {
    if (!choices.length) return;
    setActive(Math.max(0, selected));
    setOpen(true);
  }
  function choose(index: number) {
    if (action) action.onClick();
    else if (choices[index]) onChange(choices[index].value);
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  useFieldMenu(trigger, menu, open, setOpen);
  useLayoutEffect(() => {
    if (open)
      menu.current?.children[active]?.scrollIntoView({
        block: "nearest",
        behavior: "instant",
      });
  }, [open, active]);
  return (
    <span className="cab-select">
      <button
        ref={trigger}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-required={required}
        aria-controls={id}
        disabled={!choices.length}
        aria-activedescendant={open ? id + "-" + active : undefined}
        data-placeholder={selected < 0}
        onClick={() => (open ? setOpen(false) : show())}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && open) {
            e.preventDefault();
            e.stopPropagation();
            setOpen(false);
            return;
          }
          if (e.key === "Tab") {
            setOpen(false);
            return;
          }
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (open) choose(active);
            else show();
            return;
          }
          if (["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
            e.preventDefault();
            if (!open) show();
            if (e.key === "Home") setActive(0);
            else if (e.key === "End") setActive(choices.length - 1);
            else if (open)
              setActive(
                (active + (e.key === "ArrowDown" ? 1 : -1) + choices.length) %
                  choices.length,
              );
            return;
          }
          if (e.key.length === 1 && !e.altKey && !e.ctrlKey && !e.metaKey) {
            const now = Date.now();
            const term =
              (now - search.current.time < 650 ? search.current.term : "") +
              e.key.toLowerCase();
            search.current = { time: now, term };
            const index = choices.findIndex((o) =>
              o.label.toLowerCase().startsWith(term),
            );
            if (index >= 0) {
              if (!open) show();
              setActive(index);
            }
          }
        }}
      >
        <span>{choices[selected]?.label ?? placeholder}</span>
        <IDown />
      </button>
      <span
        id={id}
        ref={menu}
        popover="manual"
        className="cab-select-list"
        role="listbox"
        aria-label={label}
        onMouseDown={(e) => e.preventDefault()}
        onClick={(e) => e.preventDefault()}
      >
        {choices.map((choice, i) => (
          <span
            key={choice.value}
            id={id + "-" + i}
            role="option"
            aria-selected={i === selected}
            data-active={active === i}
            onMouseMove={() => setActive(i)}
            onClick={() => choose(i)}
          >
            {choice.label}
            {action && (
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <path
                  d="M10 3v14M3 10h14"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            )}
            {i === selected && <ICheck size={20} />}
          </span>
        ))}
      </span>
    </span>
  );
}
