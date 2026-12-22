import { draft, media, type Club } from "../model";

export function example(): Club {
  const team = [
    ["Алексей Смирнов", "Преподаватель робототехники"],
    ["Мария Соколова", "Преподаватель программирования"],
    ["Дмитрий Волков", "Преподаватель 3D-моделирования"],
  ].map(([name, role], i) => ({
    id: "staff" + i,
    fields: {
      "Имя и фамилия": name,
      Должность: role,
      "Опыт, лет": String(7 - i),
    },
  }));
  const services = [
    ["Робототехника", "Роботы на LEGO SPIKE", "4800"],
    ["Программирование", "Игры и боты на Python", "5600"],
    ["3D-моделирование", "Модели для 3D-принтера", "5200"],
  ].map(([title, subtitle, price], i) => ({
    id: "service" + i,
    fields: {
      Название: title,
      "Короткое описание": subtitle,
      "Цена, ₽": price,
      "Сколько занятий": "8",
      Преподаватель: team[i].id,
    },
  }));
  const lessons = [
    ["Пн, Ср, Пт", "16:00", "17:00", "6", "9"],
    ["Пн, Ср, Вс", "17:30", "18:30", "10", "14"],
    ["Вт, Чт, Сб", "16:00", "17:00", "9", "12"],
  ].map(([days, start, end, min, max], i) => ({
    id: "lesson" + i,
    fields: {
      Услуга: services[i].id,
      "Дни недели": days,
      Начало: start,
      Окончание: end,
      "Возраст от": min,
      До: max,
      Преподаватель: team[i].id,
    },
  }));
  return {
    ...draft("brick-star"),
    name: "Brick Star Lego",
    team,
    services,
    lessons,
    cover: media("cover.webp"),
    photos: ["club-3", "club-8", "extra1", "extra2", "club-7"].map((n) =>
      media(n + ".webp"),
    ),
    address: "Трубная площадь, 2",
    point: { lat: 55.766196, lng: 37.622087, catalogId: "164585410392" },
    keywords: ["Конструкторы", "LEGO", "Механика", "Моделирование"],
    directions: ["Робототехника", "Программирование", "Инженерия"],
    hours: "Ежедневно 10:00–22:00",
    minAge: "6",
    maxAge: "14",
    audience: "Мальчики и девочки",
    format: "В группах",
    capacity: "12",
    location: "Очно",
    price: "600",
    trial: "Платное",
    trialPrice: "400",
    offer: "Скидка 1000 ₽ на ежемесячный абонемент",
    contacts: [
      { kind: "Веб-сайт", value: "http://brickstar.ru/" },
      { kind: "ВКонтакте", value: "https://vk.com/brickstar" },
    ],
    description:
      "В Brick Star Lego дети собирают и программируют роботов из LEGO. На каждом занятии разбираем новую задачу, строим модель и проверяем, как она работает.",
  };
}
