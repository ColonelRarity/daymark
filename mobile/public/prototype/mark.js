/* Mark: the same diary as a manual entry, plus a reply that stays inside Daymark. */
const MARK_NAMES = { breakfast: "Сніданок", lunch: "Ланч", dinner: "Вечеря", snack: "Перекус", drink: "Напій" };

function markContext() {
  const energy = typeof dayEnergy === "function" ? dayEnergy(today()) : { target: Number(state.settings.calories) || 0, extra: 0 };
  const eaten = typeof totals === "function" ? totals(today()) : { kcal: 0 };
  const entry = log(today());
  const target = Number(energy.target) || 0;
  const left = target ? target - eaten.kcal : null;
  return {
    name: state.profile && state.profile.name || "",
    goal: typeof goal === "function" ? goal().title : "",
    kind: typeof goal === "function" ? goal().kind : "",
    target: target,
    eaten: Math.round(eaten.kcal || 0),
    left: left === null ? null : Math.round(left),
    steps: entry.steps || 0,
    workouts: (entry.workouts || []).map(item => item.name),
    checkIn: entry.checkIn || null,
    meals: (entry.meals || []).filter(item => item.source !== "demo").length,
    carbs: Math.round(eaten.c || 0),
    carbTarget: typeof macroTargets === "function" ? Number(macroTargets().c) || 0 : 0,
    stamped: typeof goal === "function" ? !!goal().checks[today()] : false,
    hour: new Date().getHours()
  };
}

function markTone(context) {
  return MarkParse.toneFor({
    checkIn: context.checkIn,
    over: context.left !== null && context.left < -150,
    logged: context.meals > 0 && (context.left === null || context.left >= 0)
  });
}

function markPlateGrams(food, parsed) {
  if (parsed.grams) return Math.round(parsed.grams);
  const base = Number(food && (food.serving || food.grams)) || (parsed.unit === "ml" ? 250 : 350);
  const fraction = parsed.fraction || 1;
  return Math.max(1, Math.round(base * fraction));
}

function markIsSide(food) {
  const name = typeof diaryNormalize === "function" ? diaryNormalize(food.name) : String(food.name || "");
  if (/сирник|борщ|котлет|піц|паста|суп|каша|плов/.test(name)) return false;
  return /хліб|батон|булоч|лаваш|шинк|ковбас|бекон|масло|помідор|огір|соус|майонез|сметан/.test(name) || /(^| )сир( |$)/.test(name);
}

function markFind(query) {
  if (typeof diarySearch !== "function" || !query) return null;
  const found = diarySearch(query, 4);
  const hit = found.list && found.list[0];
  if (!hit) return null;
  const hay = markHay(hit);
  const first = String(query).split(/\s+/).find(Boolean) || query;
  const stem = markStem(first);
  if (stem.length >= 3 && !hay.includes(stem.slice(0, Math.min(5, stem.length)))) return null;
  return hit;
}

function markBuild(parsed) {
  const type = parsed.type || (typeof diaryTypeForNow === "function" ? diaryTypeForNow() : "snack");
  const found = [];
  const missing = [];
  for (const query of parsed.items || []) {
    const food = markFind(query);
    if (food) found.push(food);
    else missing.push(query);
  }
  const unique = [];
  const seen = new Set();
  for (const food of found) {
    if (seen.has(food.id)) continue;
    seen.add(food.id);
    unique.push(food);
  }
  const plates = unique.filter(food => !markIsSide(food));
  const sides = unique.filter(markIsSide);
  const meals = [];
  plates.forEach((food, index) => {
    let grams;
    if (parsed.grams && index === 0) grams = parsed.grams;
    else if (parsed.fraction) grams = Math.round((Number(food.serving) || 350) * parsed.fraction);
    else grams = Math.round(Number(food.serving) || 250);
    meals.push(markMealFromFood(food, parsed, type, grams));
  });
  sides.forEach(food => {
    const grams = parsed.grams && !plates.length && sides.length === 1 ? parsed.grams : snapPieceGrams(food);
    meals.push(markMealFromFood(food, parsed, type, grams));
  });
  return { meals: meals, missing: missing };
}

function markMealFromFood(food, parsed, type, grams) {
  const amount = grams || markPlateGrams(food, parsed);
  const factor = amount / 100;
  const numOrNull = value => value === null || value === undefined || value === "" ? null : Math.round(Number(value) * factor * 10) / 10;
  return {
    id: uid(),
    name: food.name,
    type: type,
    grams: amount,
    unit: food.unit === "ml" || parsed.unit === "ml" ? "ml" : "g",
    kcal: numOrNull(food.kcal),
    p: numOrNull(food.p),
    f: numOrNull(food.f),
    c: numOrNull(food.c),
    source: "mark",
    emoji: food.emoji || "◌",
    foodRef: typeof foodProvenance === "function" ? foodProvenance(food) : { id: String(food.id || "").slice(0, 100), originalName: food.name, quality: "mark" }
  };
}

function markSaveMeal(meal) {
  const entry = log(today());
  if (entry.meals.length >= 300) return false;
  if (entry.meals.some(item => item.name === meal.name && item.type === meal.type && item.grams === meal.grams)) return true;
  entry.meals.push(meal);
  (entry.habits = entry.habits || {}).food = true;
  entry.nutritionComplete = false;
  return persist();
}

