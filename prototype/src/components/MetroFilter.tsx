"use client";

import { useRef, useState } from "react";
import { METRO_STATIONS, toggleMetro } from "@/lib/metroStations";
import { Button, Chip, CloseButton } from "./Button";

export function MetroPicker({ value, onChange }: {
  value?: string[];
  onChange: (stations: string[] | undefined) => void;
}) {
  const [query, setQuery] = useState("");
  const normalize = (s: string) => s.toLocaleLowerCase("ru-RU").replace(/ё/g, "е").trim();
  const options = METRO_STATIONS.filter(s => normalize(s.name).includes(normalize(query)));
  return (
    <div className="metro-picker">
      <input type="search" className="metro-search" placeholder="Название станции"
        aria-label="Поиск станции метро" value={query} onChange={e => setQuery(e.target.value)} />
      {!!value?.length && <div className="metro-selected" aria-label="Выбранные станции">
        {value.map(name => <button type="button" key={name} onClick={() => onChange(toggleMetro(value, name))}
          aria-label={`Убрать станцию ${name}`}>{name}<span aria-hidden>×</span></button>)}
      </div>}
      <div className="metro-options" role="group" aria-label="Станции метро">
        {options.map(station => <label className="metro-option" key={station.name}>
          <input type="checkbox" checked={!!value?.includes(station.name)}
            onChange={() => onChange(toggleMetro(value, station.name))} />
          <span className="metro-line-colors" aria-hidden>
            {station.lines.map(line => <i key={line.name} style={{ backgroundColor: line.color }} />)}
          </span>
          <span>{station.name}</span>
        </label>)}
        {!options.length && <p className="muted">Станция не найдена</p>}
      </div>
    </div>
  );
}

export function MetroFilter({ value, onApply }: {
  value?: string[];
  onApply: (stations: string[] | undefined) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState<string[] | undefined>();
  return (
    <>
      <Chip active={!!value?.length} aria-haspopup="dialog"
        onClick={() => { setDraft(value); dialog.current?.showModal(); }}>
        Метро{!!value?.length && <span className="chip-badge">{value.length}</span>}
      </Chip>
      <dialog ref={dialog} className="modal metro-modal" aria-labelledby="metro-title"
        onClick={e => { if (e.currentTarget === e.target) e.currentTarget.close(); }}>
        <div className="modal-head">
          <h2 id="metro-title" className="h3">Метро</h2>
          <CloseButton />
        </div>
        <p className="metro-description">Покажем кружки у выбранных станций. Можно выбрать несколько.</p>
        <MetroPicker value={draft} onChange={setDraft} />
        <div className="metro-actions">
          <Button variant="link" onClick={() => setDraft(undefined)}>Сбросить</Button>
          <Button onClick={() => { onApply(draft); dialog.current?.close(); }}>Применить</Button>
        </div>
      </dialog>
    </>
  );
}

