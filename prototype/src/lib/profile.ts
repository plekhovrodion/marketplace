import { catName, type Club } from "./catalog";
import type { Details } from "./mock";

export type Staff = {
  name: string;
  role: string;
  photo?: string;
  portrait?: string;
  position?: string;
  experience?: string;
  education?: string;
  bio?: string;
};
export type Lesson = [number, string, string, string, string];
export const days = ["Понедельник", "Вторник", "Среда", "Четверг", "Пятница", "Суббота", "Воскресенье"];
export const surnameFirst = (name: string) => name.split(" ").reverse().join(" ");

const team: Staff[] = [
  { name: "Алексей Смирнов", role: "Преподаватель робототехники",
    experience: "7 лет", education: "Инженерное образование, курс по образовательной робототехнике.",
    bio: "Учит собирать роботов из LEGO SPIKE. Помогает детям проверить, как работают датчики, и найти ошибки в программе." },
  { name: "Мария Соколова", role: "Преподаватель программирования",
    experience: "5 лет", education: "Прикладная информатика, методика преподавания программирования.",
    bio: "Помогает написать первую игру на Python и познакомиться с Roblox Studio. На занятиях дети придумывают правила и тестируют игры друг друга." },
  {
    name: "Дмитрий Волков", role: "Преподаватель 3D-моделирования", portrait: "teacher.png", position: "Сотрудник по 3D-моделированию",
    experience: "8 лет",
    education: "МГТУ им. Н. Э. Баумана, инженер. Курс по 3D-моделированию и прототипированию.",
    bio: "Помогает детям создавать модели в Blender и готовить их к 3D-печати. Объясняет сложное на простых примерах. Под его руководством дети подготовили 20 проектов для выставок.",
  },
  { name: "Екатерина Орлова", role: "Руководитель мультстудии",
    experience: "6 лет", education: "Режиссура анимации, курс по детской мультипликации.",
    bio: "Вместе с детьми придумывает сюжеты, собирает декорации из LEGO и снимает короткие мультфильмы по кадрам.", photo: "teacher.png" },
  { name: "Анна Белова", role: "Специалист по подготовке к школе",
    experience: "9 лет", education: "Педагогика и методика начального образования.",
    bio: "Учит детей считать, сравнивать и замечать закономерности с помощью конструктора. Чередует короткие задания и игры.", photo: "teacher.png" },
];

// Демонстрационная анкета из Figma. Дополнительная услуга раскрывается по «Показать все».
const courses: [string, string, number, number, string][] = [
  ["Робототехника", "Роботы на LEGO SPIKE", 4800, 0, "6–9"],
  ["Программирование", "Игры и боты на Python", 5600, 1, "10–14"],
  ["3D-моделирование", "Создание моделей для 3D-принтера", 5200, 2, "9–12"],
  ["Разработка игр", "Собственная игра в Roblox Studio", 5600, 1, "10–14"],
  ["Мультстудия", "Покадровая анимация с LEGO", 4400, 3, "6–10"],
  ["Подготовка к школе", "Логика и счёт с LEGO", 4400, 4, "6–7"],
];
const slots: [number, string, number][] = [
  [0,"16:00–17:00",0], [0,"17:30–18:30",1], [1,"16:00–17:00",2],
  [2,"16:00–17:00",0], [2,"17:30–18:30",1], [3,"16:00–17:00",2],
  [4,"16:00–17:00",4], [5,"10:00–11:00",0], [5,"11:30–12:30",4], [6,"11:00–12:00",1],
];

export function profile(c: Club, d: Details) {
  if (c.slug === "brick-star-lego") {
    return {
      team,
      services: courses.map(([title, subtitle, price, i], photo) => ({ photo, title, subtitle, price, lessons: 8, teacher: team[i].name })),
      rows: slots.map(([day, time, i]): Lesson => {
        const [title, , , teacher, ages] = courses[i];
        return [day, time, title, ages, surnameFirst(team[teacher].name)];
      }),
      description: "В Brick Star Lego дети собирают и программируют роботов из LEGO. Занимаемся в группах до 10 человек. Начать можно без опыта — на вводном занятии сотрудник поможет собрать и запустить модель.",
      directions: "Робототехника • Программирование • Инженерия",
      format: "В группах до 10 человек",
    };
  }
  const subject = catName(c.cats[0]);
  const seed = [...c.id].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 0);

  const people: Staff[] = d.teachers.map(({ name, role }) => ({ name, role }));

  const services = [
    ...d.services,
    { title: "Индивидуальное занятие", subtitle: "Занятие по персональному плану", price: Math.round(c.price * 1.5), lessons: 1 },
    { title: "Мастер-класс", subtitle: "Знакомство с направлением «" + subject + "»", price: c.price, lessons: 1 },
    { title: "Курс выходного дня", subtitle: "Практические занятия в мини-группе", price: c.price * 4, lessons: 4 },
  ].map((s, i) => ({ photo: i, teacher: people[i % people.length].name, ...s }));
  const methods = [
    "Разбирает сложные задания по шагам и подбирает упражнения для самостоятельной работы.",
    "Чередует работу в парах с индивидуальными заданиями. Помогает детям замечать свой прогресс.",
    "На первом занятии знакомится с интересами ребёнка и вместе с ним выбирает цель на месяц.",
    "Начинает с короткой разминки и завершает каждое занятие разбором того, что получилось.",
  ];
  people.forEach((p,i) => {
    const years = 3 + (seed + i * 7) % 15;
    p.experience = years + (years < 5 ? " года" : " лет");
    p.education = ["Педагогическое образование", "Педагогика и психология", "Дополнительное образование детей"][(seed + i) % 3]
      + ". Повышение квалификации по направлению «" + subject + "».";
    p.bio = "Ведёт занятия «" + services[i].title + "». " + methods[(seed + i) % methods.length];
  });
  const rows: Lesson[] = [];
  const clock = (m: number) => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  for (let day = 0; day < 7; day++) {
    const span = d.week[(day + 1) % 7];
    if (!span) continue;
    // При закрытии за полночь занятия планируем в дневной части смены.
    const end = (span[1] <= span[0] ? 24 : span[1]) * 60;
    if (end <= span[0] * 60) continue;
    const duration = Math.min(d.lessonMinutes, end - span[0] * 60);
    const start = Math.max(span[0] * 60, Math.min(end - duration, (day < 5 ? 15 : 10) * 60 + seed % 3 * 30));
    for (let t = start; t + duration <= end && t < start + 2 * (duration + 15); t += duration + 15) {
      const course = services[rows.length % d.services.length];
      rows.push([day, clock(t) + "–" + clock(t + duration), course.title, `${c.ageMin}–${c.ageMax}`, surnameFirst(course.teacher)]);
    }
  }
  return { team: people, services, rows, description: d.description.join(" "), format: d.format };
}