function markStem(word) {
  let w = typeof diaryNormalize === "function" ? diaryNormalize(word) : String(word || "").toLocaleLowerCase("uk");
  if (w.length < 4) return w;
  w = w.replace(/(ами|ями|ою|ею|ому|ему|ові|еві|ах|ях|ів|їв|ий|ій|им|ім|ом|ем|ам|ям)$/u, "") || w;
  if (w.length >= 5) w = w.replace(/[уіюаяеєоиі]$/u, "") || w;
  return w;
}

function markHay(food) {
  return typeof diaryNormalize === "function" ? diaryNormalize([food.name, food.aliases, food.originalName].filter(Boolean).join(" ")) : String(food.name || "");
}

function markHit(query, stems) {
  if (typeof diarySearch !== "function" || !query) return null;
  const list = diarySearch(query, 8).list;
  return list.find(food => {
    const name = typeof diaryNormalize === "function" ? diaryNormalize(food.name) : String(food.name || "");
    return stems.every(stem => name.includes(stem.slice(0, Math.min(4, stem.length))));
  }) || null;
}

function markMatchFoods(parsed) {
  if (typeof diarySearch !== "function") return [];
  const stems = [];
  for (const query of parsed.items) {
    for (const word of String(query).split(/\s+/)) {
      const stem = markStem(word);
      if (stem.length >= 3) stems.push(stem);
    }
  }
  const found = [];
  const seen = new Set();
  for (let index = 0; index < stems.length; index += 1) {
    const pair = stems[index + 1] ? stems[index] + " " + stems[index + 1] : "";
    const paired = pair ? markHit(pair, [stems[index], stems[index + 1]]) : null;
    const hit = paired || markHit(stems[index], [stems[index]]);
    if (paired) index += 1;
    if (!hit || seen.has(hit.id)) continue;
    seen.add(hit.id);
    found.push(hit);
  }
  return found;
}

function markSuggestions(context) {
  if (typeof RECIPES === "undefined" || typeof recipeEstimate !== "function") return [];
  const room = context.left === null ? 700 : Math.max(180, context.left);
  const list = RECIPES.filter(recipe => {
    const kcal = recipeEstimate(recipe, 1).kcal;
    return kcal >= 120 && kcal <= room + 80;
  }).slice(0, 3);
  return list.map(recipe => {
    const estimate = recipeEstimate(recipe, 1);
    return { id: recipe.id, title: recipe.title, kcal: Math.round(estimate.kcal / 10) * 10, slot: recipe.category === "dinner" ? "dinner" : recipe.category === "breakfast" ? "breakfast" : "lunch", note: context.left === null ? "ідея на один прийом" : "у межах залишку" };
  });
}

function markSpeakContext(extra) {
  const context = markContext();
  return Object.assign({
    left: context.left,
    target: context.target,
    eaten: context.eaten,
    steps: context.steps,
    meals: context.meals,
    carbs: context.carbs,
    carbTarget: context.carbTarget,
    stamped: context.stamped,
    hour: context.hour
  }, extra || {});
}

function markLocalReply(parsed, context, saved, missing) {
  return MarkParse.speak({
    parsed: parsed,
    saved: saved || [],
    missing: missing || [],
    context: {
      left: context.left,
      target: context.target,
      eaten: context.eaten,
      steps: context.steps,
      meals: context.meals,
      carbs: context.carbs,
      carbTarget: context.carbTarget,
      stamped: context.stamped,
      hour: context.hour,
      stampDone: context.stampDone
    }
  });
}

function markStampToday() {
  if (typeof goal !== "function" || typeof today !== "function" || typeof persist !== "function") return false;
  const plan = goal();
  const day = today();
  if (!plan || day < plan.start || day > plan.end) return false;
  if (plan.checks[day]) return false;
  plan.checks[day] = "full";
  persist();
  try { render(); } catch (error) {}
  return true;
}

let markBusy = false;
let markLines = [];

let markAttachment = "";
const markPending = {};
const MARK_SCENES = {
  today: ["Мій день", "Що з сьогоднішнім днем", "Запитай про день або закреслення"],
  food: ["Їжа", "Запис у щоденник", "Вечеря, борщ, половина тарілки"],
  recipes: ["Ідеї", "Що приготувати з того, що є", "Що приготувати на вечерю?"],
  journey: ["Шлях", "Ціль і закреслені дні", "Чи закритий сьогодні день?"],
  goals: ["Ціль", "Як тримається ціль", "Скільки днів уже закреслено?"],
  move: ["Рух", "Кроки і тренування", "Чи досить я сьогодні ходив?"],
  sleep: ["Сон", "Як лягти сьогодні", "Що зробити перед сном?"],
  coach: ["Порада", "Один крок на цей день", "Що мені зробити зараз?"],
  supports: ["Кроки", "Що з моїх кроків на сьогодні", "Який крок ще відкритий?"],
  profile: ["Простір", "Коротко про мій день", "Що сьогодні вже записано?"]
};

function markScene() {
  const scene = MARK_SCENES[typeof currentView === "string" ? currentView : "today"] || MARK_SCENES.today;
  return { label: scene[0], hint: scene[1], placeholder: scene[2] };
}

