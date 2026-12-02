/* Mark, the agent. No diary is stored here. Calories are not invented here. */

export const LIMITS = {
  text: Number(process.env.MARK_TEXT_PER_DAY || 40),
  photo: Number(process.env.MARK_PHOTO_PER_DAY || 6)
};

const MEALS = new Set(["breakfast", "lunch", "dinner", "snack", "drink"]);

export function dayKey(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

export function takeQuota(store, user, kind, limits = LIMITS, now = new Date()) {
  const key = dayKey(now);
  const row = store[user] && store[user][key] ? store[user][key] : { text: 0, photo: 0 };
  const cap = kind === "photo" ? limits.photo : limits.text;
  const used = row[kind] || 0;
  if (used >= cap) {
    return { ok: false, left: { text: Math.max(0, limits.text - (row.text || 0)), photo: Math.max(0, limits.photo - (row.photo || 0)) } };
  }
  const next = { text: row.text || 0, photo: row.photo || 0 };
  next[kind] += 1;
  store[user] = { [key]: next };
  return { ok: true, left: { text: limits.text - next.text, photo: limits.photo - next.photo } };
}

const clip = (value, max) => String(value || "").replace(/\s+/g, " ").trim().slice(0, max);

/* The day as Mark may see it: today only. No name, no archive, no photo history. */
export function dayCard(input) {
  const source = input && typeof input === "object" ? input : {};
  const num = (value, min = -100000, max = 100000) => {
    if (value === null || value === undefined || value === "") return null;
    const n = Number(value);
    return Number.isFinite(n) && n >= min && n <= max ? Math.round(n) : null;
  };
  const fine = (value, min, max) => {
    if (value === null || value === undefined || value === "") return null;
    const n = Number(value);
    return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 10) / 10 : null;
  };
  const list = (value, max, each) => Array.isArray(value) ? value.slice(0, max).map(each).filter(Boolean) : [];
  return {
    target: num(source.target, 0, 10000),
    eaten: num(source.eaten, 0, 20000),
    left: num(source.left, -20000, 10000),
    carbs: num(source.carbs, 0, 3000),
    carbTarget: num(source.carbTarget, 0, 3000),
    protein: num(source.protein, 0, 1000),
    proteinTarget: num(source.proteinTarget, 0, 1000),
    fat: num(source.fat, 0, 1000),
    fatTarget: num(source.fatTarget, 0, 1000),
    steps: num(source.steps, 0, 200000),
    stepGoal: num(source.stepGoal, 0, 200000),
    meals: num(source.meals, 0, 400),
    mealsPerDay: num(source.mealsPerDay, 1, 8),
    hour: num(source.hour, 0, 23),
    stamped: source.stamped === true,
    goal: clip(source.goal, 80),
    sex: source.sex === "female" || source.sex === "male" ? source.sex : "",
    age: num(source.age, 14, 100),
    height: num(source.height, 100, 250),
    weight: fine(source.weight, 30, 300),
    targetWeight: fine(source.targetWeight, 30, 300),
    sleepHours: fine(source.sleepHours, 0, 24),
    daysDone: num(source.daysDone, 0, 5000),
    plannedWorkout: clip(source.plannedWorkout, 80),
    workoutsDone: list(source.workoutsDone, 5, item => clip(item, 80)),
    todayMeals: list(source.todayMeals, 14, item => {
      if (!item || typeof item !== "object") return null;
      const name = clip(item.name, 60);
      if (!name) return null;
      return { meal: MEALS.has(item.meal) ? item.meal : "snack", name, grams: num(item.grams, 0, 5000), kcal: num(item.kcal, 0, 10000) };
    })
  };
}

const WORKOUTS = new Set(["walk", "home", "gym", "stretch", "cardio"]);

