"use client";

import { ResponsiveDialog } from "@/components/ResponsiveDialog";
import { useRef, useState } from "react";
import { METRO_STATIONS, toggleMetro } from "@/lib/metroStations";
import { IClose } from "./icons";
import { Combobox } from "./Combobox";
import { Button, Chip, CloseButton } from "./Button";

export function MetroPicker({ value, onChange }: {
  value?: string[];
  onChange: (stations: string[] | undefined) => void;
}) {
  const toggle = (name: string) => onChange(toggleMetro(value, name));
  return (
    <div className="metro-picker">
      <Combobox options={METRO_STATIONS} selected={value} onToggle={toggle}
        label="Поиск станции метро" placeholder="Введите название станции" empty="Станция не найдена"
        renderOption={station => <>
          <span className="metro-line-colors" aria-hidden>
            {station.lines.map(line => <i key={line.name} style={{ backgroundColor: line.color }} />)}
          </span>
          <span>{station.name}</span>
        </>}
      />
      {!!value?.length && <div className="metro-selected" aria-label="Выбранные станции">
        {value.map(name => <Chip key={name} onClick={() => toggle(name)}
          aria-label={`Убрать станцию ${name}`}>{name}<IClose /></Chip>)}
      </div>}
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
      <ResponsiveDialog ref={dialog} className="modal metro-modal" aria-labelledby="metro-title"
        onClick={e => { if (e.currentTarget === e.target) e.currentTarget.close(); }}>
        <div className="modal-head">
          <h2 id="metro-title" className="h3">Метро</h2>
          <CloseButton />
        </div>
        <p className="metro-description">Покажем кружки у выбранных станций. Можно выбрать несколько.</p>
        <MetroPicker value={draft} onChange={setDraft} />
        <div className="metro-actions">
          <Button variant="gray" onClick={() => setDraft(undefined)}>Сбросить</Button>
          <Button onClick={() => { onApply(draft); dialog.current?.close(); }}>Применить</Button>
        </div>
      </ResponsiveDialog>
    </>
  );
}