function markPush(role, text, image, cards) {
  markLines.push({ role: role, text: String(text || ""), image: image || "", cards: cards || [] });
  if (markLines.length > 40) markLines = markLines.slice(-40);
  markSaveChat();
}

function markSaveChat() {
  const slim = markLines.slice(-40).map(line => ({
    role: line.role,
    text: String(line.text || "").slice(0, 500),
    hadImage: !!line.image,
    cards: (line.cards || []).map(meal => ({
      id: meal.id, name: meal.name, grams: meal.grams, unit: meal.unit, type: meal.type,
      kcal: meal.kcal, p: meal.p, f: meal.f, c: meal.c, kcalSource: meal.kcalSource || "", saved: !!meal.saved
    }))
  }));
  try { localStorage.setItem("daymark-mark-chat", JSON.stringify(slim)); } catch (error) {}
}

function markLoadChat() {
  try {
    const raw = JSON.parse(localStorage.getItem("daymark-mark-chat") || "[]");
    if (!Array.isArray(raw)) return;
    markLines = raw.filter(line => line && (line.role === "user" || line.role === "mark")).map(line => ({
      role: line.role,
      text: String(line.text || ""),
      image: "",
      cards: Array.isArray(line.cards) ? line.cards : []
    }));
    for (const line of markLines) for (const meal of line.cards) if (meal && meal.id) markPending[meal.id] = meal;
  } catch (error) {}
}

async function markModelReply(parsed, context) {
  if (location.port !== "14711") return "";
  try {
    const response = await fetch("/mark/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: parsed.text, context: context, saved: true })
    });
    const data = await response.json();
    return data && data.ok && data.reply ? String(data.reply) : "";
  } catch (error) {
    return "";
  }
}

function markUserId() {
  const key = "daymark-mark-user";
  try {
    let id = localStorage.getItem(key);
    if (!/^[A-Za-z0-9_-]{8,80}$/.test(id || "")) {
      id = "ios" + Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
      localStorage.setItem(key, id);
    }
    return id;
  } catch (error) {
    return "ioslocal1";
  }
}

async function markRemoteTurn(text, image) {
  const remote = window.MARK_REMOTE || {};
  if (!remote.url) return null;
  const history = markLines.slice(0, -1).slice(-12).map(line => ({
    role: line.role,
    text: line.text,
    cards: (line.cards || []).map(meal => ({ name: meal.name, grams: meal.grams, unit: meal.unit, kcal: meal.kcal, saved: !!meal.saved }))
  }));
  const response = await fetch(String(remote.url).replace(/\/$/, "") + "/v1/turn", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": "Bearer " + (remote.secret || "") },
    body: JSON.stringify({ user: markUserId(), text: String(text || "").slice(0, 400), image: image || null, context: markSpeakContext(), history: history })
  });
  return response.json();
}

function markApplyAgent(actions) {
  const saved = [];
  for (const action of actions || []) {
    if (action.type === "stamp") markStampToday();
    if (action.type !== "log" || !action.query) continue;
    const built = markBuild({ type: action.meal, items: [action.query], grams: action.grams, unit: action.unit || "g", fraction: null });
    const meal = built.meals[0];
    if (meal && markSaveMeal(meal)) saved.push(meal);
  }
  return saved;
}

async function markSend(text) {
  const image = markAttachment;
  const trimmed = String(text || "").trim();
  if ((!trimmed && !image) || markBusy) return;
  markAttachment = "";
  markPush("user", trimmed, image);
  markBusy = true;
  markPaint();
  const box = $("markText");
  if (box) box.value = "";
  try {
    let remote = null;
    try { remote = await markRemoteTurn(trimmed || "Подивись на це фото. Назви продукти і грами, без калорій.", image || null); } catch (error) { remote = null; }
    if (remote && remote.ok) {
      markPush("mark", remote.reply, "", markCardsFromActions(remote.actions));
      return;
    }
    if (remote && remote.reason === "quota") {
      markPush("mark", "На сьогодні ліміт Марка вичерпано: 6 фото або 40 розмов. Записати страву руками все ще можна.");
      return;
    }
    if (image) {
      markPush("mark", "Фото в розмові є. Агент зараз не відповів, тож я його не проганяю через старе розпізнавання. Напиши, що на тарілці.");
      return;
    }
    await markHandleLocal(trimmed);
  } finally {
    markBusy = false;
    markPaint();
    try { if (markLines.some(line => line.cards && line.cards.some(card => card.saved))) render(); } catch (error) {}
  }
}

function markSameDish(query, food) {
  if (!food) return false;
  const name = typeof diaryNormalize === "function" ? diaryNormalize(food.name) : String(food.name || "").toLowerCase();
  const asked = typeof diaryNormalize === "function" ? diaryNormalize(query) : String(query || "").toLowerCase();
  if (!asked || asked.length < 4) return false;
  return name === asked || name.startsWith(asked) || name.includes(asked);
}

