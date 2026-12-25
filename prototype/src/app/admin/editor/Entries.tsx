import { ResponsiveDialog } from "@/components/ResponsiveDialog";
import { Photo } from "@/components/Photo";
import DeleteDialog from "../DeleteDialog";
import { TimeField } from "./TimeField";
import { LimitedInput, LimitedTextarea } from "./Limited";
import { asset } from "@/lib/base";
import { Select } from "../Select";
import { AgeField, validAgeRange } from "./AgeField";
import {
  Fragment,
  useImperativeHandle,
  useRef,
  useState,
  type RefObject,
} from "react";
import { Button, CloseButton } from "@/components/Button";
import { closeDialog } from "../motion";
import { days } from "@/lib/profile";
import { plural, rub } from "@/lib/format";
import { schedule, serviceLabel, weekdays } from "./presentation";
import { readPhoto } from "./photos";
import { media, type Club, type Entry } from "../model";

const labels = {
  team: [
    "Новый сотрудник",
    "Имя и фамилия",
    "Должность",
    "Опыт, лет",
    "Образование",
    "О сотруднике",
  ],
  services: [
    "Новая услуга",
    "Название",
    "Короткое описание",
    "Цена, ₽",
    "Сколько занятий",
    "Преподаватель",
  ],
  lessons: [
    "Занятие в расписании",
    "Услуга",
    "Дни недели",
    "Начало",
    "Окончание",
    "Возраст от",
    "До",
    "Преподаватель",
  ],
};
const serviceFields: Record<
  string,
  { label: string; placeholder: string; hint: string }
> = {
  Название: {
    label: "Направление",
    placeholder: "Робототехника",
    hint: "Название направления родители увидят в карточке и расписании.",
  },
  "Короткое описание": {
    label: "Особенности занятий",
    placeholder: "Абонемент на месяц",
    hint: "Например, разовое занятие, абонемент на месяц или группа для продолжающих.",
  },
};

