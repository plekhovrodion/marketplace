// Выдуманные детали кружка: группы, педагоги, услуги, описание, программа.
// Всё детерминировано по id — у одного кружка при каждом открытии одно и то же.
import { CATEGORIES, catName, type Club } from "./catalog";
import { plural } from "./format";

function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length)];

export type Teacher = { name: string; role: string; initials: string; color: string };
export type Service = { title: string; subtitle: string; price: number; lessons: number; photo: number; teacher: string };
export type Group = { id: string; days: string; time: string; level: string; size: number; left: number; teacher: string };
export type Details = {
  teachers: Teacher[];
  services: Service[];
  description: string[];
  program: string[];
  groups: Group[];
  format: string;
  gender: string;
  lessonMinutes: number;
  /** часы работы по дням недели (0 — вс), null — выходной */
  week: ([number, number] | null)[];
};

const MEN = ["Алексей Смирнов", "Дмитрий Волков", "Иван Кузнецов", "Сергей Павлов", "Максим Орлов", "Артём Соколов", "Никита Лебедев", "Павел Морозов", "Андрей Новиков", "Егор Фёдоров"];
const WOMEN = ["Мария Орлова", "Анна Белова", "Екатерина Зайцева", "Ольга Миронова", "Наталья Ковалёва", "Дарья Семёнова", "Ирина Козлова", "Юлия Попова", "Алина Васильева", "Светлана Титова"];
const COLORS = ["#6656f7", "#ff5f55", "#00b61a", "#f2a516", "#2ab0e8", "#e04fa1"];