function markRevise(action) {
  if (typeof log !== "function" || typeof today !== "function") return null;
  const entry = log(today());
  const meals = entry && entry.meals;
  if (!Array.isArray(meals) || !meals.length) return null;
  const asked = String(action.query || "").toLowerCase();
  const meal = [...meals].reverse().find(item => asked && String(item.name || "").toLowerCase().includes(asked.slice(0, 8))) || meals[meals.length - 1];
  const grams = Number(action.grams);
  if (!meal || !Number.isFinite(grams) || grams <= 0) return null;
  const ratio = meal.grams ? grams / meal.grams : 1;
  const scale = value => value == null || value === "" ? null : Math.round(Number(value) * ratio * 10) / 10;
  meal.grams = Math.round(grams);
  meal.kcal = action.kcal == null ? scale(meal.kcal) : action.kcal;
  meal.p = action.p == null ? scale(meal.p) : action.p;
  meal.f = action.f == null ? scale(meal.f) : action.f;
  meal.c = action.c == null ? scale(meal.c) : action.c;
  if (typeof persist === "function") persist();
  return Object.assign({}, meal, { saved: true });
}

function markCardsFromActions(actions) {
  const cards = [];
  for (const action of actions || []) {
    if (action.type === "stamp") { markStampToday(); continue; }
    if (action.type === "set") {
      const revised = markRevise(action);
      if (revised) { markPending[revised.id] = revised; cards.push(revised); }
      continue;
    }
    if (action.type !== "log" || !action.query) continue;
    const direct = markSameDish(action.query, markFind(action.query)) ? markFind(action.query) : null;
    let meal;
    if (direct) {
      meal = markMealFromFood(direct, { grams: action.grams, unit: action.unit, fraction: null }, action.meal, action.grams);
      meal.name = direct.name;
      meal.kcalSource = "base";
    } else {
      const number = value => value == null || value === "" ? null : Number(value);
      meal = {
        id: uid(),
        name: action.query,
        type: action.meal || "snack",
        grams: action.grams,
        unit: action.unit || "g",
        kcal: number(action.kcal),
        p: number(action.p),
        f: number(action.f),
        c: number(action.c),
        kcalSource: action.kcal == null ? "" : "estimate",
        source: "mark",
        emoji: "◌"
      };
    }
    meal.saved = false;
    markPending[meal.id] = meal;
    cards.push(meal);
  }
  return cards;
}

async function markHandleLocal(text) {
  const parsed = MarkParse.parseMealUtterance(text);
  if (parsed.intent === "stamp") {
    const done = markStampToday();
    markPush("mark", markLocalReply(parsed, markSpeakContext({ stampDone: done }), []));
    return;
  }
  const saved = [];
  let missing = [];
  if (parsed.intent === "log" && parsed.items.length) {
    const built = markBuild(parsed);
    missing = built.missing;
    for (const meal of built.meals) {
      meal.saved = true;
      if (markSaveMeal(meal)) saved.push(meal);
    }
  }
  const fresh = markContext();
  const local = markLocalReply(parsed, fresh, saved, missing);
  const factual = parsed.offTopic || parsed.intent === "log" || parsed.intent === "enough" || parsed.intent === "stamp";
  const model = factual ? "" : await markModelReply(parsed, fresh);
  markPush("mark", model || local);
}

async function markHandle(text) {
  return markSend(text);
}

function markBubble(line) {
  const photo = line.image && String(line.image).indexOf("data:image/") === 0 ? '<img class="mark-photo" alt="Фото в розмові" src="' + line.image + '">' : "";
  const text = line.text ? "<p>" + esc(line.text) + "</p>" : "";
  const cards = (line.cards || []).map(meal => {
    const source = meal.kcalSource === "estimate" ? " · приблизно" : "";
    const macros = meal.p == null && meal.f == null && meal.c == null ? "" : " · Б " + (meal.p == null ? "—" : meal.p) + " Ж " + (meal.f == null ? "—" : meal.f) + " В " + (meal.c == null ? "—" : meal.c);
    const kcal = meal.kcal == null ? "без оцінки" : "≈ " + Math.round(meal.kcal) + " ккал" + macros + source;
    const button = meal.saved ? "<small>У щоденнику</small>" : '<button type="button" data-action="mark-keep" data-id="' + meal.id + '">Записати</button>';
    return "<article><b>" + esc(meal.name) + "</b><small>" + meal.grams + (meal.unit === "ml" ? " мл" : " г") + " · " + kcal + "</small>" + button + "</article>";
  }).join("");
  return '<div class="mark-bubble ' + line.role + '">' + photo + text + (cards ? '<div class="mark-cards">' + cards + "</div>" : "") + "</div>";
}

function markPaintAttach() {
  const host = $("markAttach");
  if (!host) return;
  if (!markAttachment) { host.hidden = true; host.innerHTML = ""; return; }
  host.hidden = false;
  host.innerHTML = '<img alt="Прикріплене фото" src="' + markAttachment + '"><button type="button" id="markDetach">Прибрати фото</button>';
  const detach = $("markDetach");
  if (detach) detach.onclick = () => { markAttachment = ""; markPaintAttach(); };
}

function markPaint() {
  const html = markLines.map(markBubble).join("");
  const markBox = $("markLog");
  if (markBox) {
    markBox.innerHTML = html || '<div class="mark-bubble mark"><p>' + esc(markScene().placeholder) + "</p></div>";
    markBox.scrollTop = markBox.scrollHeight;
  }
  markPaintAttach();
}