type Kind = keyof typeof labels;
export type AddTeacher = (onSaved: (id: string) => void) => void;
export default function Entries({
  addTeacher,
  kind,
  club,
  update,
  onNotice,
}: {
  addTeacher: RefObject<AddTeacher | null>;
  onNotice: (message: string | null) => void;
  kind: Kind;
  club: Club;
  update: (data: Partial<Club>) => void;
}) {
  const Fields = kind === "team" ? "div" : Fragment;
  const dialog = useRef<HTMLDialogElement>(null);
  const [entry, setEntry] = useState<Entry>({ id: "", fields: {} });
  const list = club[kind];
  const [deleting, setDeleting] = useState<Entry | null>(null);
  const [uploading, setUploading] = useState(false);
  const [sort, setSort] = useState({ index: 0, dir: 1 });
  const editing = list.some((r) => r.id === entry.id);
  function actions(item: Entry) {
    return (
      <span className="cab-tools">
        <button aria-label="Редактировать запись" onClick={() => edit(item)}>
          <img src={media("edit.svg")} width={20} height={20} alt="" />
        </button>
        <button
          className="cab-delete"
          aria-label="Удалить запись"
          onClick={() => remove(item)}
        >
          <img src={media("delete.svg")} width={20} height={20} alt="" />
        </button>
      </span>
    );
  }
  function edit(item?: Entry) {
    if (kind === "lessons" && !club.services.length) {
      onNotice("Сначала добавьте услугу");
      return;
    }
    onNotice(null);
    setEntry(item ?? { id: crypto.randomUUID(), fields: {} });
    requestAnimationFrame(() => {
      dialog.current?.showModal();
      dialog.current?.scrollTo(0, 0);
    });
  }
  const onTeacherSaved = useRef<((id: string) => void) | null>(null);
  useImperativeHandle(kind === "team" ? addTeacher : null, () => (onSaved) => {
    onTeacherSaved.current = onSaved;
    edit();
  });
  const fields = entry.fields;
  function set(key: string, value: string) {
    setEntry((old) => ({
      ...old,
      fields: {
        ...old.fields,
        [key]: value,
        ...(key === "Услуга"
          ? {
              Преподаватель:
                club.services.find((s) => s.id === value)?.fields[
                  "Преподаватель"
                ] || "",
            }
          : {}),
      },
    }));
  }
  function remove(item: Entry) {
    if (
      [...club.services, ...club.lessons].some((row) =>
        [row.fields["Услуга"], row.fields["Преподаватель"]].includes(item.id),
      )
    ) {
      onNotice("Сначала измените связанные услуги или занятия.");
      return;
    }
    setDeleting(item);
  }
  const rows =
    kind === "lessons"
      ? schedule(club).sort(
          (a, b) =>
            String(a.row[sort.index]).localeCompare(
              String(b.row[sort.index]),
              "ru",
              { numeric: true },
            ) * sort.dir,
        )
      : [];
  return (
    <>
      {deleting && (
        <DeleteDialog
          title={
            kind === "lessons"
              ? "Удалить занятие из расписания?"
              : kind === "services"
                ? `Удалить услугу «${deleting.fields["Название"]}»?`
                : `Удалить сотрудника «${deleting.fields["Имя и фамилия"]}»?`
          }
          description={
            kind === "services"
              ? "Её не получится восстановить"
              : "Его не получится восстановить"
          }
          onClose={() => setDeleting(null)}
          onDelete={() =>
            update({ [kind]: list.filter((row) => row.id !== deleting.id) })
          }
        />
      )}
      {rows.length > 0 && (
        <div className="cab-schedule">
          <table>
            <thead>
              <tr>
                {[
                  "День",
                  "Время",
                  "Занятие",
                  "Возраст, лет",
                  "Преподаватель",
                ].map((label, i) => (
                  <th key={label}>
                    <button
                      onClick={() =>
                        setSort({
                          index: i,
                          dir: sort.index === i ? -sort.dir : 1,
                        })
                      }
                    >
                      {label}{" "}
                      {sort.index === i ? (sort.dir === 1 ? "↑" : "↓") : "↕"}
                    </button>
                  </th>
                ))}
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ entry: item, row: [day, ...rest] }) => (
                <tr key={item.id + day}>
                  <td>{days[day]}</td>
                  {rest.map((cell, i) => (
                    <td key={i}>{cell}</td>
                  ))}
                  <td>{actions(item)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {kind !== "lessons" && list.length > 0 && (
        <div className="cab-entry-list">
          {list.map((item) => {
            const f = item.fields;
            return (
              <div className="cab-entry" key={item.id}>
                {kind === "team" && (
                  <Photo
                    className="cab-avatar"
                    width={64}
                    height={64}
                    src={f["Фото"] || asset("/club/avatar.svg")}
                    alt=""
                  />
                )}
                <button className="cab-entry-name" onClick={() => edit(item)}>
                  <strong>{f[labels[kind][1]]}</strong>
                  <small>{f[labels[kind][2]]}</small>
                </button>
                {kind === "services" && (
                  <span className="cab-cost">
                    <strong>{rub(+f["Цена, ₽"])}</strong>
                    <small>
                      за {f["Сколько занятий"]}{" "}
                      {plural(
                        +f["Сколько занятий"],
                        "занятие",
                        "занятия",
                        "занятий",
                      )}
                    </small>
                  </span>
                )}
                {actions(item)}
              </div>
            );
          })}
        </div>
      )}
      <Button variant="link" onClick={() => edit()}>
        {kind === "lessons" ? "Добавить занятие" : "Добавить"}
      </Button>
      <ResponsiveDialog
        className={"cab-dialog cab-" + kind}
        ref={dialog}
        onClose={() => {
          onTeacherSaved.current = null;
          onNotice(null);
        }}
        onCancel={(event) => {
          event.preventDefault();
          closeDialog(dialog.current);
        }}
        aria-label={labels[kind][0]}
      >
        <CloseButton onClick={() => closeDialog(dialog.current)} />
        <form
          key={entry.id}
          onInvalid={(event) => {
            event.preventDefault();
            onNotice(
              "Заполните обязательные поля и проверьте введённые значения",
            );
          }}
          onSubmit={(e) => {
            e.preventDefault();
            if (
              kind === "lessons" &&
              (!fields["Услуга"] ||
                !fields["Возраст от"] ||
                !fields["До"] ||
                !fields["Дни недели"] ||
                fields["Начало"] >= fields["Окончание"] ||
                !validAgeRange(fields["Возраст от"], fields["До"]))
            ) {
              onNotice("Проверьте услугу, дни недели, время и возраст");
              return;
            }
            update({
              [kind]: editing
                ? list.map((r) => (r.id === entry.id ? entry : r))
                : [...list, entry],
            });
            onTeacherSaved.current?.(entry.id);
            closeDialog(dialog.current);
          }}
        >
          <h2>{editing ? "Редактирование" : labels[kind][0]}</h2>
          <Fields>
            {kind === "team" && (
              <div>
                Фотография
                <div className="cab-photos">
                  {fields["Фото"] ? (
                    <div>
                      <Photo src={fields["Фото"]} alt="Фото сотрудника" />
                      <button
                        type="button"
                        className="cab-delete"
                        aria-label="Удалить фото сотрудника"
                        onClick={() => set("Фото", "")}
                      >
                        <img src={media("delete.svg")} alt="" />
                      </button>
                    </div>
                  ) : (
                    <label aria-busy={uploading}>
                      <img
                        width="28"
                        height="28"
                        src={media("imgIconUpload.svg")}
                        alt=""
                      />
                      <input
                        disabled={uploading}
                        aria-label="Фото сотрудника"
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setUploading(true);
                          try {
                            const photo = await readPhoto(file);
                            setEntry((old) =>
                              old.id === entry.id
                                ? {
                                    ...old,
                                    fields: { ...old.fields, Фото: photo },
                                  }
                                : old,
                            );
                          } catch {
                            onNotice("Не удалось загрузить фото");
                          } finally {
                            setUploading(false);
                          }
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>
            )}
            {labels[kind].slice(1).map((key) => {
              const options =
                key === "Услуга"
                  ? club.services
                  : key === "Преподаватель"
                    ? club.team
                    : null;
              if (key === "Дни недели")
                return (
                  <div key={key}>
                    {key}
                    <div className="cab-options">
                      {weekdays.map((day) => {
                        const days = fields[key]?.split(", ") || [];
                        return (
                          <button
                            type="button"
                            key={day}
                            aria-pressed={days.includes(day)}
                            onClick={() =>
                              set(
                                key,
                                (days.includes(day)
                                  ? days.filter((d) => d !== day)
                                  : [...days, day]
                                ).join(", "),
                              )
                            }
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              if (key === "О сотруднике")
                return (
                  <label key={key}>
                    Дополнительная информация
                    <LimitedTextarea
                      maxLength={1000}
                      placeholder="Расскажите об опыте, достижениях и подходе к работе с детьми"
                      rows={3}
                      value={fields[key] || ""}
                      onChange={(e) => set(key, e.target.value)}
                    />
                  </label>
                );
              if (key === "Возраст от" || key === "До")
                return (
                  <AgeField
                    key={key}
                    label={key}
                    required
                    value={fields[key]}
                    onChange={(value) => set(key, value)}
                  />
                );
              if (key === "Начало" || key === "Окончание") {
                return (
                  <TimeField
                    key={key}
                    label={key}
                    value={fields[key] || ""}
                    after={key === "Окончание" ? fields["Начало"] : undefined}
                    onChange={(value) => set(key, value)}
                  />
                );
              }
              const type = ["Цена, ₽", "Сколько занятий", "Опыт, лет"].includes(
                key,
              )
                ? "number"
                : "text";
              return (
                <label
                  key={key}
                  className={
                    ["Цена, ₽", "Сколько занятий"].includes(key)
                      ? "cab-half"
                      : ""
                  }
                >
                  {kind === "services"
                    ? (serviceFields[key]?.label ?? key)
                    : key}
                  {options ? (
                    <Select
                      label={key}
                      value={fields[key] || ""}
                      required={key === "Услуга"}
                      onChange={(value) => set(key, value)}
                      placeholder="Выберите из списка"
                      emptyAction={
                        key === "Преподаватель"
                          ? {
                              label: "Добавьте преподавателя",
                              onClick: () =>
                                addTeacher.current?.((id) => set(key, id)),
                            }
                          : undefined
                      }
                      options={options.map((o) => ({
                        value: o.id,
                        label:
                          key === "Услуга"
                            ? serviceLabel(o)
                            : o.fields["Имя и фамилия"],
                      }))}
                    />
                  ) : (
                    <LimitedInput
                      aria-label={
                        kind === "services"
                          ? (serviceFields[key]?.label ?? key)
                          : key
                      }
                      maxLength={
                        type === "text"
                          ? ((
                              {
                                Должность: 100,
                                "Короткое описание": 160,
                                Образование: 200,
                              } as Record<string, number>
                            )[key] ?? 80)
                          : undefined
                      }
                      required={
                        ![
                          "Опыт, лет",
                          "Образование",
                          "Короткое описание",
                        ].includes(key)
                      }
                      placeholder={
                        (kind === "services" &&
                          serviceFields[key]?.placeholder) ||
                        (
                          {
                            Название: "Робототехника",
                            "Короткое описание": "Тип или особенности занятий",
                            "Цена, ₽": "4800",
                            "Сколько занятий": "8",
                            "Имя и фамилия": "Введите имя и фамилию",
                            Должность: "Введите должность",
                            "Опыт, лет": "Введите количество лет",
                            Образование:
                              "Введите учебное заведение и специальность",
                          } as Record<string, string>
                        )[key]
                      }
                      type={type}
                      min={
                        type === "number"
                          ? key === "Сколько занятий"
                            ? 1
                            : 0
                          : undefined
                      }
                      value={fields[key] || ""}
                      onChange={(e) => set(key, e.target.value)}
                    />
                  )}
                  {kind === "services" && serviceFields[key] && (
                    <small className="service-field-hint">
                      {serviceFields[key].hint}
                    </small>
                  )}
                </label>
              );
            })}
          </Fields>
          <Button
            type="submit"
            disabled={
              uploading ||
              (kind === "team" &&
                (!fields["Имя и фамилия"]?.trim() ||
                  !fields["Должность"]?.trim()))
            }
          >
            {editing
              ? "Сохранить"
              : kind === "lessons"
                ? "Сохранить занятие"
                : kind === "services"
                  ? "Добавить услугу"
                  : "Добавить сотрудника"}
          </Button>
        </form>
      </ResponsiveDialog>
    </>
  );
}