type Tpl = { roles: string[]; services: [string, string][]; about: string; program: string[]; lesson: number };
const T: Record<string, Tpl> = {
  robototekhnika: {
    roles: ["инженер-робототехник", "педагог по робототехнике", "тренер команды на «Робофинист»"],
    services: [["Робототехника", "Роботы на LEGO SPIKE"], ["Программирование", "Игры и боты на Python"], ["3D-моделирование", "Модели для 3D-принтера"], ["Летний интенсив", "Робототехника, 2 недели"]],
    about: "Собираем и программируем роботов: от первых механизмов на LEGO до проектов на Arduino. В конце каждого блока дети защищают свой проект.",
    program: ["Знакомство с конструктором, сборка и запуск первых роботов", "Датчики, программирование движения, основы алгоритмов", "Командный проект и выставка работ клуба"],
    lesson: 90,
  },
  programmirovanie: {
    roles: ["разработчик, преподаватель Python", "педагог по программированию", "геймдизайнер"],
    services: [["Scratch для начинающих", "Первые игры и анимации"], ["Python", "Боты, игры и автоматизация"], ["Разработка игр", "Unity и Roblox Studio"], ["Веб-дизайн", "Сайты на HTML и CSS"]],
    about: "Учим программировать через игры и проекты: дети пишут собственные игры, ботов и сайты, а не решают задачки ради задачек.",
    program: ["Алгоритмы и логика на Scratch, первая игра", "Переменные, циклы и функции в Python", "Собственный проект и демо-день для родителей"],
    lesson: 90,
  },
  tantsy: {
    roles: ["хореограф", "педагог по современному танцу", "педагог классической хореографии"],
    services: [["Детская хореография", "Основы танца и ритмика"], ["Хип-хоп", "Современные направления"], ["Классический балет", "Станок и партерная гимнастика"], ["Постановка номера", "Выступления на концертах"]],
    about: "Развиваем пластику, музыкальность и уверенность на сцене. Дважды в год — отчётные концерты, на которые приглашаем родителей.",
    program: ["Ритмика, разминка и базовые движения", "Связки и первые танцевальные комбинации", "Постановка номера и выступление на концерте"],
    lesson: 60,
  },
  tvorchestvo: {
    roles: ["художник-педагог", "керамист", "педагог ИЗО"],
    services: [["Рисование", "Акварель, гуашь, графика"], ["Керамика", "Лепка и работа на гончарном круге"], ["Скетчинг", "Быстрые зарисовки маркерами"], ["Арт-мастерская", "Смешанные техники"]],
    about: "Пробуем разные материалы и техники, учимся видеть цвет и форму. Все работы дети забирают домой, лучшие едут на выставки.",
    program: ["Цвет и композиция, работа с красками", "Объём и форма: лепка, коллаж, смешанные техники", "Собственная серия работ и выставка"],
    lesson: 90,
  },
  "inostrannye-yazyki": {
    roles: ["преподаватель английского, CELTA", "носитель языка", "методист"],
    services: [["Английский для малышей", "Игры, песни, первые слова"], ["Английский для школьников", "Разговорная практика"], ["Подготовка к экзаменам", "Cambridge YLE, ОГЭ"], ["Разговорный клуб", "Общение с носителем"]],
    about: "Занятия построены на живом общении: игры, проекты и разговор с первого урока. Группы подобраны по уровню, а не только по возрасту.",
    program: ["Вводная диагностика и базовая лексика", "Грамматика через игры и проекты", "Свободная речь и мини-презентации"],
    lesson: 60,
  },
  muzyka: {
    roles: ["педагог по вокалу", "преподаватель фортепиано", "гитарист, педагог"],
    services: [["Вокал", "Постановка голоса"], ["Фортепиано", "Индивидуальные занятия"], ["Гитара", "Аккорды и любимые песни"], ["Ансамбль", "Игра в группе"]],
    about: "Учим музыке без скучной зубрёжки: от первых нот до выступлений на сцене. Подбираем репертуар, который нравится ребёнку.",
    program: ["Слух, ритм и первые произведения", "Техника и разбор любимых песен", "Отчётный концерт"],
    lesson: 45,
  },
  "intellektualnoe-razvitie": {
    roles: ["педагог по ментальной арифметике", "логопед-дефектолог", "педагог-психолог"],
    services: [["Ментальная арифметика", "Счёт на абакусе и в уме"], ["Скорочтение", "Техники быстрого чтения"], ["Логика и математика", "Задачи и головоломки"], ["Подготовка к школе", "Чтение, счёт, письмо"]],
    about: "Тренируем внимание, память и логику в игровой форме. Каждые три месяца — диагностика и отчёт для родителей о прогрессе.",
    program: ["Диагностика, базовые приёмы счёта и чтения", "Тренировка памяти и внимания", "Олимпиадные задачи и итоговая диагностика"],
    lesson: 60,
  },
  razvitie: {
    roles: ["педагог раннего развития", "логопед", "педагог-психолог"],
    services: [["Раннее развитие", "Занятия для малышей с мамой"], ["Подготовка к школе", "Чтение, счёт, письмо"], ["Логопед", "Индивидуальные занятия"], ["Творческая студия", "Рисование и лепка"]],
    about: "Развиваем речь, мышление и мелкую моторику в небольших группах. Педагоги помогают мягко адаптироваться к занятиям без родителей.",
    program: ["Знакомство с группой, сенсорика и моторика", "Речь, счёт и логические игры", "Подготовка к школе и итоговое занятие для родителей"],
    lesson: 45,
  },
  sport: {
    roles: ["тренер, КМС", "тренер-преподаватель", "инструктор по ОФП"],
    services: [["Общая физическая подготовка", "Сила, ловкость, выносливость"], ["Секция для начинающих", "Базовая техника"], ["Соревновательная группа", "Для опытных ребят"], ["Летние сборы", "Выездной лагерь"]],
    about: "Тренировки укрепляют здоровье и характер: дисциплина, командная работа и первые соревнования. Тренеры с опытом работы с детьми.",
    program: ["Общая физическая подготовка и техника", "Отработка элементов и игровые тренировки", "Внутренние соревнования и аттестация"],
    lesson: 60,
  },
};
const ALIAS: Record<string, string> = {
  futbol: "sport", plavanie: "sport", edinoborstva: "sport", gimnastika: "sport", tennis: "sport", khokkey: "sport", "basketbol-voleybol": "sport",
  shakhmaty: "intellektualnoe-razvitie", teatr: "tantsy", dosug: "razvitie",
};
const SPORT_SERVICES: Record<string, [string, string][]> = {
  futbol: [["Футбол для малышей", "Мяч, координация, игра"], ["Футбольная секция", "Техника и тактика"], ["Вратарская школа", "Индивидуальные тренировки"], ["Турниры", "Выезды на соревнования"]],
  plavanie: [["Обучение плаванию", "С нуля, в мелкой чаше"], ["Спортивное плавание", "Техника всех стилей"], ["Аквааэробика", "Для детей 4–7 лет"], ["Индивидуально", "Занятие с тренером"]],
  edinoborstva: [["Карате", "Техника и аттестации на пояса"], ["Дзюдо", "Броски и самостраховка"], ["Самооборона", "Для подростков"], ["Соревнования", "Турниры и сборы"]],
  gimnastika: [["Акробатика", "Кувырки, стойки, колесо"], ["Художественная гимнастика", "Предметы и хореография"], ["Растяжка", "Гибкость и осанка"], ["Батут", "Прыжки с тренером"]],
  tennis: [["Теннис для начинающих", "Мини-корт и мягкие мячи"], ["Групповые тренировки", "Техника ударов"], ["Индивидуально", "Занятие с тренером"], ["Турниры", "Детские соревнования"]],
  shakhmaty: [["Шахматы с нуля", "Как ходят фигуры"], ["Турнирная группа", "Дебюты и эндшпиль"], ["Онлайн-разборы", "Анализ партий"], ["Подготовка к разряду", "Турниры ФШР"]],
  teatr: [["Актёрское мастерство", "Сценическая речь и этюды"], ["Мюзикл", "Вокал, танец, сцена"], ["Театральная студия", "Спектакли для родителей"], ["Ораторское искусство", "Уверенная речь"]],
};