function markOpen(options) {
  const scene = markScene();
  const modal = $("modal");
  if (modal) {
    modal.classList.remove("start-flow");
    modal.classList.add("mark-chat-modal");
  }
  openModal("МАРК / " + scene.label, '<div class="mark-chat"><p class="mark-scene">' + esc(scene.hint) + '</p><div class="mark-log" id="markLog"></div><form class="mark-compose" id="markForm"><div class="mark-pending" id="markAttach" hidden></div><div class="mark-compose-row"><button class="mark-plus" id="markCam" type="button" aria-label="Прикріпити фото">+</button><input id="markFile" type="file" accept="image/*" hidden><button class="mark-plus" id="markMic" type="button" aria-label="Сказати">🎤</button><textarea id="markText" name="text" rows="1" maxlength="400" placeholder="' + esc(scene.placeholder) + '"></textarea><button class="mark-send" type="submit" aria-label="Надіслати">↑</button></div></form></div>');
  if (!markLines.length) markPush("mark", markLocalReply({ intent: "chat", offTopic: false, items: [] }, markContext(), []));
  markPaint();
  $("markForm").onsubmit = event => {
    event.preventDefault();
    const text = $("markText") ? $("markText").value : "";
    markSend(text);
  };
  $("markMic").onclick = markListen;
  $("markCam").onclick = () => $("markFile").click();
  $("markFile").onchange = async event => {
    const file = event.target.files && event.target.files[0];
    event.target.value = "";
    if (!file) return;
    const uri = await snapRead(file);
    if (!uri) return;
    markAttachment = uri;
    markPaintAttach();
    const field = $("markText");
    if (field) field.focus();
  };
  if (options && options.camera) {
    const file = $("markFile");
    if (file) file.click();
  }
}

async function markHear(apply, button) {
  if (!button || markBusy) return;
  if (location.port === "14711") {
    button.classList.add("live");
    markBusy = true;
    try {
      const response = await fetch("/mark/listen", { method: "POST" });
      const data = await response.json();
      if (data && data.text) await apply(data.text);
      else toast(data && data.reason === "denied" ? "Дозволь мікрофон і розпізнавання мовлення." : "Не почув фразу. Спробуй ще раз.");
    } catch (error) {
      toast("Голос зараз недоступний.");
    } finally {
      markBusy = false;
      button.classList.remove("live");
    }
    return;
  }
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Speech) { toast("У цьому браузері скажи текстом. На телефоні слухає застосунок."); return; }
  const recognition = new Speech();
  recognition.lang = "uk-UA";
  recognition.onresult = event => {
    const text = event.results && event.results[0] && event.results[0][0] && event.results[0][0].transcript;
    if (text) apply(text);
  };
  try { recognition.start(); } catch (error) { toast("Голос зараз недоступний."); }
}

function markListen() {
  return markHear(markHandle, $("markMic"));
}

