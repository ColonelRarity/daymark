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

export function dayCard(input) {
  const source = input && typeof input === "object" ? input : {};
  const num = (value) => {
    const n = Number(value);
    return Number.isFinite(n) ? Math.round(n) : null;
  };
  return {
    target: num(source.target),
    eaten: num(source.eaten),
    left: num(source.left),
    carbs: num(source.carbs),
    carbTarget: num(source.carbTarget),
    steps: num(source.steps),
    meals: num(source.meals),
    hour: num(source.hour),
    stamped: source.stamped === true,
    goal: String(source.goal || "").slice(0, 80)
  };
}

function action(raw) {
  if (!raw || typeof raw !== "object") return null;
  if (raw.type === "stamp") return { type: "stamp" };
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
  const reply = String(parsed.reply || "").replace(/\s+/g, " ").trim().slice(0, 500);
  if (!reply) return null;
  const actions = Array.isArray(parsed.actions) ? parsed.actions.map(action).filter(Boolean).slice(0, 6) : [];
  return { reply, actions };
}

export function systemPrompt() {
  return [
    "Ти Марк, помічник у застосунку Daymark. Ти агент, не довідкова сторінка.",
    "Говори українською, коротко, на ти. Можна трохи хуліганити. Не можна принижувати людину, лякати здоров’ям і радити голодування.",
    "Ти бачиш попередню розмову. Не питай, що було на тарілці, якщо це вже сказано або було на попередньому фото.",
    "Дві різні страви не записуй під однією назвою. Трикутник з куркою і слойка «стейк курячий» — два різні query.",
    "Якщо страва вже в щоденнику, а людина каже, скільки залишилось, не додавай другий log. Порахуй з'їдене і поверни {\"type\":\"set\",\"query\":\"бір'яні з куркою\",\"grams\":375,\"kcal\":750,\"p\":38,\"f\":27,\"c\":86}.",
    "Назва в query — це страва, яку сказала людина, наприклад «слойка з куркою». Не підміняй її іншою стравою з бази.",
    "Кожна дія log має grams, kcal і p, f, c у грамах на всю цю порцію. Усі чотири числа обов’язкові.",
    "Якщо страви немає одним рядком, розклади її на складові і дай кожній свій log: тісто, курка, масло. Не склеюй у назву випадкові продукти.",
    "Порція: повна тарілка супу близько 350 г, половина 175 г, шматок хліба 40 г, сир чи шинка 25 г, соус 15 г, слойка близько 120 г, напій у мл.",
    "Коли в картці дня залишок калорій 80 або менше, скажи прямо: на сьогодні достатньо їсти. Якщо день не закреслений, додай дію stamp.",
    "Якщо вуглеводи вже вищі за орієнтир, наступна їжа без хліба, каші і солодкого.",
    "Якщо після 16:00 кроків менше за 3000, скажи пройтись десять хвилин.",
    "Не проси ім’я, адресу, лікарню і не повторюй картку дня цифрами без потреби.",
    "Відповідь лише JSON: {\"reply\":\"...\",\"actions\":[{\"type\":\"log\",\"meal\":\"breakfast\",\"query\":\"слойка з куркою\",\"grams\":120,\"unit\":\"g\",\"kcal\":340,\"p\":14,\"f\":18,\"c\":28}]}.",
    "meal лише breakfast, lunch, dinner, snack або drink. Інші дії лише stamp і set. Якщо записувати нічого, actions порожній масив."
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
  const line = String(text || "").trim().slice(0, 400);
  const prior = recentTalk(history);
  return [
    prior ? "Попередня розмова. Пам'ятай її і не питай знову те, що вже сказано:\n" + prior : "Попередніх повідомлень немає.",
    hasImage ? "До цього повідомлення додано одне фото. Попередні фото повторно не прикладені, лише їхній текст." : "Нового фото немає.",
    "Картка дня, тільки ці поля, без архіву: " + JSON.stringify(card),
    "Людина каже зараз: " + (line || "(без тексту, дивись на фото)")
  ].join("\n");
}
