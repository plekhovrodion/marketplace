import { ResponsiveDialog } from "@/components/ResponsiveDialog";
import { demoMode, useOwner } from "@/app/admin/Session";
import { useMobile } from "@/lib/useMobile";
import { IClose } from "@/components/icons";
import { Photo } from "@/components/Photo";
import { LimitedInput, LimitedTextarea } from "./Limited";
import { AgeField, validAgeRange } from "./AgeField";
import Address from "./Address";
import { useClubPoints } from "../clubPoint";
import Preview from "./Preview";
import Contacts from "./Contacts";
import SortablePhotos from "./SortablePhotos";
import { readPhoto } from "./photos";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, BackButton } from "@/components/Button";
import { closeDialog } from "../motion";
import { asset, clubHref } from "@/lib/base";
import { Combobox } from "@/components/Combobox";

import { listUrl, publicationId, media, save, type Club } from "../model";
import Entries, { type AddTeacher } from "./Entries";

import { directions, directionKey, matchesDirection } from "./directions";

const sections = [
  "Название",
  "Фотографии",
  "Ключевые слова",
  "Данные",
  "Пробное занятие",
  "Спецпредложение",
  "Контакты",
  "Услуги",
  "Команда",
  "Расписание",
  "Описание",
];

export default function Editor({
  initial,
  empty,
}: {
  initial: Club;
  empty: boolean;
}) {
  const owner = useOwner();
  const mobile = useMobile();
  const [activeSection, setActiveSection] = useState(0);
  const router = useRouter();
  const [club, setClub] = useState(() => ({
    ...initial,
    // Older drafts stored the first offer separately.
    offer: "",
    offers: [initial.offer, ...(initial.offers ?? [])].filter((value) =>
      value?.trim(),
    ),
  }));
  const latest = useRef(club);
  const addTeacher = useRef<AddTeacher | null>(null);
  const getPoint = useClubPoints();
  const point = getPoint(club);
  const [status, setStatus] = useState("Изменения сохранены");
  const [invalid, setInvalid] = useState(false);
  const [preview, setPreview] = useState(false);
  const [notice, setNotice] = useState<{ message: string } | null>(null);
  function notify(message: string | null) {
    setNotice(message ? { message } : null);
  }
  const toast = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!notice) return;
    toast.current?.showPopover();
    const timer = window.setTimeout(() => setNotice(null), 3200);
    return () => clearTimeout(timer);
  }, [notice]);
  const scrollPosition = useRef(0);
  function togglePreview() {
    if (!preview && !validate()) return;
    if (!preview) scrollPosition.current = window.scrollY;
    setPreview(!preview);
    requestAnimationFrame(() =>
      window.scrollTo({
        top: preview ? scrollPosition.current : 0,
        behavior: "instant",
      }),
    );
  }
  const [dragging, setDragging] = useState(false);
  const [upload, setUpload] = useState<"cover" | "photos" | null>(null);
  useEffect(() => {
    if (!mobile || preview) return;
    const parts = sections.map((_, i) => document.getElementById("part-" + i));
    const nav = document.querySelector(".cab-index");
    const update = () => {
      const top = (nav?.getBoundingClientRect().bottom ?? 120) + 20;
      let current = 0;
      parts.forEach((part, i) => {
        if (part && part.getBoundingClientRect().top <= top) current = i;
      });
      const atEnd =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 2;
      setActiveSection(atEnd ? parts.length - 1 : current);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [mobile, preview]);

  useEffect(() => {
    if (!mobile || preview) return;
    const item = document.getElementById("editor-tab-" + activeSection);
    const nav = item?.parentElement;
    if (!nav || !item) return;
    nav.scrollTo({
      left: item.offsetLeft - (nav.clientWidth - item.offsetWidth) / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }, [activeSection, mobile, preview]);

  const loading = upload !== null;
  const [submitting, setSubmitting] = useState(false);
  const publication = useRef<HTMLDialogElement>(null);
  const [clubUrl, setClubUrl] = useState("");
  const publicId = publicationId(empty, club.id, owner);
  const [copyText, setCopyText] = useState("");
  const linkField = useRef<HTMLInputElement>(null);

  const pending = useRef(Promise.resolve(true));
  function update(data: Partial<Club>) {
    const next = { ...latest.current, status: "Черновик", ...data };
    latest.current = next;
    setClub(next);
    setStatus("Сохраняем…");
    pending.current = pending.current
      .then(async () => {
        if (latest.current === next)
          await save(empty, next.id, next, false, owner);
      })
      .then(() => {
        if (latest.current === next) setStatus("Изменения сохранены");
        return true;
      })
      .catch(() => {
        setStatus("Не удалось сохранить изменения");
        return false;
      });
    return pending.current;
  }
  async function back() {
    if (preview) {
      togglePreview();
      return;
    }
    if (loading) return;
    if (await pending.current) router.push(listUrl(empty));
  }
  const requested = club.directionRequests ?? [];
  const ageValid = validAgeRange(club.minAge, club.maxAge);
  const complete = [
    !!club.name.trim(),
    !!club.cover,
    !!club.keywords.length,
    !!club.address.trim() && !!point && !!club.directions.length && ageValid,
    !!club.trial && (club.trial !== "Платное" || +club.trialPrice > 0),
    club.offers.some((value) => value.trim()),
    !!club.contacts.some((c) => c.value),
    !!club.services.length,
    !!club.team.length,
    !!club.lessons.length,
    !!club.description,
  ];
  function missingRequired(i: number) {
    return !complete[i] && (i < 4 || (i === 4 && club.trial === "Платное"));
  }
  function showError(i: number) {
    return invalid && missingRequired(i);
  }
  function jump(i: number) {
    if (i === 9 && !club.services.length) {
      notify("Сначала добавьте услугу");
      return false;
    }
    setNotice(null);
    setActiveSection(i);
    document.getElementById("part-" + i)?.scrollIntoView({ block: "start" });
    return true;
  }
  function validate() {
    if (loading || submitting) return false;
    const first = complete.findIndex((_, i) => missingRequired(i));
    if (first === -1) return true;
    setInvalid(true);
    setPreview(false);
    requestAnimationFrame(() => jump(first));
    return false;
  }
  async function publish() {
    if (!validate()) return;
    setSubmitting(true);
    const submitted = { ...latest.current, point, status: "Опубликовано" };
    setStatus("Публикуем…");
    try {
      if (!(await pending.current)) throw new Error("Ошибка сохранения");
      await save(empty, submitted.id, submitted, true, owner);
      latest.current = submitted;
      setClub(submitted);
      setStatus("Изменения сохранены");
      const url = new URL(asset(clubHref(publicId)), window.location.origin);
      setClubUrl(url.href);
      publication.current?.showModal();
    } catch {
      setStatus("Не удалось опубликовать кружок. Попробуйте ещё раз");
    } finally {
      setSubmitting(false);
    }
  }
  function priceField(
    key: "price" | "trialPrice",
    label: string,
    unit: string,
  ) {
    return (
      <label className="cab-price-field">
        {label}
        <span>
          <input
            aria-label={label}
            type="number"
            aria-invalid={key === "trialPrice" && showError(4)}
            min={key === "trialPrice" ? 1 : 0}
            placeholder={
              key === "trialPrice" ? "Например, 500" : "Например, 800"
            }
            value={club[key]}
            onChange={(e) =>
              update({ [key]: +e.target.value < 0 ? "" : e.target.value })
            }
          />
          <span aria-hidden="true">{unit}</span>
        </span>
      </label>
    );
  }
  function options(key: keyof Club, values: string[]) {
    return (
      <div className="cab-options">
        {values.map((value) => (
          <button
            key={value}
            aria-pressed={club[key] === value}
            onClick={() => update({ [key]: club[key] === value ? "" : value })}
          >
            {value}
          </button>
        ))}
      </div>
    );
  }
  async function uploadPhotos(cover: boolean, files: File[]) {
    if (loading) return;
    const items = latest.current.photos;
    if (!files.length) return;
    if (
      (!cover && files.length + items.length > 20) ||
      files.some((f) => !/^image\/(png|jpeg|webp)$/.test(f.type))
    ) {
      notify(
        cover
          ? "Выберите фотографию JPEG, PNG или WebP"
          : "Выберите до 20 фотографий JPEG, PNG или WebP",
      );
      return;
    }
    setUpload(cover ? "cover" : "photos");
    try {
      const images: string[] = [];
      for (const file of files) images.push(await readPhoto(file));
      await update(
        cover
          ? { cover: images[0] }
          : { photos: [...latest.current.photos, ...images] },
      );
    } catch {
      notify("Не удалось прочитать фотографии");
    } finally {
      setUpload(null);
    }
  }
  function reorderPhoto(from: number, to: number) {
    const photos = [...latest.current.photos];
    if (loading || from === to || !photos[from] || !photos[to]) return;
    photos.splice(to, 0, ...photos.splice(from, 1));
    void update({ photos });
  }
  function photos(cover: boolean) {
    const items = cover ? (club.cover ? [club.cover] : []) : club.photos;
    const uploader = items.length < (cover ? 1 : 20) && (
      <label aria-busy={upload === (cover ? "cover" : "photos")}>
        <img src={media("imgIconUpload.svg")} alt="" width="24" height="24" />
        <input
          type="file"
          aria-label={cover ? "Загрузить обложку" : "Добавить фотографии"}
          accept="image/png,image/jpeg,image/webp"
          multiple={!cover}
          disabled={loading}
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            e.target.value = "";
            void uploadPhotos(cover, files);
          }}
        />
      </label>
    );
    return (
      <div
        className="cab-photos"
        data-dragging={!cover && dragging}
        onDragOver={(e) => {
          if (cover || loading || !e.dataTransfer.types.includes("Files"))
            return;
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null))
            setDragging(false);
        }}
        onDrop={(e) => {
          if (cover) return;
          e.preventDefault();
          setDragging(false);
          if (!loading)
            void uploadPhotos(false, Array.from(e.dataTransfer.files));
        }}
      >
        {cover ? (
          <>
            {uploader}
            {items.map((url) => (
              <div key={url}>
                <Photo alt="Обложка кружка" src={url} />
                <button
                  type="button"
                  className="cab-delete"
                  aria-label="Удалить обложку"
                  disabled={loading}
                  onClick={() => update({ cover: "" })}
                >
                  <img
                    src={media("delete.svg")}
                    width={20}
                    height={20}
                    alt=""
                  />
                </button>
              </div>
            ))}
          </>
        ) : (
          <SortablePhotos
            photos={items}
            disabled={loading}
            upload={uploader}
            onMove={reorderPhoto}
            onDelete={(i) =>
              update({
                photos: latest.current.photos.filter((_, n) => n !== i),
              })
            }
          />
        )}
      </div>
    );
  }
  function tags(key: "keywords" | "directions") {
    return (
      <div className="cab-options">
        {club[key].map((tag) => (
          <button
            key={tag}
            onClick={() =>
              update({ [key]: club[key].filter((v) => v !== tag) })
            }
          >
            {tag} <IClose />
          </button>
        ))}
      </div>
    );
  }
  const [keyword, setKeyword] = useState("");
  function addKeyword(field: HTMLInputElement) {
    const word = field.value.trim();
    if (
      word &&
      !latest.current.keywords.includes(word) &&
      latest.current.keywords.length < 5
    )
      update({ keywords: [...latest.current.keywords, word] });
    setKeyword("");
  }
  const blocks = [
    <LimitedInput
      maxLength={80}
      aria-label="Название кружка"
      className="cab-name"
      placeholder="Введите название кружка"
      value={club.name}
      onChange={(e) => update({ name: e.target.value })}
    />,
    <>
      <div>
        <strong>Обложка</strong>
        {photos(true)}
      </div>
      <div>
        <strong>Дополнительные фотографии</strong>
        <small>Не более 20 фотографий</small>
        {photos(false)}
      </div>
    </>,
    <>
      <small>
        Укажите до 5 ключевых слов, чтобы родителям было проще найти кружок
      </small>
      <div className="cab-tags">
        {tags("keywords")}
        {club.keywords.length < 5 && (
          <LimitedInput
            maxLength={30}
            aria-label="Ключевые слова"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Введите слово и нажмите Enter"
            onBlur={(e) => addKeyword(e.currentTarget)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addKeyword(e.currentTarget);
            }}
          />
        )}
      </div>
    </>,
    <>
      <div className="cab-hours">
        <label>
          Время работы
          <LimitedInput
            maxLength={100}
            value={club.hours}
            placeholder="Ежедневно 10:00–18:00"
            onChange={(e) => update({ hours: e.target.value })}
          />
        </label>
      </div>
      <Address
        club={{ ...club, point }}
        update={update}
        invalid={invalid && (!club.address.trim() || !point)}
      />
      {invalid && !!club.address.trim() && !point && (
        <small role="alert">
          Выберите адрес из списка или поставьте метку на карте.
        </small>
      )}
      <div>
        <strong>Направления</strong>
        <small>Не более 3 направлений</small>
        <div
          role="group"
          aria-label="Направления"
          aria-invalid={invalid && !club.directions.length}
          className={
            "cab-tags" + (club.directions.length === 3 ? " is-full" : "")
          }
        >
          {tags("directions")}
          <Combobox
            label="Направления"
            options={
              club.directions.length < 3
                ? directions
                : directions.filter((d) => club.directions.includes(d.name))
            }
            placeholder={
              club.directions.length === 3 ? "" : "Выберите направление"
            }
            maxLength={80}
            matchesQuery={matchesDirection}
            empty={
              club.directions.length === 3
                ? "Выбрано 3 направления. Уберите одно, чтобы выбрать другое"
                : "Такого направления нет"
            }
            emptyAction={
              club.directions.length === 3
                ? undefined
                : (name) => {
                    if (
                      requested.some(
                        (item) => directionKey(item) === directionKey(name),
                      )
                    ) {
                      return { label: "Заявка уже сохранена" };
                    }
                    return {
                      label: "Оставить заявку",
                      onSelect: () =>
                        update({ directionRequests: [...requested, name] }),
                    };
                  }
            }
            selected={club.directions}
            onToggle={(v) =>
              update({
                directions: club.directions.includes(v)
                  ? club.directions.filter((d) => v !== d)
                  : [...club.directions, v],
              })
            }
            renderOption={(x) => x.name}
          />
        </div>
        {requested.length > 0 && (
          <small className="cab-requested" role="status">
            {requested.length === 1 ? "Заявка сохранена" : "Заявки сохранены"} ·{" "}
            {requested.join(", ")}
          </small>
        )}
      </div>
      <div>
        <strong>Возраст детей</strong>
        <div className="cab-pair" aria-invalid={invalid && !ageValid}>
          <AgeField
            label="Возраст от"
            value={club.minAge}
            onChange={(minAge) => update({ minAge })}
          />
          <AgeField
            label="До"
            value={club.maxAge}
            onChange={(maxAge) => update({ maxAge })}
          />
        </div>
      </div>
      <div>
        <strong>Для кого</strong>
        {options("audience", ["Мальчики и девочки", "Мальчики", "Девочки"])}
      </div>
      <div>
        <strong>Как проходят занятия</strong>
        {options("format", ["В группах", "Индивидуально"])}
        {club.format === "В группах" && (
          <label className="cab-capacity">
            Количество человек в группе
            <input
              type="number"
              min="1"
              placeholder="Например, 10"
              value={club.capacity ?? ""}
              onChange={(e) =>
                update({ capacity: +e.target.value < 0 ? "" : e.target.value })
              }
            />
          </label>
        )}
      </div>
      <div>
        <strong>Где проходят занятия</strong>
        {options("location", ["Онлайн", "Очно"])}
      </div>
      {priceField("price", "Минимальная стоимость занятия", "₽ за занятие")}
    </>,
    <>
      {options("trial", ["Бесплатное", "Платное"])}
      {invalid && club.trial === "Платное" && !(+club.trialPrice > 0) && (
        <p role="alert">Укажите стоимость пробного занятия</p>
      )}
      {club.trial === "Платное" &&
        priceField("trialPrice", "Стоимость пробного", "₽")}
    </>,
    <>
      {club.offers.map((offer, i, all) => (
        <div key={i} className="cab-entry">
          <LimitedInput
            maxLength={160}
            aria-label={"Специальное предложение " + (i + 1)}
            placeholder="Например, скидка на абонемент"
            value={offer}
            onChange={(e) =>
              update({
                offers: all.map((v, j) => (i === j ? e.target.value : v)),
              })
            }
          />
          <button
            className="cab-delete"
            aria-label="Удалить предложение"
            onClick={() => update({ offers: all.filter((_, j) => i !== j) })}
          >
            <img src={media("delete.svg")} alt="" />
          </button>
        </div>
      ))}
      <Button
        variant="link"
        onClick={() => {
          update({ offers: [...club.offers, ""] });
          requestAnimationFrame(() =>
            document
              .querySelectorAll<HTMLInputElement>("#part-5 input")
              [club.offers.length]?.focus(),
          );
        }}
      >
        Добавить
      </Button>
    </>,
    <Contacts
      contacts={club.contacts}
      change={(contacts) => update({ contacts })}
    />,
    ...(["services", "team", "lessons"] as const).map((kind) => (
      <Entries
        addTeacher={addTeacher}
        key={kind}
        kind={kind}
        club={club}
        update={update}
        onNotice={notify}
      />
    )),
    <LimitedTextarea
      maxLength={2000}
      aria-label="Описание"
      rows={6}
      value={club.description}
      placeholder="Расскажите о кружке"
      onChange={(e) => update({ description: e.target.value })}
    />,
  ];
  return (
    <>
      <ResponsiveDialog
        className="cab-dialog cab-publication"
        ref={publication}
        aria-labelledby="publication-title"
        onCancel={(event) => {
          event.preventDefault();
          closeDialog(publication.current);
        }}
        onClose={() => setCopyText("")}
      >
        <Button
          variant="plain"
          className="modal-close"
          aria-label="Закрыть"
          onClick={() => closeDialog(publication.current)}
        >
          <img src={asset("/club/close.svg")} alt="" />
        </Button>
        <img src={media("publication-success.svg")} alt="" />
        <h2 id="publication-title">Публикация прошла успешно</h2>
        {demoMode && (
          <p className="muted">
            В деморежиме кружок доступен по ссылке и на карте только в этом
            браузере.
          </p>
        )}
        <div className="cab-publication-field">
          <label htmlFor="published-link">Ссылка на страницу кружка</label>
          <div>
            <input
              ref={linkField}
              id="published-link"
              readOnly
              value={clubUrl}
              onFocus={(event) => event.target.select()}
            />
            <Button
              variant="plain"
              aria-label="Скопировать ссылку"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(clubUrl);
                  setCopyText("Ссылка скопирована");
                } catch {
                  linkField.current?.select();
                  setCopyText("Скопируйте выделенную ссылку вручную");
                }
              }}
            >
              <img src={media("publication-copy.svg")} alt="" />
            </Button>
          </div>
          {copyText && <small role="status">{copyText}</small>}
        </div>
        <a
          className="btn btn-primary btn-block"
          href={clubUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Открыть страницу
        </a>
      </ResponsiveDialog>
      <header className="cab-top" inert={submitting}>
        <BackButton
          label={preview ? "К редактированию" : "Мои кружки"}
          onClick={back}
        />
        <div className="cab-editor-controls">
          <div className="cab-editor-meta">
            <small
              className={
                status.startsWith("Не удалось") ? "cab-save-error" : undefined
              }
              role="status"
              key={status}
            >
              {loading ? "Загрузка…" : status}
            </small>
            <span className="cab-badge" data-status={club.status}>
              {club.status}
            </span>
          </div>
          <div className="cab-actions">
            <Button variant="gray" onClick={togglePreview}>
              {preview ? "Редактировать" : "Предпросмотр"}
            </Button>
            <Button onClick={publish}>Опубликовать</Button>
          </div>
        </div>
      </header>
      {preview ? (
        <Preview club={{ ...club, point }} />
      ) : (
        <div className="cab-shell" inert={submitting}>
          {notice && (
            <div
              ref={toast}
              popover="manual"
              className="cab-toast"
              role="status"
            >
              {notice.message}
            </div>
          )}
          <nav className="cab-index" aria-label="Разделы редактирования">
            {sections.map((s, i) => (
              <button
                key={s}
                id={"editor-tab-" + i}
                data-error={showError(i)}
                data-active={activeSection === i}
                aria-current={
                  mobile && activeSection === i ? "location" : undefined
                }
                aria-controls={"part-" + i}
                onClick={() => jump(i)}
              >
                {s}
                <b>
                  {complete[i] ? (
                    <img
                      src={media("complete.svg")}
                      width={24}
                      height={24}
                      alt="Заполнено"
                    />
                  ) : showError(i) ? (
                    "!"
                  ) : (
                    ""
                  )}
                </b>
              </button>
            ))}
          </nav>
          <main className="cab-form">
            {blocks.map((block, i) => (
              <section
                id={"part-" + i}
                key={i}
                data-error={showError(i)}
                aria-labelledby={mobile ? "editor-tab-" + i : undefined}
              >
                {i > 0 && (
                  <h2>
                    {i === 9
                      ? "Расписание занятий"
                      : i === 5
                        ? "Специальные предложения"
                        : sections[i]}
                  </h2>
                )}
                {i === 7 && (
                  <small>
                    Добавьте услуги, их стоимость и количество занятий
                  </small>
                )}
                {i === 8 && (
                  <small>Расскажите, кто проводит занятия в кружке</small>
                )}
                {i === 9 && (
                  <small>Укажите время проведения занятий по дням недели</small>
                )}
                {i === 10 && (
                  <small>
                    Расскажите родителям о кружке и чему научится ребёнок
                  </small>
                )}
                {i === 3 && invalid && !ageValid && (
                  <p role="alert">
                    Укажите возраст от 1 до 17 лет. Начальный возраст не должен
                    превышать конечный.
                  </p>
                )}
                {block}
              </section>
            ))}
          </main>
        </div>
      )}
    </>
  );
}