async function markPlate(uri) {
  if (location.port !== "14711") return null;
  try {
    const response = await fetch("/mark/plate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: uri }) });
    const data = await response.json();
    return data && data.ok ? data : null;
  } catch (error) {
    return null;
  }
}

const markHome = homeApp;
homeApp = function () {
  return markHome().replace('<div class="home-quick-heading">', '<button class="mark-card" data-action="mark"><span class="mark-face">M</span><span><b>Марк</b><small>Скажи вечерю, сніданок або як ти себе почуваєш</small></span></button><div class="home-quick-heading">');
};

actions.mark = markOpen;
actions["mark-save-idea"] = button => {
  if (typeof commitPlannedMeal === "function") commitPlannedMeal(today(), button.dataset.id, 1, button.dataset.slot || "dinner");
  markOpen();
};

let snapDraft = [];
let snapToken = 0;

function snapPortionText(meal) {
  if (meal.fraction === 1) return "повна тарілка";
  if (meal.fraction === 0.5) return "половина тарілки";
  if (meal.fraction === 0.33) return "третина тарілки";
  if (meal.fraction === 0.25) return "чверть тарілки";
  if (meal.fraction) return Math.round(meal.fraction * 100) + "% тарілки";
  return "";
}

function snapApplyPortion(meal, parsed) {
  const next = Object.assign({}, meal);
  if (parsed.type) next.type = parsed.type;
  if (parsed.unit === "ml") next.unit = "ml";
  let grams = meal.grams;
  if (parsed.grams) grams = Math.round(parsed.grams);
  else if (parsed.fraction) grams = Math.round(350 * parsed.fraction);
  if (parsed.fraction) next.fraction = parsed.fraction;
  if (!parsed.grams && !parsed.fraction) return next;
  const ratio = meal.grams ? grams / meal.grams : 1;
  const rescale = value => value == null || value === "" ? null : Math.round(Number(value) * ratio * 10) / 10;
  next.grams = Math.max(1, grams);
  next.kcal = rescale(meal.kcal);
  next.p = rescale(meal.p);
  next.f = rescale(meal.f);
  next.c = rescale(meal.c);
  return next;
}

function snapFromFood(food, parsed, type) {
  const grams = parsed.grams || Math.round((Number(food.serving) || 350) * (parsed.fraction || 0.7));
  const meal = markMealFromFood(food, parsed, type, grams);
  meal.source = "photo";
  meal.fraction = parsed.fraction;
  meal.per100 = { kcal: food.kcal, p: food.p, f: food.f, c: food.c };
  return meal;
}

function snapFromVision(food) {
  const type = MarkParse.mealType(food.meal || "") || (typeof diaryTypeForNow === "function" ? diaryTypeForNow() : "snack");
  const fraction = Number(food.fraction) || null;
  const grams = Number(food.grams) || Math.round(350 * (fraction || 0.7));
  const numberOrNull = value => value == null || value === "" ? null : Number(value);
  return {
    id: uid(),
    name: String(food.name || "Страва").slice(0, 140),
    type: type,
    grams: Math.max(1, Math.round(grams)),
    unit: "g",
    kcal: numberOrNull(food.kcal),
    p: numberOrNull(food.p),
    f: numberOrNull(food.f),
    c: numberOrNull(food.c),
    source: "photo",
    emoji: "◌",
    fraction: fraction
  };
}

function snapPaintDraft() {
  const host = $("snapDraft");
  if (!host) return;
  if (!snapDraft.length) { host.innerHTML = ""; return; }
  host.innerHTML = snapDraft.map((meal, index) => {
    const portion = snapPortionText(meal);
    const types = Object.entries(MARK_NAMES).map(([type, name]) => '<button type="button" data-action="snap-type" data-index="' + index + '" data-type="' + type + '"' + (meal.type === type ? ' class="on"' : "") + ">" + name + "</button>").join("");
    const kcal = meal.kcal == null ? "калорії ще не оцінені" : "≈ " + Math.round(meal.kcal) + " ккал";
    const saved = meal.saved ? '<p class="note">У щоденнику.</p>' : '<button class="btn blue full" type="button" data-action="snap-save" data-index="' + index + '">Записати в щоденник</button>';
    return '<article class="snap-card"><b>' + esc(meal.name) + '</b><p>' + kcal + " · " + meal.grams + (meal.unit === "ml" ? " мл" : " г") + (portion ? " · " + portion : "") + '</p><div class="snap-types">' + types + "</div>" + saved + "</article>";
  }).join("");
}

function snapPieceGrams(food) {
  const name = typeof diaryNormalize === "function" ? diaryNormalize(food.name) : String(food.name || "");
  if (/хліб|батон|булоч|лаваш/.test(name)) return 40;
  if (/шинк|ковбас|сир|бекон|масло/.test(name)) return 25;
  if (/помідор|огір|салат|овоч|зелен|перець/.test(name)) return 40;
  if (/соус|майонез|сметан/.test(name)) return 15;
  const serving = Number(food.serving) || 80;
  return Math.max(15, Math.min(serving, 80));
}

function snapSum(foods, key, gramsOf) {
  if (foods.some(food => food[key] === null || food[key] === undefined || food[key] === "")) return null;
  return foods.reduce((sum, food) => sum + Number(food[key]) * gramsOf(food) / 100, 0);
}

function snapFromHits(hits, parsed, type) {
  const norm = food => typeof diaryNormalize === "function" ? diaryNormalize(food.name) : String(food.name || "");
  const dish = hits.find(food => /бутерброд|сендвіч|сандвіч/.test(norm(food)));
  const parts = hits.filter(food => food !== dish);
  const used = parts.length >= 2 ? parts : hits;
  const bits = used.slice(0, 4).map(food => food.name);
  const saidSandwich = /бутерброд|сендвіч|сандвіч/.test((parsed.items || []).join(" "));
  const name = ((dish || saidSandwich) && used.length >= 2 ? "Бутерброд: " : "") + bits.join(", ");
  const gramsOf = food => snapPieceGrams(food);
  let grams = used.reduce((sum, food) => sum + gramsOf(food), 0);
  let kcal = snapSum(used, "kcal", gramsOf);
  let p = snapSum(used, "p", gramsOf);
  let f = snapSum(used, "f", gramsOf);
  let c = snapSum(used, "c", gramsOf);
  const scale = parsed.grams ? parsed.grams / grams : parsed.fraction || 1;
  grams *= scale;
  if (kcal !== null) kcal *= scale;
  if (p !== null) p *= scale;
  if (f !== null) f *= scale;
  if (c !== null) c *= scale;
  const round1 = value => value === null ? null : Math.round(value * 10) / 10;
  return {
    id: uid(),
    name: name.slice(0, 140),
    type: type,
    grams: Math.max(1, Math.round(grams)),
    unit: "g",
    kcal: kcal === null ? null : Math.round(kcal),
    p: round1(p),
    f: round1(f),
    c: round1(c),
    source: "photo",
    emoji: "◌",
    fraction: parsed.fraction || null
  };
}

function snapOpen() {
  markOpen({ camera: true });
}

function snapOpenLegacy() {
  modalData = { mode: "photo", photo: null };
  openModal("МАРК / СФОНТАЙ", '<div class="snap-sheet"><h2 class="modal-title">Марк порахує</h2><p class="modal-sub">Фото, голос або текст. У щоденник запис лягає лише після підтвердження.</p><label class="photo-zone" id="snapZone">' + (typeof icon === "function" ? icon("camera") : "") + '<strong>Їжа, кава чи етикетка</strong><small>Камера або галерея · фото лишається на телефоні</small><input id="plateFile" type="file" accept="image/*" hidden></label><div id="photoFeedback"></div><div id="snapDraft"></div><div class="mark-log" id="snapLog"></div><form class="mark-compose" id="snapForm"><button class="mark-mic" type="button" id="snapMic" aria-label="Сказати Марку">🎤</button><input name="text" maxlength="400" placeholder="Вечеря, половина тарілки, без сметани" autocomplete="off"><button class="mark-send" type="submit" aria-label="Надіслати">↗</button></form><p class="small muted">Голос і текст уточнюють оцінку. Калорії приблизні, це не зважування.</p></div>');
  snapPaintDraft();
  markPaint();
  $("plateFile").onchange = snapTake;
  $("snapForm").onsubmit = event => {
    event.preventDefault();
    const text = new FormData(event.target).get("text");
    if (!text || markBusy) return;
    event.target.reset();
    snapHandle(String(text));
  };
  $("snapMic").onclick = () => markHear(snapHandle, $("snapMic"));
}

async function snapRead(file) {
  if (!file.type.startsWith("image/") || file.size > 25 * 1024 * 1024) { toast("Обери фото до 25 МБ"); return ""; }
  modalData.uploadBusy = true;
  try {
    const source = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    const image = await new Promise((resolve, reject) => {
      const picture = new Image();
      picture.onload = () => resolve(picture);
      picture.onerror = reject;
      picture.src = source;
    });
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 720 / Math.max(image.width, image.height));
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.72);
  } catch (error) {
    toast("Не вдалося прочитати фото.");
    return "";
  } finally {
    modalData.uploadBusy = false;
  }
}