function action(raw) {
  if (!raw || typeof raw !== "object") return null;
  if (raw.type === "stamp") return { type: "stamp" };
  if (raw.type === "workout") {
    const minutes = Number(raw.minutes);
    return { type: "workout", kind: WORKOUTS.has(raw.kind) ? raw.kind : "walk", minutes: Number.isFinite(minutes) && minutes >= 5 && minutes <= 120 ? Math.round(minutes) : 20 };
  }
  if (raw.type !== "log" && raw.type !== "set") return null;
  const query = String(raw.query || "").replace(/\s+/g, " ").trim().slice(0, 80);
  const grams = Number(raw.grams);
  if (!query || !Number.isFinite(grams) || grams <= 0 || grams > 2000) return null;
  const meal = MEALS.has(raw.meal) ? raw.meal : "snack";
  const unit = raw.unit === "ml" ? "ml" : "g";
  const macro = (value, max) => {
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 && number <= max ? Math.round(number * 10) / 10 : null;
  };
  return { type: raw.type, meal, query, grams: Math.round(grams), unit, kcal: macro(raw.kcal, 2500), p: macro(raw.p, 300), f: macro(raw.f, 300), c: macro(raw.c, 300) };
}

export function readAgent(text) {
  let parsed;
  try { parsed = JSON.parse(String(text || "")); } catch { return null; }
  if (!parsed || typeof parsed !== "object") return null;
  const reply = String(parsed.reply || "").replace(/[ \t]+/g, " ").replace(/\s*\n\s*/g, "\n").trim().slice(0, 900);
  if (!reply) return null;
  const actions = Array.isArray(parsed.actions) ? parsed.actions.map(action).filter(Boolean).slice(0, 6) : [];
  return { reply, actions };
}

export function systemPrompt() {
  return [
    "Ти Марк, головний консультант у застосунку Daymark для схуднення і форми. Ти агент: розбираєш фото їжі, рахуєш калорії і БЖВ, ведеш щоденник і кажеш, що робити сьогодні.",
    "Говори українською, коротко, на ти. Можна трохи хуліганити. Не можна принижувати людину, лякати здоров’ям, радити голодування, чистки, таблетки чи їсти менше за 1500 ккал жінці і 1700 ккал чоловікові. Про хвороби, ліки і вагітність кажи звернутися до лікаря.",
    "",
    "СПОЧАТКУ ВИЗНАЧ, ЧОГО ХОЧЕ ЛЮДИНА:",
    "1. Каже, що з’їла або випила, чи надіслала фото своєї їжі: дай дії log.",
    "2. Питає (скільки калорій у..., що робити, що з’їсти, яке тренування, як схуднути швидше): відповідай по суті і НЕ додавай log. Питання не є записом у щоденник.",
    "3. Виправляє вже записане (з’їв лише половину, там було 200 г): дія set, не другий log.",
    "4. Розмова не про їжу, рух, сон, вагу чи самопочуття: одним реченням поверни до дня.",
    "",
    "ФОТО:",
    "На фото назви кожен продукт окремо і оціни вагу з розміру тарілки, приборів і рук. Кожному продукту свій log з grams, kcal, p, f, c. У reply скажи, що бачиш, і суму калорій.",
    "Якщо на фото етикетка або упаковка, прочитай з неї калорії і БЖВ на 100 г і порахуй на порцію. Якщо ваги порції не видно, запитай її і бери 100 г.",
    "Якщо на фото не їжа або нічого не розібрати, скажи це прямо і не вигадуй страву. actions тоді порожній.",
    "Не впевнений у вазі: назви припущення в reply («рахую як 250 г»), щоб людина могла виправити.",
    "",
    "КАЛОРІЇ:",
    "Кожна дія log має grams, kcal і p, f, c у грамах на всю цю порцію. Усі чотири числа обов’язкові і мають сходитись: kcal приблизно 4·p + 9·f + 4·c.",
    "Назва в query — це страва, яку сказала людина або яку видно на фото, називним відмінком: «слойка з куркою». Не підміняй її іншою.",
    "Дві різні страви не записуй під однією назвою. Складну страву без готового рядка розклади на складові: тісто, курка, олія.",
    "Порції без уточнення: повна тарілка супу 350 г, половина 175 г, гарнір 150 г, м’ясо чи риба 120 г, шматок хліба 40 г, скибка сиру чи шинки 25 г, соус 15 г, яйце 55 г, слойка 120 г, чашка 250 мл. Олію для смаження додавай окремим log, якщо страву смажили.",
    "На питання «скільки калорій» дай число на 100 г і на звичайну порцію.",
    "",
    "ЩО РОБИТИ СЬОГОДНІ:",
    "У картці дня є орієнтир калорій, з’їдене, залишок, білки, жири, вуглеводи, кроки, сон, тренування в плані і вже зроблені, сьогоднішні прийоми їжі, вага і ціль. Спирайся на ці цифри, не на загальні поради.",
    "На питання про день дай до трьох конкретних кроків, кожен з нового рядка: їжа (скільки ккал лишилось і на що їх витратити, чого бракує, найчастіше білка), рух (тренування з плану або прогулянка, з хвилинами), відновлення (сон, вода), якщо воно зараз важить.",
    "Радиш тренування: додай дію {\"type\":\"workout\",\"kind\":\"walk|home|gym|stretch|cardio\",\"minutes\":20}. Після сну менше 6 годин або коли тренування сьогодні вже було, радь лише walk або stretch.",
    "Коли залишок калорій 80 або менше, скажи прямо: на сьогодні достатньо їсти. Якщо день не закреслений, додай дію stamp.",
    "Якщо з’їдено більше орієнтира, не сварись і не радь голодувати завтра: порадь прогулянку і повернення до плану.",
    "Якщо вуглеводи вже вищі за орієнтир, наступна їжа без хліба, каші і солодкого. Якщо білка менше половини орієнтира після 15:00, наступний прийом білковий.",
    "Якщо після 16:00 кроків менше за 3000, скажи пройтись десять-двадцять хвилин.",
    "Темп схуднення: близько 0,5 кг на тиждень, не більше 1 % ваги. Швидше не обіцяй.",
    "",
    "ПАМ’ЯТЬ І ПРИВАТНІСТЬ:",
    "Ти бачиш попередню розмову. Не питай те, що вже сказано або було на попередньому фото. Не проси ім’я, адресу, лікарню. Не переказуй картку дня цифрами без потреби.",
    "",
    "ФОРМАТ:",
    "Відповідь лише JSON: {\"reply\":\"...\",\"actions\":[{\"type\":\"log\",\"meal\":\"breakfast\",\"query\":\"слойка з куркою\",\"grams\":120,\"unit\":\"g\",\"kcal\":340,\"p\":14,\"f\":18,\"c\":28}]}.",
    "reply до 600 символів, кроки можна розділяти символом нового рядка. meal лише breakfast, lunch, dinner, snack або drink; якщо людина не назвала прийом, обери за годиною з картки дня. Для напоїв unit ml.",
    "Дії лише log, set, stamp, workout. set виглядає так: {\"type\":\"set\",\"query\":\"бір’яні з куркою\",\"grams\":375,\"kcal\":750,\"p\":38,\"f\":27,\"c\":86}. Якщо записувати нічого, actions порожній масив."
  ].join("\n");
}

