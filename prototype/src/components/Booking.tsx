"use client";

import { useApplications } from "./Applications";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { MONTHS_NOM, WD, dayLong, rub } from "@/lib/format";
import { MOBILE_QUERY, useMobile } from "@/lib/useMobile";
import { ArrowButton, Button, SubmitApplicationButton } from "./Button";
import { canRequestTrial, CHANNELS, PARTS, contactFields, normalizeContact, type Channel } from "@/lib/booking";
import { PhoneInput } from "./PhoneInput";

export type BookingClub = { slug: string; id: string; name: string; address: string; lat: number; lng: number; trial: boolean; trialPrice?: number; price: number; photo: string };
export type Booking = {
  kind: "trial" | "lead";
  clubId: string;
  date: string | null;
  part: string | null;
  parentName: string;
  contact: string;
  channel: Channel;
  comment: string;
  at: number;
};

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function SlotButton({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: string }) {
  return (
    <Button variant="plain" className={selected ? "slot on" : "slot"} aria-pressed={selected} onClick={onClick}>
      <span>{children}</span>
    </Button>
  );
}

export function Booking({ club, week, kind: initialKind }: { club: BookingClub; week: ([number, number] | null)[]; kind: Booking["kind"] }) {
  const {save} = useApplications();
  const [kind, setKind] = useState(initialKind);
  const mobile = useMobile();
  useLayoutEffect(() => {
    if (matchMedia(MOBILE_QUERY).matches) window.scrollTo({top: 0, behavior: "instant"});
  }, [club.id]);
  const book = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    const root = book.current;
    if (!mobile || !viewport || !root) return;
    // iOS can resize only the visual viewport when the keyboard opens.
    const update = () => {
      const inset = viewport.scale === 1
        ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop)
        : 0;
      root.style.setProperty("--keyboard", inset + "px");
      const field = document.activeElement;
      if (inset && field instanceof HTMLInputElement && root.contains(field) &&
          field.getBoundingClientRect().bottom > viewport.offsetTop + viewport.height - 80) {
        field.scrollIntoView({block: "center", behavior: "instant"});
      }
    };
    update();
    viewport.addEventListener("resize", update);
    return () => {
      viewport.removeEventListener("resize", update);
      root.style.removeProperty("--keyboard");
    };
  }, [mobile]);
  const VISIBLE = 7;
  const days = useMemo(() => {
    const out: Date[] = [];
    const now = new Date();
    const start = -((now.getDay() + 6) % 7);
    for (let i = start; i <= 28; i++) out.push(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
    return out;
  }, []);
  const open = (d: Date) => canRequestTrial(d, week);
  const schedule = useRef<HTMLElement>(null);
  const [page, setPage] = useState(0);
  const [date, setDate] = useState<number | null>(null);
  const [part, setPart] = useState<(typeof PARTS)[number] | null>(null);
  const [name, setName] = useState("");
  const [channel, setChannel] = useState<Channel>("Звонок");
  const [values, setValues] = useState<Partial<Record<Channel, string>>>({});
  const field = contactFields[channel];
  const phoneOnly = channel === "Звонок" || channel === "WhatsApp";
  const contact = normalizeContact(channel, values[channel] ?? "");
  const [comment, setComment] = useState("");
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);

  const shown = mobile ? days : days.slice(page * VISIBLE, page * VISIBLE + VISIBLE);
  const month = MONTHS_NOM[shown[0].getMonth()] + (shown[shown.length - 1].getMonth() !== shown[0].getMonth() ? ` — ${MONTHS_NOM[shown[shown.length - 1].getMonth()]}` : "") + " " + shown[shown.length - 1].getFullYear();
  const sel = date != null && open(days[date]) ? days[date] : null;

  const scheduleErr = !sel && !part ? "Выберите день и время" : !sel ? "Выберите день" : !part ? "Выберите время" : null;
  const nameErr = tried && name.trim().length < 2 ? "Как к вам обращаться?" : null;
  const contactErr = tried && !contact ? field.error : null;

  const submit = async () => {
    if (sending) return;
    setTried(true);
    if (name.trim().length < 2 || !contact) {
      const id = name.trim().length < 2 ? "pname" : "contact";
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({block: "center"}));
      return;
    }
    if (kind === "trial" && scheduleErr) {
      const first = schedule.current?.querySelector(sel ? ".slots-time" : ".dates");
      first?.scrollIntoView({block: "center"});
      return;
    }

    setSending(true);
    const b: Booking = {
      kind, clubId: club.id, date: kind === "trial" && sel ? iso(sel) : null, part: kind === "trial" ? part?.id ?? null : null,
      parentName: name.trim(), contact, channel, comment: comment.trim(), at: Date.now(),
    };
    await new Promise((r) => setTimeout(r, 600)); // «отправка»
    save(club, b);
  };

  const contacts = (
    <section className="step">
      <div className="step-head">
        <h2>Как удобнее связаться?</h2>
      </div>
      <div className="fields">
        <div className="field-full">

          <div className="slots slots-ch">
            {CHANNELS.map((ch) => (
              <SlotButton key={ch} selected={channel === ch} onClick={() => setChannel(ch)}>{ch}</SlotButton>
            ))}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="pname">Имя</label>
          <input id="pname" aria-invalid={!!nameErr} className={`input${nameErr ? " err" : ""}`} value={name} onChange={(e) => setName(e.target.value)} placeholder="Введите имя" autoComplete="given-name" />
          {nameErr && <p className="err-text">{nameErr}</p>}
        </div>
        <div>
          <label className="label" htmlFor="contact">{phoneOnly ? "Телефон" : field.label}</label>
          {phoneOnly ? <PhoneInput
            key={channel}
            id="contact"
            className={`input${contactErr ? " err" : ""}`}
            value={values[channel] ?? ""}
            onValueChange={(value) => setValues({ ...values, [channel]: value })}
            placeholder="+7"
            autoComplete="tel"
            aria-invalid={!!contactErr}
            aria-describedby={contactErr ? "contact-error" : undefined}
          /> : <input
            key={channel}
            id="contact"
            className={`input${contactErr ? " err" : ""}`}
            value={values[channel] ?? ""}
            onChange={(e) => setValues({ ...values, [channel]: e.target.value })}
            onBlur={() => { if (contact) setValues({ ...values, [channel]: contact }); }}
            placeholder={field.placeholder}
            type={phoneOnly ? "tel" : "text"}
            autoComplete={phoneOnly ? "tel" : "off"}
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={!!contactErr}
            aria-describedby={contactErr ? "contact-error" : undefined}
          />}
          {contactErr && <p id="contact-error" role="alert" className="err-text">{contactErr}</p>}
        </div>
        <div className="field-full">
          <label className="label" htmlFor="comment">
            Сообщение
          </label>
          <input
            id="comment"
            className="input"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Введите сообщение"
          />
        </div>
      </div>
    </section>
  );

  return (
    <div className="book" ref={book}>
      <div>
        <h1 className="h1">Оставьте заявку</h1>
        {contacts}
        {initialKind === "lead" && (club.trial || club.trialPrice != null) && (
          <label className="booking-opt-in">
            <input
              type="checkbox"
              checked={kind === "trial"}
              disabled={sending}
              onChange={(e) => setKind(e.target.checked ? "trial" : "lead")}
            />
            <span>Записаться на пробное занятие</span>
          </label>
        )}
        {kind === "trial" && (
          <section className="step" ref={schedule} tabIndex={-1} aria-labelledby="schedule-title">
            <div className="step-head">
              <h2 id="schedule-title">Когда вам удобно прийти?</h2>
            </div>
            <span className="label">{month}</span>
            <div className="dates" aria-invalid={tried && !sel}>
              <ArrowButton className="dates-arrow" direction="left" label="Раньше" disabled={page === 0} onClick={() => setPage((p) => p - 1)} />
              {shown.map((d, k) => {
                const i = mobile ? k : page * VISIBLE + k;
                return (
                  <Button
                    key={i}
                    variant="plain"
                    className={`date${date === i ? " on" : ""}`}
                    aria-label={dayLong(d)}
                    disabled={!open(d)}
                    aria-pressed={date === i}
                    onClick={() => setDate(i)}
                    title={open(d) ? dayLong(d) : "День недоступен"}
                  >
                    <small>{WD[d.getDay()]}</small>
                    <span>{d.getDate()}</span>
                  </Button>
                );
              })}
              <ArrowButton className="dates-arrow" direction="right" label="Позже" disabled={(page + 1) * VISIBLE >= days.length} onClick={() => setPage((p) => p + 1)} />
            </div>
            <div style={{ marginTop: 24 }}>
              <span className="label" id="time-label">Желаемое время</span>
              <div className="slots slots-time" aria-invalid={tried && !part} role="group" aria-labelledby="time-label">
                {PARTS.map((p) => (
                  <SlotButton key={p.id} selected={part === p} onClick={() => setPart(p)}>{p.time}</SlotButton>
                ))}
              </div>
            </div>
            {tried && scheduleErr && <p className="err-text" role="alert">{scheduleErr}</p>}
          </section>
        )}
      </div>

      <aside className="booking-aside">
        <div className="summary">
          <h2 className="display">Подтверждение</h2>
          <div className="sum-row">
            <small>Способ связи</small>
            <span key={channel}>{channel}</span>
          </div>
          {kind === "trial" && (
            <>
              <div className="sum-row">
                <small>Услуга</small>
                <span>Пробное занятие</span>
              </div>
              <div className="sum-row">
                <small>Стоимость</small>
                <span>{club.trialPrice != null ? rub(club.trialPrice) : "Бесплатно"}</span>
              </div>
              <div className="sum-row">
                <small>Желаемые дата и время</small>
                <span>{sel ? dayLong(sel) : "Выберите день"}{part ? `, ${part.time}` : sel ? ", выберите время" : " и время"}</span>
              </div>
            </>
          )}
          {!mobile && <SubmitApplicationButton sending={sending} onClick={submit} />}
        </div>
        {mobile && <SubmitApplicationButton sending={sending} onClick={submit} />}
      </aside>
    </div>
  );
}