async function snapFromImage(uri) {
  let remote = null;
  try { remote = await markRemoteTurn("Що на тарілці? Назви продукти і грами, без калорій.", uri); } catch (error) { remote = null; }
  if (remote && remote.ok) {
    const meals = [];
    for (const action of remote.actions || []) {
      if (action.type === "stamp") continue;
      if (action.type !== "log") continue;
      const built = markBuild({ type: action.meal, items: [action.query], grams: action.grams, unit: action.unit || "g", fraction: null });
      if (built.meals[0]) meals.push(Object.assign(built.meals[0], { source: "photo" }));
      else meals.push({ id: uid(), name: action.query, type: action.meal || "snack", grams: action.grams, unit: action.unit || "g", kcal: null, p: null, f: null, c: null, source: "photo", emoji: "◌", fraction: null });
    }
    if (meals.length) return { meals: meals.slice(0, 6), via: remote.reply };
  }
  if (remote && remote.reason === "quota") return { meals: [], via: "На сьогодні ліміт фото Марка вичерпано. Назви страву текстом." };
  const vision = await markPlate(uri);
  if (vision && Array.isArray(vision.foods) && vision.foods.length) return { meals: vision.foods.slice(0, 4).map(snapFromVision), via: "Марк подивився на тарілку. Оцінка приблизна." };
  if (typeof recognizePlate !== "function") return { meals: [], via: "" };
  try {
    const guesses = await recognizePlate(uri);
    const top = guesses[0];
    if (!top) return { meals: [], via: "" };
    const parsed = MarkParse.parseMealUtterance(top.query);
    parsed.items = parsed.items.length ? parsed.items : [top.query];
    const type = parsed.type || (typeof diaryTypeForNow === "function" ? diaryTypeForNow() : "snack");
    const foods = markMatchFoods(parsed);
    const meals = foods.length ? foods.map(food => snapFromFood(food, parsed, type)) : [{ id: uid(), name: top.query, type: type, grams: 180, unit: "g", kcal: null, p: null, f: null, c: null, source: "photo", emoji: "◌", fraction: null }];
    return { meals: meals, via: "На фото схоже на «" + top.query + "». Калорії з бази, порцію можна уточнити голосом." };
  } catch (error) {
    return { meals: [], via: "" };
  }
}

async function snapTake(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const uri = await snapRead(file);
  if (!uri || !$("photoFeedback")) return;
  modalData.photo = uri;
  const zone = $("snapZone");
  if (zone) zone.hidden = true;
  const token = ++snapToken;
  $("photoFeedback").innerHTML = '<img class="upload-preview" src="' + uri + '" alt="Твоє фото тарілки"><p class="note">Марк дивиться на тарілку…</p>';
  const result = await snapFromImage(uri);
  if (token !== snapToken || !$("photoFeedback")) return;
  if (result.meals.length) {
    const chosen = snapDraft.find(meal => !meal.saved);
    snapDraft = result.meals.map(meal => chosen ? Object.assign(meal, { type: chosen.type }) : meal);
  }
  const note = result.meals.length ? result.via : "Не бачу страву на фото. Скажи, що це: «Вечеря, борщ, половина тарілки».";
  $("photoFeedback").innerHTML = '<img class="upload-preview" src="' + uri + '" alt="Твоє фото тарілки"><p class="note">' + esc(note) + "</p>";
  markPush("mark", note);
  snapPaintDraft();
  markPaint();
}

