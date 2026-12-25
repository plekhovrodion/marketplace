"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { useTouchControls } from "@/lib/useMobile";
import { ICheck, IDown } from "./icons";

const normalize = (s: string) => s.toLocaleLowerCase("ru-RU").replace(/ё/g, "е").trim();

export function Combobox<T extends { name: string }>({
  options, selected, onToggle, label, placeholder, empty, renderOption, emptyAction, maxLength, matchesQuery, nativeOnTouch = true,
}: {
  nativeOnTouch?: boolean;
  options: readonly T[];
  selected?: string[];
  onToggle: (name: string) => void;
  label: string;
  placeholder: string;
  empty: string;
  maxLength?: number;
  matchesQuery?: (item: T, term: string) => boolean;
  emptyAction?: (query: string) => { label: string; onSelect?: () => void };
  renderOption: (item: T) => ReactNode;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const term = normalize(query);
  const matches = term ? options.filter(item => matchesQuery ? matchesQuery(item, term) : normalize(item.name).includes(term)) : options;

  const action = !matches.length && term ? emptyAction?.(query.trim()) : undefined;
  function request() {
    if (!action?.onSelect) return;
    action.onSelect();
    close();
  }

  function close() {
    setOpen(false);
    setActive(-1);
    setQuery("");
  }

  function choose(name: string) {
    onToggle(name);
    close();
  }

  const native = useTouchControls();
  if (native && nativeOnTouch) return (
    <div className="combobox native-combobox">
      <select className="input" aria-label={label} value="" onChange={e => choose(e.target.value)}>
        <option disabled value="">{placeholder || label}</option>
        {options.map(({name}) => <option key={name} value={name}>
          {selected?.includes(name) ? "✓ " : ""}{name}
        </option>)}
      </select>
      <IDown />
    </div>
  );
  return (
    <div className="combobox">
      <input ref={input} maxLength={maxLength} className="input" role="combobox" aria-label={label} placeholder={placeholder}
        autoComplete="off" aria-autocomplete="list" aria-expanded={open} aria-controls={id}
        aria-activedescendant={open && (matches[active] || (active === 0 && action?.onSelect)) ? id + "-" + active : undefined}
        value={query} onBlur={close} onFocus={() => setOpen(true)} onClick={() => setOpen(true)}
        onChange={e => {
          setQuery(e.target.value);
          setActive(-1);
          setOpen(true);
          list.current?.scrollTo(0, 0);
        }}
        onKeyDown={e => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === "Escape" && open) {
            e.stopPropagation();
            e.preventDefault();
            close();
          } else if (e.key === "Enter") {
            e.preventDefault();
            if (!open) setOpen(true);
            else if (action?.onSelect && active === 0) request();
            else if (matches[active]) choose(matches[active].name);
            else if (matches.length === 1) choose(matches[0].name);
          } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
            if (!matches.length) {
              if (action?.onSelect) setActive(0);
              return;
            }
            const next = e.key === "ArrowDown" ? (active + 1) % matches.length
              : active <= 0 ? matches.length - 1 : active - 1;
            setActive(next);
            requestAnimationFrame(() => list.current?.children[next]?.scrollIntoView({ block: "nearest" }));
          }
        }}
      />
      <button type="button" tabIndex={-1} className="field-clear" aria-label={open ? "Скрыть список" : "Показать список"}
        onMouseDown={e => e.preventDefault()}
        onClick={() => {
          if (open) close();
          else { input.current?.focus(); setOpen(true); }
        }}>
        <IDown />
      </button>
      {open && <div ref={list} id={id} role="listbox" aria-label={label} aria-multiselectable="true"
        className="sf-menu combobox-menu" onMouseDown={e => e.preventDefault()}>
        {matches.map((item, index) => {
          const checked = !!selected?.includes(item.name);
          return <div key={item.name} id={id + "-" + index} role="option" aria-selected={checked}
            className={active === index ? "on" : ""} onMouseMove={() => setActive(index)}
            onClick={() => choose(item.name)}>
            {renderOption(item)}
            {checked && <ICheck size={20} />}
          </div>;
        })}
        {!matches.length && <div className="combobox-empty">
          <p className="sf-title" role="status">{empty}</p>
          {action?.onSelect ? <div id={id + "-0"} role="option" aria-selected={false}
            className={active === 0 ? "on" : ""} onMouseMove={() => setActive(0)}
            onClick={request}>{action.label}</div> : action && <p className="sf-title">{action.label}</p>}
        </div>}
      </div>}
    </div>
  );
}