const DAY_PAIRS: [string, number[]][] = [["Пн и Чт", [1, 4]], ["Вт и Пт", [2, 5]], ["Ср и Сб", [3, 6]], ["Пн и Ср", [1, 3]], ["Вт и Чт", [2, 4]], ["Сб", [6]], ["Вс", [0]]];

/** Часы работы из 2ГИС («ежедневно, 10:00–20:00», «пн-пт 9:00–21:00; сб 10:00–18:00») → по дням недели. */
function parseWeek(hours: string | null, r: () => number): ([number, number] | null)[] {
  const week = Array.from({ length: 7 }, () => null) as ([number, number] | null)[];
  const idx: Record<string, number> = { вс: 0, пн: 1, вт: 2, ср: 3, чт: 4, пт: 5, сб: 6 };
  const parts = (hours ?? "").toLowerCase().split(";");
  for (const part of parts) {
    const t = part.match(/(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/);
    if (!t) continue;
    const span: [number, number] = [Number(t[1]), Number(t[3]) === 0 ? 24 : Number(t[3])];
    const days: number[] = [];
    if (/ежедневно|круглосуточно/.test(part)) days.push(0, 1, 2, 3, 4, 5, 6);
    for (const m of part.matchAll(/(пн|вт|ср|чт|пт|сб|вс)(?:\s*-\s*(пн|вт|ср|чт|пт|сб|вс))?/g)) {
      const a = idx[m[1]];
      const b = m[2] ? idx[m[2]] : a;
      for (let d = a; ; d = (d + 1) % 7) {
        days.push(d);
        if (d === b) break;
      }
    }
    for (const d of days) week[d] = span;
  }
  if (week.filter(Boolean).length < 3) {
    // часов нет или клуб открыт 1–2 дня — для прототипа придумываем обычный график
    const open = 9 + Math.floor(r() * 2);
    for (let d = 1; d <= 6; d++) week[d] = [open, 20 + Math.floor(r() * 2)];
  }
  return week;
}

export function hoursText(week: Details["week"]) {
  const names = ["вс", "пн", "вт", "ср", "чт", "пт", "сб"];
  const fmt = (s: [number, number]) => `${s[0]}:00–${s[1] === 24 ? "24" : s[1]}:00`;
  const order = [1, 2, 3, 4, 5, 6, 0];
  if (order.every((d) => week[d] && fmt(week[d]!) === fmt(week[1] ?? [0, 0]))) return `Ежедневно ${fmt(week[1]!)}`;
  const out: string[] = [];
  let i = 0;
  while (i < 7) {
    const d = order[i];
    const s = week[d];
    let j = i;
    while (j + 1 < 7 && ((s === null && week[order[j + 1]] === null) || (s && week[order[j + 1]] && fmt(s) === fmt(week[order[j + 1]]!)))) j++;
    const label = i === j ? names[d] : `${names[d]}–${names[order[j]]}`;
    out.push(`${label} ${s ? fmt(s) : "выходной"}`);
    i = j + 1;
  }
  return out.join(", ").replace(/^./, (c) => c.toUpperCase());
}

export function details(c: Club): Details {
  const r = rng(c.id);
  const key = T[c.cats[0]] ? c.cats[0] : ALIAS[c.cats[0]] ?? "razvitie";
  const tpl = T[key] ?? T.razvitie;
  const services0 = SPORT_SERVICES[c.cats[0]] ?? tpl.services;
  const lessons = 8;
  const offered = services0.slice(0, 3 + Math.floor(r() * 2));
  const nT = 2 + Math.floor(r() * 2);
  const teachers: Teacher[] = [];
  for (let i = 0; i < nT; i++) {
    const woman = r() < (key === "tantsy" || key === "razvitie" ? 0.8 : 0.45);
    let name = pick(r, woman ? WOMEN : MEN);
    while (teachers.some((t) => t.name === name)) name = pick(r, woman ? WOMEN : MEN);
    const role = i === 0 ? `Руководитель, ${tpl.roles[0]}` : tpl.roles[i % tpl.roles.length].replace(/^./, (x) => x.toUpperCase());
    teachers.push({ name, role, initials: name.split(" ").map((p) => p[0]).join(""), color: COLORS[Math.floor(r() * COLORS.length)] });
  }

  const services: Service[] = offered.map(([title, subtitle], i) => ({
    title, subtitle, lessons: title.includes("интенсив") || title.includes("сборы") ? 10 : lessons,
    price: Math.round((c.price * (title.includes("интенсив") || title.includes("сборы") ? 10 * 1.4 : lessons) * (1 + i * 0.08)) / 100) * 100,
    photo: i, teacher: teachers[i % teachers.length].name,
  }));

  const week = parseWeek(c.hours, r);
  const groups: Group[] = [];
  const used = new Set<string>();
  const nG = 3;
  const levels = ["С нуля", "С нуля", "Продолжающие"];
  for (let i = 0; groups.length < nG && i < 20; i++) {
    const [label, days] = pick(r, DAY_PAIRS);
    if (used.has(label) || !days.every((d) => week[d])) continue;
    const span = week[days[0]]!;
    const startMin = Math.max(span[0], days[0] === 0 || days[0] === 6 ? 10 : 15);
    const start = startMin + Math.floor(r() * Math.max(1, span[1] - startMin - 2));
    const half = r() < 0.5 ? 30 : 0;
    const end = start * 60 + half + tpl.lesson;
    const t = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
    used.add(label);
    const size = 6 + Math.floor(r() * 3) * 2;
    groups.push({
      id: `${c.id}-${groups.length}`, days: label, time: `${t(start * 60 + half)}–${t(end)}`,
      level: levels[groups.length], size, left: groups.length === 2 ? 0 : 1 + Math.floor(r() * 4), teacher: teachers[groups.length % teachers.length].name,
    });
  }

  const ages = `${c.ageMin} до ${c.ageMax} ${plural(c.ageMax, "года", "лет", "лет")}`;
  const description = [
    `${c.name} — ${catName(c.cats[0]).toLowerCase()} для детей от ${ages}.`,
    tpl.about,
    `Занятия проходят в группах до ${groups[0]?.size ?? 8} человек, ${tpl.lesson} минут. Первое занятие — ${c.trial ? "бесплатное пробное: можно прийти и посмотреть, подойдёт ли ребёнку" : "платное, по цене разового"}.`,
  ];
  const program = tpl.program.map((p, i) => `${["Первый", "Второй", "Третий"][i]} месяц: ${p.charAt(0).toLowerCase()}${p.slice(1)}.`);

  return {
    teachers, services, description, program, groups, week,
    format: r() < 0.8 ? "В группах" : "В группах и индивидуально",
    gender: key === "tantsy" && r() < 0.3 ? "Девочки" : "Мальчики и девочки",
    lessonMinutes: tpl.lesson,
  };
}

/** Теги «Направления» на карточке: направления кружка и подходящие подвиды. */
export function tags(c: Club): string[] {
  const out = c.cats.map(catName);
  const extra: Record<string, string[]> = {
    robototekhnika: ["3D-печать", "Инженерия"], programmirovanie: ["Python", "Разработка игр"], tantsy: ["Хореография"],
    tvorchestvo: ["Рисование"], "inostrannye-yazyki": ["Английский"], muzyka: ["Вокал"],
  };
  for (const s of c.cats) out.push(...(extra[s] ?? []));
  return [...new Set(out)].slice(0, 5);
}

export { CATEGORIES };