async function snapHandle(text) {
  const parsed = MarkParse.parseMealUtterance(text);
  const context = markContext();
  markPush("user", text);
  if (parsed.offTopic) {
    markPush("mark", markLocalReply(parsed, context, []));
    markPaint();
    return;
  }
  if (parsed.intent === "stamp") {
    const done = markStampToday();
    markPush("mark", markLocalReply(parsed, markSpeakContext({ stampDone: done }), []));
    markPaint();
    return;
  }
  if (parsed.intent === "enough" || parsed.intent === "meditation" || parsed.intent === "workout" || parsed.intent === "advice" || parsed.intent === "emotion") {
    const local = markLocalReply(parsed, context, []);
    const model = parsed.intent === "enough" ? "" : await markModelReply(parsed, context);
    markPush("mark", model || local);
    markPaint();
    return;
  }
  let missing = [];
  if (parsed.items.length) {
    const built = markBuild(parsed);
    missing = built.missing;
    if (built.meals.length) snapDraft = snapDraft.filter(meal => meal.saved).concat(built.meals.map(meal => Object.assign(meal, { source: "photo", fraction: parsed.fraction })));
    else if (snapDraft.some(meal => !meal.saved)) snapDraft = snapDraft.map(meal => meal.saved ? meal : snapApplyPortion(Object.assign({}, meal, { type: parsed.type || meal.type }), parsed));
    else {
      const short = parsed.items.filter(item => item.length <= 40).slice(0, 3).join(", ");
      if (short) snapDraft = snapDraft.filter(meal => meal.saved).concat([{ id: uid(), name: short.slice(0, 80), type: parsed.type || (typeof diaryTypeForNow === "function" ? diaryTypeForNow() : "snack"), grams: parsed.grams || Math.round(350 * (parsed.fraction || 0.7)), unit: parsed.unit || "g", kcal: null, p: null, f: null, c: null, source: "photo", emoji: "◌", fraction: parsed.fraction }]);
    }
  } else if (snapDraft.some(meal => !meal.saved) && (parsed.type || parsed.grams || parsed.fraction)) {
    snapDraft = snapDraft.map(meal => meal.saved ? meal : snapApplyPortion(meal, parsed));
  }
  const pending = snapDraft.filter(meal => !meal.saved);
  const line = pending.map(meal => meal.name + " " + meal.grams + (meal.unit === "ml" ? " мл" : " г") + (meal.kcal == null ? "" : " ≈ " + Math.round(meal.kcal) + " ккал")).join("; ");
  const reply = pending.length ? "Бачу: " + line + ". У щоденник це ляже після «Записати»." + (missing.length ? " Не спіймав: " + missing.join(", ") + "." : "") : "Скажи страву і прийом, наприклад «вечеря, борщ, половина тарілки», або сфотографуй тарілку.";
  markPush("mark", reply);
  snapPaintDraft();
  markPaint();
}

function snapCommit(index) {
  const draft = snapDraft[index];
  if (!draft || draft.saved) return;
  const meal = {
    id: draft.id,
    name: draft.name,
    type: draft.type,
    grams: draft.grams,
    unit: draft.unit === "ml" ? "ml" : "g",
    kcal: draft.kcal == null ? null : Math.round(Number(draft.kcal)),
    p: draft.p == null ? null : Math.round(Number(draft.p)),
    f: draft.f == null ? null : Math.round(Number(draft.f)),
    c: draft.c == null ? null : Math.round(Number(draft.c)),
    source: "photo",
    emoji: draft.emoji || "◌"
  };
  if (modalData.photo && !snapDraft.some(item => item.saved)) meal.photo = modalData.photo;
  if (!markSaveMeal(meal)) { toast("Не вдалося записати."); return; }
  draft.saved = true;
  toast("Записано в «" + (MARK_NAMES[meal.type] || "щоденник") + "»: " + meal.name + (meal.kcal == null ? "" : " · ≈ " + meal.kcal + " ккал"));
  try { render(); } catch (error) {}
  snapPaintDraft();
  markPaint();
}

actions["snap-save"] = button => snapCommit(Number(button.dataset.index));
actions["snap-type"] = button => {
  const meal = snapDraft[Number(button.dataset.index)];
  if (!meal || meal.saved || !MARK_NAMES[button.dataset.type]) return;
  meal.type = button.dataset.type;
  snapPaintDraft();
};
actions.photo = () => markOpen({ camera: true });
actions["mark-keep"] = button => {
  const meal = markPending[button.dataset.id];
  if (!meal || meal.saved) return;
  if (!markSaveMeal(meal)) { toast("Не вдалося записати."); return; }
  meal.saved = true;
  markSaveChat();
  toast("Записано: " + meal.name);
  try { render(); } catch (error) {}
  markPaint();
};

const markRender = render;
render = function () {
  markRender();
  markEnsureDock();
};

function markEnsureDock() {
  let dock = $("markDock");
  if (!dock) {
    document.body.insertAdjacentHTML("beforeend", '<button type="button" id="markDock" class="mark-dock" data-action="mark"></button>');
    dock = $("markDock");
  }
  const scene = markScene();
  dock.setAttribute("aria-label", "Марк. " + scene.hint);
  dock.innerHTML = "<b>M</b>";
  const modal = $("modal");
  dock.hidden = !!(modal && modal.open && modal.classList.contains("mark-chat-modal"));
}

document.addEventListener("DOMContentLoaded", markLoadChat);
markLoadChat();

const markClose = closeModal;
closeModal = function () {
  const modal = $("modal");
  if (modal) modal.classList.remove("mark-chat-modal");
  markClose();
  const dock = $("markDock");
  if (dock) dock.hidden = false;
};
if ($("modal")) $("modal").addEventListener("close", () => { const dock = $("markDock"); if (dock) dock.hidden = false; });

const snapFoodView = foodView;
foodView = function () {
  return snapFoodView().replace("Сценарій AI-оцінки ↗", "Голос, текст і калорії Марка ↗");
};
