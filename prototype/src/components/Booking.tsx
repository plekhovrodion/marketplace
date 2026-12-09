"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { MONTHS_NOM, WD, dayLong, formatPhone, phoneDigits, rub } from "@/lib/format";
import { useMobile } from "@/lib/useMobile";
import { IChevron } from "./icons";
import { doneHref } from "@/lib/base";

export type BookingClub = { id: string; slug: string; name: string; address: string; lat: number; lng: number; trial: boolean; price: number; photo: string };
export type Booking = {
  kind: "trial" | "lead";
  clubId: string;
  date: string | null;
  part: string | null;
  parentName: string;
  phone: string;
  channel: string;
  comment: string;
  at: number;
};

// время — «расплывчато»: часть дня, точное время клуб предложит сам
const PARTS: { id: string; label: string; from: number; to: number }[] = [
  { id: "morning", label: "Утро", from: 9, to: 12 },
  { id: "day", label: "День", from: 12, to: 16 },
  { id: "evening", label: "Вечер", from: 16, to: 20 },
];
export const partText = (id: string | null) => {
  const p = PARTS.find((x) => x.id === id);
  return p ? `${p.label.toLowerCase()}, ${p.from}:00–${p.to}:00` : null;
};
const CHANNELS = ["Звонок", "Telegram", "WhatsApp", "MAX"];