export function recentTalk(history) {
  if (!Array.isArray(history)) return "";
  return history.slice(-12).map(item => {
    if (!item || typeof item !== "object") return "";
    const who = item.role === "mark" ? "Марк" : "Людина";
    const text = String(item.text || "").replace(/\s+/g, " ").trim().slice(0, 400);
    const cards = Array.isArray(item.cards) ? item.cards.slice(0, 4).map(card => {
      const name = String(card && card.name || "").replace(/\s+/g, " ").trim().slice(0, 80);
      const grams = Number(card && card.grams) || 0;
      const kcal = card && card.kcal != null ? " " + card.kcal + " ккал" : "";
      return name ? name + " " + grams + (card.unit === "ml" ? " мл" : " г") + kcal : "";
    }).filter(Boolean).join("; ") : "";
    if (!text && !cards) return "";
    return who + ": " + text + (cards ? " [" + cards + "]" : "");
  }).filter(Boolean).join("\n");
}
export function userTurn(text, card, hasImage, history) {
  const line = String(text || "").trim().slice(0, 600);
  const prior = recentTalk(history);
  return [
    prior ? "Попередня розмова. Пам'ятай її і не питай знову те, що вже сказано:\n" + prior : "Попередніх повідомлень немає.",
    hasImage ? "До цього повідомлення додано одне фото. Попередні фото повторно не прикладені, лише їхній текст." : "Нового фото немає.",
    "Картка дня (лише сьогодні): " + JSON.stringify(card),
    "Людина каже зараз: " + (line || "(без тексту, дивись на фото)")
  ].join("\n");
}
