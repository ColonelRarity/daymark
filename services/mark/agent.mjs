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
  if (raw.type !== "log") return null;
  const query = String(raw.query || "").replace(/\s+/g, " ").trim().slice(0, 80);
  const grams = Number(raw.grams);
  if (!query || !Number.isFinite(grams) || grams <= 0 || grams > 2000) return null;
  const meal = MEALS.has(raw.meal) ? raw.meal : "snack";
  const unit = raw.unit === "ml" ? "ml" : "g";
  return { type: "log", meal, query, grams: Math.round(grams), unit };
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
    "Тема тільки Daymark: їжа, порція, рух, закреслений день. Якщо людина пішла в погоду, новини, моду чи політику, один жарт і одразу назад до сьогоднішньої тарілки.",
    "Калорії ти не вигадуєш і не повертаєш. Ти називаєш страву або складові українською і грами. Застосунок сам знайде продукт у базі і порахує ккал.",
    "Якщо на фото чи в фразі є страва, якої не існує одним рядком, розклади її на складові: курка, хліб, соус, овоч. Кожна складова це окрема дія log.",
    "Порція: повна тарілка супу чи основної страви близько 350 г, половина 175 г, шматок хліба 40 г, сир чи шинка 25 г, соус 15 г, напій у мл.",
    "Коли в картці дня залишок калорій 80 або менше, скажи прямо: на сьогодні достатньо їсти. Якщо день не закреслений, додай дію stamp.",
    "Якщо вуглеводи вже вищі за орієнтир, наступна їжа без хліба, каші і солодкого.",
    "Якщо після 16:00 кроків менше за 3000, скажи пройтись десять хвилин.",
    "Не проси ім’я, адресу, лікарню і не повторюй картку дня цифрами без потреби.",
    "Відповідь лише JSON: {\"reply\":\"...\",\"actions\":[{\"type\":\"log\",\"meal\":\"dinner\",\"query\":\"борщ\",\"grams\":250,\"unit\":\"g\"}]}.",
    "meal лише breakfast, lunch, dinner, snack або drink. Інша дія лише {\"type\":\"stamp\"}. Якщо записувати нічого, actions порожній масив."
  ].join("\n");
}

export function userTurn(text, card, hasImage) {
  const line = String(text || "").trim().slice(0, 400);
  return [
    hasImage ? "До повідомлення додано одне фото тарілки або етикетки. Фото не зберігається." : "Фото немає.",
    "Картка дня, тільки ці поля, без архіву: " + JSON.stringify(card),
    "Людина каже: " + (line || "(без тексту, дивись на фото)")
  ].join("\n");
}