const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function Booking({ club, week, initialTab }: { club: BookingClub; week: ([number, number] | null)[]; initialTab: "trial" | "lead" }) {
  const router = useRouter();
  const [tab, setTab] = useState<"trial" | "lead">(initialTab);
  // на телефоне в ряд помещается 5 дней
  const VISIBLE = useMobile() ? 5 : 8;
  const days = useMemo(() => {
    const out: Date[] = [];
    const now = new Date();
    for (let i = 1; i <= 28; i++) out.push(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i));
    return out;
  }, []);
  const open = (d: Date) => week[d.getDay()] != null;
  const partFree = (d: Date, p: (typeof PARTS)[number]) => {
    const h = week[d.getDay()];
    if (!h || h[0] >= p.to || h[1] <= p.from) return false;
    return hash(`${club.id}${iso(d)}${p.id}`) % 5 !== 0; // часть слотов уже занята
  };
  const firstOpen = days.findIndex(open);
  const [page, setPage] = useState(0);
  const [date, setDate] = useState<number | null>(null);
  const [part, setPart] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [channel, setChannel] = useState("Звонок");
  const [comment, setComment] = useState("");
  const [tried, setTried] = useState(false);
  const [sending, setSending] = useState(false);

  const shown = days.slice(page * VISIBLE, page * VISIBLE + VISIBLE);
  const month = MONTHS_NOM[shown[0].getMonth()] + (shown[shown.length - 1].getMonth() !== shown[0].getMonth() ? ` — ${MONTHS_NOM[shown[shown.length - 1].getMonth()]}` : "");
  const sel = date != null ? days[date] : null;

  const nameErr = tried && name.trim().length < 2 ? "Как к вам обращаться?" : null;
  const phoneErr = tried && phoneDigits(phone) !== 11 ? "Введите номер полностью: +7 и 10 цифр" : null;
  const trialLabel = club.trial ? "Записаться на пробное" : "Записаться на занятие";

  const submit = async () => {
    setTried(true);
    if (name.trim().length < 2 || phoneDigits(phone) !== 11) return;
    setSending(true);
    const b: Booking = {
      kind: tab, clubId: club.id, date: tab === "trial" && sel ? iso(sel) : null, part: tab === "trial" ? part : null,
      parentName: name.trim(), phone, channel, comment: comment.trim(), at: Date.now(),
    };
    try {
      sessionStorage.setItem(`proto.booking.${club.id}`, JSON.stringify(b));
    } catch {
      /* приватный режим */
    }
    await new Promise((r) => setTimeout(r, 600)); // «отправка»
    router.push(doneHref(club.id));
  };

  const contacts = (n: number) => (
    <section className="step">
      <div className="step-head">
        <i>{n}</i>
        <h2>Ваши контакты</h2>
      </div>
      <div className="fields">
        <div>
          <label className="label" htmlFor="pname">Имя родителя</label>
          <input id="pname" className={`input${nameErr ? " err" : ""}`} value={name} onChange={(e) => setName(e.target.value)} placeholder="Например, Анна" autoComplete="given-name" />
          {nameErr && <p className="err-text">{nameErr}</p>}
        </div>
        <div>
          <label className="label" htmlFor="phone">Телефон</label>
          <input
            id="phone"
            className={`input${phoneErr ? " err" : ""}`}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, "") ? formatPhone(e.target.value) : "")}
            onFocus={() => !phone && setPhone("+7")}
            placeholder="+7 (___) ___-__-__"
            inputMode="tel"
            autoComplete="tel"
          />
          {phoneErr && <p className="err-text">{phoneErr}</p>}
        </div>
        <div className="field-full">
          <span className="label">Как удобнее связаться</span>
          <div className="slots slots-ch">
            {CHANNELS.map((ch) => (
              <button key={ch} type="button" className={`slot${channel === ch ? " on" : ""}`} style={{ minWidth: 0 }} onClick={() => setChannel(ch)}>
                <span>{ch}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="field-full">
          <label className="label" htmlFor="comment">
            {tab === "lead" ? "Ваш вопрос" : "Комментарий"} {tab === "trial" && <small>необязательно</small>}
          </label>
          <textarea
            id="comment"
            className="input"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={tab === "lead" ? "Например: есть ли группа для ребёнка 7 лет без опыта? Можно ли прийти с братом?" : "Например: ребёнку 8 лет, раньше не занимался"}
          />
        </div>
      </div>
    </section>
  );

  return (
    <>
      <div className="book-tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === "trial"} className={tab === "trial" ? "on" : ""} onClick={() => setTab("trial")}>
          {trialLabel}
        </button>
        <button type="button" role="tab" aria-selected={tab === "lead"} className={tab === "lead" ? "on" : ""} onClick={() => setTab("lead")}>
          Задать вопрос
        </button>
      </div>

      <div className="book">
        <div>
          {tab === "trial" && (
            <section className="step">
              <div className="step-head">
                <i>1</i>
                <h2>Выберите день и время</h2>
              </div>
              <span className="label">{month}</span>
              <div className="dates">
                <button type="button" className="dates-arrow" aria-label="Раньше" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                  <IChevron dir="left" />
                </button>
                {shown.map((d, k) => {
                  const i = page * VISIBLE + k;
                  return (
                    <button
                      key={i}
                      type="button"
                      className={`date${date === i ? " on" : ""}`}
                      disabled={!open(d)}
                      onClick={() => {
                        setDate(date === i ? null : i);
                        setPart(null);
                      }}
                      title={open(d) ? dayLong(d) : "Клуб не работает"}
                    >
                      <small>{WD[d.getDay()]}</small>
                      <span>{d.getDate()}</span>
                    </button>
                  );
                })}
                <button type="button" className="dates-arrow" aria-label="Позже" disabled={(page + 1) * VISIBLE >= days.length} onClick={() => setPage((p) => p + 1)}>
                  <IChevron />
                </button>
              </div>
              {sel && (
                <div style={{ marginTop: 24 }}>
                  <span className="label">Время</span>
                  <div className="slots">
                    {PARTS.map((p) => {
                      const free = partFree(sel, p);
                      return (
                        <button key={p.id} type="button" className={`slot${part === p.id ? " on" : ""}`} disabled={!free} onClick={() => setPart(part === p.id ? null : p.id)}>
                          <span>{p.label}</span>
                          <small>{free ? `${p.from}:00–${p.to}:00` : "нет мест"}</small>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>
          )}
          {contacts(tab === "trial" ? 2 : 1)}
        </div>

        <aside className="summary">
          {tab === "trial" ? (
            <>
              <div className="sum-row">
                <small>Услуга</small>
                <span>{club.trial ? "Пробное занятие" : "Разовое занятие"}</span>
              </div>
              <div className="sum-row">
                <small>Дата и время</small>
                <span key={`${sel}-${part}`}>{sel ? `${dayLong(sel)}, ${part ? partText(part) : "время уточнит клуб"}` : "Не выбраны — клуб позвонит и предложит"}</span>
              </div>
              <div className="sum-sep" />
              <div className="sum-cost">
                <span>Стоимость</span>
                {club.trial ? <span className="free">Бесплатно</span> : <span>{rub(club.price)}</span>}
              </div>
              <button type="button" className="btn btn-primary btn-lg btn-block" onClick={submit} disabled={sending} aria-busy={sending}>
                {sending ? "Отправляем…" : trialLabel}
              </button>
              <p className="sum-note">
                Клуб подтвердит запись в течение часа. Нажимая кнопку, вы соглашаетесь на <a href="#" onClick={(e) => e.preventDefault()}>обработку персональных данных</a>
              </p>
            </>
          ) : (
            <>
              <div className="sum-row">
                <small>Ответ</small>
                <span key={channel}>{channel}</span>
              </div>
              <div className="sum-sep" />
              <button type="button" className="btn btn-primary btn-lg btn-block" onClick={submit} disabled={sending} aria-busy={sending}>
                {sending ? "Отправляем…" : "Отправить вопрос"}
              </button>
              <p className="sum-note">
                Нажимая кнопку, вы соглашаетесь на <a href="#" onClick={(e) => e.preventDefault()}>обработку персональных данных</a>
              </p>
            </>
          )}
        </aside>
      </div>
    </>
  );
}
