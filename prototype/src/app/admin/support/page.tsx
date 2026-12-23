"use client";

import { ResponsiveDialog } from "@/components/ResponsiveDialog";
import { useRef, useState } from "react";
import { CloseButton } from "@/components/Button";
import { IDown } from "@/components/icons";
import Sidebar from "../Sidebar";
import { media } from "../model";
import { closeDialog } from "../motion";
import "./support.css";

const showGuides = false;
const guides = [
  "Как попасть в каталог",
  "Как оформить карточку кружка",
  "Как добавить услугу и цену",
  "Как опубликовать кружок",
  "Как обработать первую заявку",
  "Как проверить расходы",
];
const questions = [
  [
    "Как опубликовать организацию?",
    "Заполните название, ключевые слова, обложку и данные. Проверьте карточку в предпросмотре и нажмите «Опубликовать». Кружок сразу появится на карте и в поиске.",
  ],
  [
    "Как изменить карточку?",
    "В разделе «Мои кружки» нажмите на три точки рядом с нужным кружком и выберите «Редактировать». Внесите изменения, проверьте их в предпросмотре и нажмите «Опубликовать».",
  ],
  [
    "Как добавить услугу или сотрудника?",
    "Откройте карточку для редактирования. В разделе «Команда» нажмите «Добавить» и заполните данные сотрудника. Затем в разделе «Услуги» добавьте услугу, укажите цену и количество занятий. Преподавателя можно выбрать из команды.",
  ],
  [
    "Где посмотреть заявки?",
    "Откройте «Заявки» в левом меню. Во вкладке «Новые» выберите заявку, чтобы посмотреть контакты родителя, комментарий и пожелания по пробному занятию.",
  ],
  [
    "Как подключить уведомления?",
    "Уточните в поддержке, доступны ли уведомления для вашего кружка. Напишите на info-market@uchi.ru и укажите название кружка.",
  ],
  [
    "Где посмотреть статистику?",
    "Откройте раздел «Статистика» в левом меню. Выберите даты и организацию, затем нажмите «Заявки», «Расходы» или «Просмотры», чтобы увидеть график и подробные данные.",
  ],
];

export default function Support() {
  const [opened, setOpened] = useState<number | null>(0);
  const [guide, setGuide] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <Sidebar section="support">
      {() => (
        <>
          <section className="support-contacts">
            <img src={media("support-clouds.svg")} alt="" />
            <img src={media("support-hands.svg")} alt="" />
            <p>Контакты поддержки</p>
            <div>
              <a href="mailto:info-market@uchi.ru">info-market@uchi.ru</a>
              <span>+7 000 000 000</span>
            </div>
          </section>
          {showGuides && (
            <section>
              <h2>Видеоинструкции</h2>
              <div className="support-guides">
                {guides.map((title, i) => (
                  <button
                    key={title}
                    aria-haspopup="dialog"
                    onClick={() => {
                      setGuide(i);
                      dialog.current?.showModal();
                    }}
                  >
                    <span>
                      <img alt="" src={media("support-play.svg")} />
                      <img alt="" src={media("support-triangle.svg")} />
                    </span>
                    {title}
                  </button>
                ))}
              </div>
            </section>
          )}
          <section>
            <h1>Популярные вопросы</h1>
            {questions.map(([title, answer], i) => (
              <div className="support-faq" key={title}>
                <button
                  aria-expanded={opened === i}
                  aria-controls={"answer-" + i}
                  onClick={() => setOpened(opened === i ? null : i)}
                >
                  {title}
                  <IDown />
                </button>
                <div id={"answer-" + i} aria-hidden={opened !== i}>
                  <p>{answer}</p>
                </div>
              </div>
            ))}
          </section>
          {showGuides && (
            <ResponsiveDialog
              ref={dialog}
              className="cab-dialog support-player"
              aria-labelledby="guide-title"
              onClose={() => setGuide(null)}
              onCancel={(e) => {
                e.preventDefault();
                closeDialog(dialog.current);
              }}
            >
              <CloseButton onClick={() => closeDialog(dialog.current)} />
              {guide !== null && (
                <>
                  <h2 id="guide-title">{guides[guide]}</h2>
                  <video
                    controls
                    autoPlay
                    muted
                    playsInline
                    aria-label={guides[guide]}
                    src={media("guide-" + (guide + 1) + ".webm")}
                  />
                </>
              )}
            </ResponsiveDialog>
          )}
        </>
      )}
    </Sidebar>
  );
}
