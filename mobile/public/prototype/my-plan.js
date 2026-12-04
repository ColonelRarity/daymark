/* «Мій план»: the screen right after the answers and the same screen later.
   One body (myPlanBody) renders the energy guide with its assumptions, seven days of concrete
   meals, the movement week, today, and the 2–3 reasons. "Почати мій план" turns the draft into
   state.myPlan, writes the compatibility data the week studio and the training week already read,
   and never writes a diary row. Later: edit one condition → see what changes → confirm; a saved
   week is replaced only by an explicit choice; history keeps a way back. */

const MY_PLAN_EDITS = {
  weight: { label: "Вага зараз", group: "Про мене" },
  targetWeight: { label: "Бажана вага", group: "Про мене" },
  deadline: { label: "Строк", group: "Про мене" },
  dailyActivity: { label: "Буденний рух", group: "Про мене" },
  meals: { label: "Прийоми їжі", group: "Їжа" },
  mode: { label: "Режим", group: "Їжа" },
  cookTime: { label: "Час на готування", group: "Їжа" },
  budget: { label: "Бюджет", group: "Їжа" },
  exclude: { label: "Чого не пропонувати", group: "Їжа" },
  allergies: { label: "Алергії", group: "Їжа" },
  likes: { label: "Що люблю", group: "Їжа" },
  wants: { label: "Хочу тренуватися?", group: "Рух" },
  days: { label: "Днів на тиждень", group: "Рух" },
  minutes: { label: "Тривалість", group: "Рух" },
  gear: { label: "Обладнання", group: "Рух" },
  formats: { label: "Формати", group: "Рух" },
  weekdays: { label: "Зручні дні", group: "Рух" },
  level: { label: "Підготовка", group: "Рух" },
  intensity: { label: "Інтенсивність", group: "Рух" },
  limits: { label: "Обмеження", group: "Рух" }
};

let myPlanEdit = null; // { key, preview }

/* ---------- storage: the new top-level fields survive validateState and a backup ---------- */

const originalPlanValidation = validateState;
validateState = function (data, options) {
  const out = originalPlanValidation(data, options);
  if (data.myPlan && typeof data.myPlan === "object" && data.myPlan.version === 1) {
    try { const text = JSON.stringify(data.myPlan); if (text.length <= 400000) out.myPlan = JSON.parse(text); } catch (error) {}
  }
  if (Array.isArray(data.planHistory)) {
    try { const text = JSON.stringify(data.planHistory.slice(0, 60)); if (text.length <= 800000) out.planHistory = JSON.parse(text); } catch (error) {}
  }
  if (data.analyticsMeasurements && typeof data.analyticsMeasurements === "object" && !Array.isArray(data.analyticsMeasurements)) {
    const clean = {};
    for (const [date, entry] of Object.entries(data.analyticsMeasurements).slice(0, 400)) {
      if (!entry || typeof entry !== "object") continue;
      if (typeof validDate === "function" && !validDate(date)) continue;
      const row = {};
      for (const key of ["weight", "chest", "waist", "hips", "thigh", "arm"]) {
        const value = Number(entry[key]);
        if (Number.isFinite(value) && value > 0 && value <= 500) row[key] = Math.round(value * 10) / 10;
      }
      if (Object.keys(row).length) clean[date] = row;
    }
    try { const text = JSON.stringify(clean); if (text.length <= 200000) out.analyticsMeasurements = JSON.parse(text); } catch (error) {}
  }
  if (data.startDraft && typeof data.startDraft === "object" && data.startDraft.answers) {
    try { const text = JSON.stringify(data.startDraft); if (text.length <= 200000) out.startDraft = JSON.parse(text); } catch (error) {}
  }
  const reminder = data.settings && data.settings.weighReminder;
  out.settings.weighReminder = reminder && typeof reminder === "object"
    ? { enabled: !!reminder.enabled, everyDays: [7, 14].includes(Number(reminder.everyDays)) ? Number(reminder.everyDays) : 7, time: /^([01]\d|2[0-3]):[0-5]\d$/.test(reminder.time || "") ? reminder.time : "08:00" }
    : { enabled: false, everyDays: 7, time: "08:00" };
  return out;
};

function myPlanActive() {
  return state.myPlan && state.myPlan.version === 1 && state.myPlan.status === "active" ? state.myPlan : null;
}

function myPlanStale(plan) {
  const start = plan && plan.food && plan.food.start;
  return !validDate(start) || start > today() || diff(start, today()) >= 7;
}

function myPlanRecipe(id) { return RECIPES.find(recipe => recipe.id === id); }

/* ---------- rendering ---------- */

function myPlanMeal(meal, date, index, mode) {
  const recipe = myPlanRecipe(meal.id);
  if (!recipe) return "";
  const logged = state.logs && state.logs[date] && Array.isArray(state.logs[date].meals) && state.logs[date].meals.some(x => x.name === recipe.title);
  const actions = mode === "active"
    ? '<div class="mp-meal-actions"><button type="button" data-action="week-recipe" data-id="' + recipe.id + '" data-servings="' + meal.servings + '">Рецепт ↗</button><button type="button" data-action="week-swap" data-date="' + date + '" data-index="' + index + '">Замінити ↻</button>' + (date <= today() ? '<button type="button" class="' + (logged ? "done" : "main") + '" data-action="week-log" data-date="' + date + '" data-id="' + recipe.id + '" data-servings="' + meal.servings + '" data-slot="' + esc(meal.slot || "") + '">' + (logged ? "✓ У щоденнику" : "Записати в щоденник +") + '</button>' : '') + '</div>'
    : "";
  return '<details class="mp-meal' + (logged ? " logged" : "") + '"><summary><small>' + esc(meal.name) + ' · ' + recipe.minutes + ' хв' + (logged ? ' · ✓' : '') + '</small><strong>' + esc(recipe.title) + '</strong><b>' + num(meal.kcal) + ' <i>ккал</i></b></summary><div class="mp-meal-body"><em>' + num(meal.servings, 1) + ' порц. · білки ' + num(meal.p) + ' г · жири ' + num(meal.f) + ' г · вуглеводи ' + num(meal.c) + ' г</em>' + (meal.reasons && meal.reasons.length ? '<span>' + esc(meal.reasons.join(" · ")) + '</span>' : '') + actions + '</div></details>';
}

/* Which session's swap list is open on the plan screen (by weekday), or null. */
let myPlanMoveOpen = null;

function myPlanSession(session, mode, plan) {
  const place = { home: "вдома", gym: "у залі", outdoor: "надворі" }[session.place] || "";
  const open = myPlanMoveOpen === session.weekday;
  const buttons = '<div class="mp-session-actions">' + (mode === "active" ? '<button type="button" data-action="training-open" data-id="' + session.id + '">Відкрити ↗</button>' : '') + '<button type="button" data-mp-move-swap="' + session.weekday + '" aria-expanded="' + open + '">' + (open ? "Згорнути" : "Замінити ↻") + '</button></div>';
  const card = '<article class="mp-session' + (open ? " open" : "") + '"><div><small>' + esc(session.weekdayName) + ' · ' + fdate(session.date) + '</small><strong>' + esc(session.name) + '</strong><em>' + session.minutes + ' хв · ' + place + ' · ' + esc(PlanEngine.GEAR[session.gear] || "без інвентарю").toLowerCase() + '</em>' + (session.reasons.length ? '<span>' + esc(session.reasons.join(" · ")) + '</span>' : '') + '</div>' + buttons + '</article>';
  return card + (open && plan ? myPlanMoveOptions(session, plan) : "");
}

function myPlanMoveOptions(session, plan) {
  const groups = typeof PlanEngine.moveAlternatives === "function" ? PlanEngine.moveAlternatives(plan.answers, plan.move.sessions, session.weekday) : [];
  const place = { home: "вдома", gym: "зал", outdoor: "надворі" };
  const list = groups.map(group => '<b>' + esc(group.label) + '</b><div class="mp-move-opts">' + group.options.map(option => '<button type="button" data-mp-move-pick="' + esc(option.id) + '" data-weekday="' + session.weekday + '"><strong>' + esc(option.name) + '</strong><small>' + option.minutes + ' хв · ' + place[option.place] + ' · ' + esc(option.focus) + '</small></button>').join("") + '</div>').join("");
  const back = session.picked ? '<button type="button" class="mp-move-reset" data-mp-move-pick="" data-weekday="' + session.weekday + '">Повернути те, що пропонував план</button>' : "";
  return '<div class="mp-move-swap"><p>Що поставити на ' + esc(["неділю", "понеділок", "вівторок", "середу", "четвер", "п’ятницю", "суботу"][session.weekday]) + '? Тут лише те, що підходить під твоє місце, інвентар і обмеження.</p>' + (list || '<p>Інших програм під ці умови немає.</p>') + back + '</div>';
}

/* Swap one session by hand. The choice lives in the answers, so a rebuilt plan keeps it. */
function myPlanMovePick(weekday, id) {
  const setPick = answers => {
    answers.move.picks = Object.assign({}, answers.move.picks || {});
    if (id) answers.move.picks[weekday] = id; else delete answers.move.picks[weekday];
  };
  myPlanMoveOpen = null;
  if ($("modal").classList.contains("start-flow")) {
    readStartFields();
    setPick(startDraft.answers);
    const keep = document.querySelector(".start-scroll") ? document.querySelector(".start-scroll").scrollTop : 0;
    paintStart();
    const scroller = document.querySelector(".start-scroll");
    if (scroller) scroller.scrollTop = keep;
    startDraftSave();
    return;
  }
  const plan = myPlanActive();
  if (!plan) return;
  setPick(plan.answers);
  if (state.startChoices && state.startChoices.move) setPick(state.startChoices);
  plan.move = PlanEngine.buildMove(PlanEngine.normalizeAnswers(plan.answers), plan.energy, plan.food.start);
  myPlanWriteTraining(plan);
  persist();
  openMyPlan();
  try { render(); } catch (error) {}
  toast(id ? "Заняття замінено." : "Повернуто заняття з плану.");
}

function myPlanRepaint(top) {
  const modal = $("modal");
  const pick = () => document.querySelector(".start-scroll") || document.querySelector(".plan-scroll");
  const keep = pick() ? pick().scrollTop : 0;
  if (modal.classList.contains("start-flow")) { readStartFields(); paintStart(); } else openMyPlan();
  if (pick()) pick().scrollTop = top ? 0 : keep;
}

document.addEventListener("click", event => {
  const modal = $("modal");
  if (!modal.classList.contains("start-flow") && !modal.classList.contains("plan-sheet")) return;
  const tab = event.target.closest("[data-mp-tab]");
  if (tab) { myPlanTab = tab.dataset.mpTab; myPlanMoveOpen = null; myPlanEdit = null; myPlanRepaint(!modal.classList.contains("start-flow")); return; }
  const dayPick = event.target.closest("[data-mp-day]");
  if (dayPick) { myPlanDayPick = dayPick.dataset.mpDay; myPlanRepaint(false); return; }
  const swap = event.target.closest("[data-mp-move-swap]");
  const pick = event.target.closest("[data-mp-move-pick]");
  if (pick) { myPlanMovePick(Number(pick.dataset.weekday), pick.dataset.mpMovePick); return; }
  if (!swap) return;
  const weekday = Number(swap.dataset.mpMoveSwap);
  myPlanMoveOpen = myPlanMoveOpen === weekday ? null : weekday;
  const scroller = document.querySelector(".start-scroll") || document.querySelector(".plan-scroll");
  const keep = scroller ? scroller.scrollTop : 0;
  if (modal.classList.contains("start-flow")) { readStartFields(); paintStart(); } else openMyPlan();
  const again = document.querySelector(".start-scroll") || document.querySelector(".plan-scroll");
  if (again) again.scrollTop = keep;
  const panel = document.querySelector(".mp-move-swap");
  if (panel) panel.scrollIntoView({ block: "nearest", behavior: "smooth" });
});



function myPlanShortages(plan, mode) {
  if (!plan.food.shortages.length && !plan.move.relax.length) return "";
  const food = plan.food.shortages.map(s => '<div class="mp-short"><b>' + ({ breakfast: "Сніданок", lunch: "Обід", dinner: "Вечеря", snack: "Перекус" }[s.slot] || s.slot) + ': лише ' + s.distinct + ' ' + (s.distinct === 1 ? "страва" : "страви") + ' під твої умови.</b>' + (s.options.length ? '<p>Що послабити:</p><div class="start-pills">' + s.options.slice(0, 4).map(o => '<button type="button" class="start-pill" data-myplan-relax="' + esc(o.key) + '">' + esc(o.label) + ' <i>+' + o.restores + '</i></button>').join("") + '</div>' : '<p>М’яких умов для послаблення немає — план коротший.</p>') + '</div>').join("");
  const move = plan.move.relax.length ? '<div class="mp-short"><b>Жодна програма не пройшла під обладнання й формати.</b><p>' + plan.move.relax.map(o => esc(o.label) + " (+" + o.restores + ")").join(", ") + '. Зміни одну умову нижче.</p></div>' : "";
  return '<section class="mp-block"><h3>Рецептів замало</h3><p class="mp-lead">Жорсткі умови (алергії, «ніколи», обладнання) не послаблюємо. Нижче — лише м’які.</p>' + food + move + '</section>';
}

function myPlanHead(plan, mode) {
  const dates = fdate(plan.food.start) + " — " + fdate(offset(plan.food.start, Math.max(0, (plan.food.days.length || 7) - 1)));
  if (mode === "active") return '<div class="mp-head"><b>' + esc(dates) + '</b><span>' + esc(typeof goal === "function" ? goal().title : "") + '</span></div>';
  const name = String(plan.answers.body.name || "").trim();
  return '<div class="start-hero"><span>ПЛАН НА ТИЖДЕНЬ · ' + esc(dates).toUpperCase() + '</span><h3>' + esc(name ? name + ", твій план готовий." : "Твій план готовий.") + '</h3><p>Подивись, чи все підходить. Будь-яку страву чи тренування можна замінити.</p></div>';
}

function myPlanShopping(plan) {
  if (typeof RECIPE_INGREDIENTS === "undefined" || !plan.food.days.length) return "";
  const items = {};
  for (const day of plan.food.days) for (const meal of day.meals) {
    const recipe = myPlanRecipe(meal.id);
    if (!recipe) continue;
    for (const part of recipe.ingredients) {
      const meta = RECIPE_INGREDIENTS[part.id] || { name: part.id, unit: "г", aisle: "Інше" };
      if (!items[part.id]) items[part.id] = { name: meta.name, unit: meta.unit || "г", aisle: meta.aisle || "Інше", qty: 0 };
      items[part.id].qty += part.qty * meal.servings;
    }
  }
  const list = Object.values(items).sort((a, b) => a.aisle < b.aisle ? -1 : a.aisle > b.aisle ? 1 : a.name < b.name ? -1 : 1);
  if (!list.length) return "";
  const rows = list.map(item => "<li><small>" + esc(item.aisle) + "</small> " + esc(item.name) + " <b>" + (typeof quantity === "function" ? quantity(item.qty) : Math.round(item.qty)) + " " + esc(item.unit) + "</b></li>").join("");
  return '<details class="mp-shop"><summary>Список покупок · ' + list.length + '</summary><ul>' + rows + '</ul><p class="mp-fine">З інгредієнтів плану. Вже з’їдене в щоденнику цей список не змінює.</p></details>';
}

/* The plan is four short tabs. Nothing on a tab is longer than about two screens. */
const MY_PLAN_TABS = [["today", "Сьогодні"], ["food", "Їжа"], ["move", "Рух"], ["edit", "Налаштування"]];
let myPlanTab = "today";
let myPlanDayPick = null;   // the day shown on the food tab
let myPlanGroupOpen = null; // the settings group that is unfolded

function myPlanTabs(mode) {
  const tabs = mode === "active" ? MY_PLAN_TABS : MY_PLAN_TABS.slice(0, 3);
  const current = tabs.some(([id]) => id === myPlanTab) ? myPlanTab : "today";
  return '<nav class="mp-tabs" role="tablist">' + tabs.map(([id, label]) => '<button type="button" role="tab" aria-selected="' + (id === current) + '" class="' + (id === current ? "active" : "") + '" data-mp-tab="' + id + '">' + label + '</button>').join("") + '</nav>';
}

function myPlanEnergy(compat, health) {
  if (!compat.calories) return '<section class="mp-block">' + smartPlanBody(compat) + health + '</section>';
  const range = compat.energy && compat.energy.range;
  return '<section class="mp-energy"><div class="mp-energy-top"><div class="mp-kcal"><small>ОРІЄНТИР НА ДЕНЬ</small><strong>' + num(compat.calories) + '</strong><span>ккал' + (range ? ' · від ' + num(range.low) + ' до ' + num(range.high) : '') + '</span></div><div class="mp-macros"><b><i>Білки</i>' + num(compat.p) + ' г</b><b><i>Жири</i>' + num(compat.f) + ' г</b><b><i>Вуглеводи</i>' + num(compat.c) + ' г</b></div></div><details class="mp-more"><summary>Як це пораховано</summary><div class="mp-more-body">' + smartPlanBody(compat, { bare: true }) + health + '</div></details></section>';
}

function myPlanDayView(day, plan, mode) {
  const session = plan.move.sessions.find(s => s.date === day.date);
  const added = session && session.kcal ? Math.round(session.kcal / 10) * 10 : 0;
  return day.meals.map((meal, index) => myPlanMeal(meal, day.date, index, mode)).join("") + '<p class="mp-day-sum">Разом ' + num(day.sum.kcal) + (day.target ? ' із ' + num(day.target) : '') + ' ккал · Б ' + num(day.sum.p) + ' · Ж ' + num(day.sum.f) + ' · В ' + num(day.sum.c) + (added ? '<br>День із тренуванням, тому на ' + num(added) + ' ккал більше.' : '') + '</p>';
}

function myPlanTabToday(plan, mode, compat, health, banner) {
  const day = plan.food.days.find(d => d.date === today());
  const session = plan.move.sessions.find(s => s.date === today());
  const food = day ? '<section class="mp-block"><h3>Їжа сьогодні</h3>' + myPlanDayView(day, plan, mode) + '</section>' : "";
  const next = plan.move.sessions.find(s => s.date > today());
  const move = '<section class="mp-block"><h3>Рух сьогодні</h3>' + (session ? myPlanSession(session, mode, plan) : '<p class="mp-rest">Сьогодні без тренування.' + (next ? ' Наступне: ' + esc(next.weekdayName) + ', ' + esc(next.name) + '.' : '') + (plan.move.steps ? ' Пройдись, якщо є настрій: орієнтир ' + num(plan.move.steps) + ' кроків.' : '') + '</p>') + '</section>';
  return banner + (mode === "active" ? myPlanReviewBlock(plan) : "") + myPlanEnergy(compat, health) + food + move + myPlanShortages(plan, mode)
    + (mode === "active" ? '<p class="mp-fine">У щоденник потрапляє тільки те, що ти вносиш після їжі чи тренування.</p>' : "");
}

function myPlanTabFood(plan, mode) {
  const days = plan.food.days;
  if (!days.length) return '<p class="mp-lead">Меню на цей тиждень не зібране.</p>' + myPlanShortages(plan, mode);
  const picked = days.find(d => d.date === myPlanDayPick) || days.find(d => d.date === today()) || days[0];
  const short = Object.fromEntries(START_WEEKDAYS);
  const strip = '<div class="mp-days">' + days.map(day => { const weekday = dt(day.date).getUTCDay(); const trains = plan.move.sessions.some(s => s.date === day.date); return '<button type="button" class="' + (day.date === picked.date ? "active" : "") + (day.date === today() ? " now" : "") + '" data-mp-day="' + day.date + '"><small>' + short[weekday] + '</small><b>' + dt(day.date).getUTCDate() + '</b>' + (trains ? '<i></i>' : '') + '</button>'; }).join("") + '</div>';
  const weekday = PlanEngine.WEEKDAY_NAMES[dt(picked.date).getUTCDay()];
  return strip + '<section class="mp-block"><h3>' + esc(weekday.charAt(0).toUpperCase() + weekday.slice(1)) + ', ' + fdate(picked.date) + (picked.date === today() ? ' · сьогодні' : '') + '</h3>' + myPlanDayView(picked, plan, mode) + '</section>' + myPlanShopping(plan) + myPlanShortages(plan, mode)
    + '<p class="mp-fine">Крапка під днем означає тренування.' + (plan.food.repeats ? ' Страв, що повторюються за тиждень: ' + plan.food.repeats + '.' : '') + '</p>';
}

function myPlanTabMove(plan, mode) {
  const sessions = plan.move.sessions;
  const list = sessions.length
    ? sessions.map(s => myPlanSession(s, mode, plan)).join("") + '<p class="mp-day-sum">Відпочинок: ' + plan.move.restDays.map(d => PlanEngine.WEEKDAY_NAMES[d]).join(", ") + '.' + (plan.move.steps ? '<br>Щодня орієнтир ' + num(plan.move.steps) + ' кроків.' : '') + '</p>'
    : '<p class="mp-rest">' + esc(plan.move.notes[0] || "Тренувань у плані немає.") + (plan.move.steps ? ' Орієнтир на день: ' + num(plan.move.steps) + ' кроків.' : '') + '</p>';
  const notes = plan.move.notes.length && sessions.length ? '<p>' + esc(plan.move.notes.join(" ")) + '</p>' : "";
  const why = '<details class="mp-more"><summary>Чому план саме такий</summary><div class="mp-more-body"><ol class="mp-reasons">' + plan.reasons.map(r => '<li>' + esc(r) + '</li>').join("") + '</ol>' + notes + '</div></details>';
  return '<section class="mp-block">' + list + '</section>' + why + (sessions.length ? '<p class="mp-fine">Якщо болить, паморочиться голова чи різко стало зле, зупинись. Замінити тренування прогулянкою можна завжди.</p>' : "");
}

function myPlanTabEdit(plan) {
  return myPlanEditBlock(plan) + myPlanWeighBlock() + myPlanHistoryBlock() + '<p class="mp-fine"><button type="button" class="text-btn" data-action="start-continue">Пройти анкету заново</button></p>';
}

function myPlanBody(plan, options) {
  const mode = options && options.mode || "active";
  const compat = computeSmartPlan(plan.answers, { move: plan.move });
  const flagged = Object.entries(plan.answers.health).some(([key, value]) => value === true && !["private", "skipped"].includes(key));
  const health = !flagged ? "" : plan.answers.health.private === false
    ? '<p class="mp-fine">Враховано зі здоров’я: ' + esc(START_HEALTH.filter(([key]) => plan.answers.health[key]).map(([, label]) => label).join(", ")) + '.</p>'
    : '<p class="mp-fine">Відповіді про здоров’я враховано. Тут їх не показуємо, як ти й просив / просила.</p>';
  const tab = mode !== "active" && myPlanTab === "edit" ? "today" : myPlanTab;
  const body = tab === "food" ? myPlanTabFood(plan, mode) : tab === "move" ? myPlanTabMove(plan, mode) : tab === "edit" ? myPlanTabEdit(plan) : myPlanTabToday(plan, mode, compat, health, options && options.banner || "");
  return (mode === "active" ? "" : myPlanHead(plan, mode) + myPlanTabs(mode)) + '<div class="mp-tab" data-tab="' + tab + '">' + body + '</div>';
}

/* ---------- compatibility: week studio and training week read the same plan ---------- */

function myPlanWriteWeek(plan) {
  if (typeof weekStudio === "undefined") return;
  const a = plan.answers;
  if (plan.food.days.length !== 7) {
    weekStudio = null;
    state.weekStudio = null;
    try { localStorage.removeItem(WEEK_STUDIO_KEY); } catch (error) {}
    return;
  }
  const avoid = [...new Set(a.food.allergies.filter(x => x !== "unsure").concat(a.food.exclude.never, a.food.exclude.week))].filter(key => typeof WEEK_AVOID !== "undefined" && WEEK_AVOID[key]);
  weekStudio = {
    version: 2,
    start: plan.food.start,
    created: today(),
    goalId: goal().id,
    purpose: plan.energy && plan.energy.purpose || "maintain",
    days: plan.food.days.map(day => ({ date: day.date, target: day.target, meals: day.meals.map(m => ({ id: m.id, servings: m.servings })) })),
    prefs: { meals: plan.food.days[0].meals.length, maxTime: a.food.cookTime || 0, likes: "mixed", pantry: a.food.pantry.slice(), avoid, individual: false, trainingPlace: plan.move.sessions[0] ? plan.move.sessions[0].place : "home", trainingLikes: typeof trainingPrefs !== "undefined" ? trainingPrefs.likes : "mixed", trainingGear: typeof trainingPrefs !== "undefined" ? trainingPrefs.gear : "none", trainingLevel: typeof trainingPrefs !== "undefined" ? trainingPrefs.level : "beginner", trainingFrequency: plan.move.sessions.length, trainingTime: a.move.minutes, medical: !plan.move.prescribed && a.move.wants !== "no" },
    target: plan.energy && plan.energy.ok ? plan.energy.target : null,
    maintenance: plan.energy && plan.energy.ok ? plan.energy.maintenance : null,
    rate: plan.energy && plan.energy.rateKg || null,
    energyNotice: "Меню зібрано «Моїм планом» з твоїх відповідей.",
    profile: Object.assign({}, state.profile),
    training: plan.move.sessions.map(s => ({ date: s.date, id: s.id })),
    source: "my-plan",
    names: plan.food.names
  };
  weekSave();
}

function myPlanWriteTraining(plan) {
  if (typeof trainingPrefs === "undefined") return;
  const count = plan.move.sessions.length;
  if (count >= 2 && count <= 5) {
    trainingPrefs.frequency = count;
    trainingPrefs.setup = true;
    try {
      localStorage.setItem(TRAINING_PREF_KEY, JSON.stringify(trainingPrefs));
      const signature = JSON.stringify(["goal", "likes", "place", "gear", "level", "time", "frequency", "limitations"].map(k => trainingPrefs[k]));
      localStorage.setItem(TRAINING_WEEK_KEY, JSON.stringify({ start: plan.food.start, signature, slots: plan.move.sessions.map(s => ({ date: s.date, id: s.id })) }));
    } catch (error) {}
  } else {
    try { localStorage.removeItem(TRAINING_WEEK_KEY); } catch (error) {}
  }
}

function myPlanSnapshot(plan) {
  return { version: plan.version, rulesVersion: plan.rulesVersion, energyVersion: plan.energyVersion, created: plan.created, startedOn: plan.startedOn, answers: plan.answers, food: plan.food, move: plan.move, reasons: plan.reasons, energy: plan.energy };
}

/* Make a built plan the active one. Diary is never touched. */
function startMyPlan(plan, options) {
  const opts = options || {};
  const previous = myPlanActive();
  if (previous && !opts.silentHistory) planHistoryAdd({ kind: "plan", title: "Тиждень від " + fdate(previous.food.start) + (opts.reason ? " · замінено: " + opts.reason : ""), snapshot: myPlanSnapshot(previous), rollback: true });
  const list = planHistoryList();
  let kept = 0;
  list.forEach(entry => { if (entry.snapshot) { kept++; if (kept > 4) delete entry.snapshot; } });
  state.myPlan = Object.assign({}, plan, { status: "active", startedOn: previous && previous.startedOn && !opts.fresh ? previous.startedOn : today(), reviews: previous && previous.reviews && !opts.fresh ? previous.reviews : {} });
  state.startChoices = Object.assign(PlanEngine.normalizeAnswers(plan.answers), { meta: Object.assign({}, state.startChoices && state.startChoices.meta || {}, plan.answers.meta || {}) });
  if (state.profile) {
    const b = plan.answers.body;
    if (b.weight) state.profile.weight = String(b.weight);
    if (b.age) state.profile.age = String(b.age);
    if (b.height) state.profile.height = String(b.height);
    state.profile.targetWeight = plan.answers.goal.targetWeight ? String(plan.answers.goal.targetWeight) : "";
    if (b.sex === "male" || b.sex === "female") state.profile.sex = b.sex;
  }
  applySmartPlan(computeSmartPlan(state.startChoices), { fresh: true, reason: opts.reason || (opts.fresh ? "перший розрахунок" : "оновлення плану") });
  myPlanWriteTraining(state.myPlan);
  myPlanWriteWeek(state.myPlan);
  if (!previous || opts.fresh) planHistoryAdd({ kind: "plan", title: "Почато план від " + fdate(plan.food.start), target: plan.energy && plan.energy.target || null });
  persist();
}

/* ---------- the live screen ---------- */

function openMyPlan(tab) {
  if (typeof tab === "string" && MY_PLAN_TABS.some(([id]) => id === tab)) myPlanTab = tab;
  const plan = myPlanActive();
  const scroller = document.querySelector(".plan-scroll");
  const keep = scroller ? scroller.scrollTop : 0;
  let html, head = "";
  if (!plan) {
    html = '<div class="start-hero"><span>МІЙ ПЛАН</span><h3>Плану ще немає.</h3><p>Кілька запитань, і в тебе буде орієнтир калорій, меню на тиждень і тренування під твої умови.</p></div>' + (state.dayPlan ? myPlanEnergy(state.dayPlan, "") : '') + '<button type="button" class="mp-wide primary" data-action="start-continue">' + (startHasDraft() ? "Продовжити анкету ↗" : "Скласти мій план ↗") + '</button>';
  } else {
    const stale = myPlanStale(plan);
    const drift = state.dayPlan && state.dayPlan.calories && plan.energy && plan.energy.ok && Math.abs(state.dayPlan.calories - plan.energy.target) >= 80;
    const banner = stale ? '<div class="mp-alert"><b>Цей тиждень закінчився.</b> Зібрати меню й тренування на наступний? Старий тиждень лишиться в історії.<button type="button" data-myplan-next>Зібрати наступний тиждень ↗</button></div>'
      : drift ? '<div class="mp-alert"><b>Орієнтир тепер ' + num(state.dayPlan.calories) + ' ккал</b>, а меню зібране під ' + num(plan.energy.target) + '. Можна лишити як є або перерахувати порції.<button type="button" data-myplan-next>Перерахувати меню ↗</button></div>' : "";
    head = myPlanHead(plan, "active") + myPlanTabs("active");
    html = myPlanBody(plan, { mode: "active", banner });
  }
  openModal("МІЙ ПЛАН", '<div class="plan-page">' + head + '<div class="plan-scroll">' + html + '</div></div>');
  $("modal").classList.remove("start-flow");
  $("modal").classList.add("plan-sheet");
  const next = document.querySelector(".plan-scroll");
  if (next && keep) next.scrollTop = keep;
}

/* What the person answered, in a few words, so a setting shows its value before it is opened. */
function myPlanValue(key, a) {
  const count = (n, one, few, many) => n + " " + (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);
  const names = (ids, dict) => ids.map(id => dict[id]).filter(Boolean).join(", ");
  const bags = a.food.exclude || {};
  const excluded = new Set([].concat(bags.never || [], bags.week || [], bags.sometimes || [])).size;
  const days = Object.fromEntries(START_WEEKDAYS);
  switch (key) {
    case "weight": return a.body.weight ? num(Number(a.body.weight), 1) + " кг" : "не вказано";
    case "targetWeight": return a.goal.targetWeight ? num(Number(a.goal.targetWeight), 1) + " кг" : "без цілі";
    case "deadline": return validDate(a.goal.deadline) ? fdate(a.goal.deadline, true) : "без строку";
    case "dailyActivity": return (EnergyCalc.DAILY_ACTIVITY[a.body.dailyActivity] || {}).label || "не вказано";
    case "meals": return count(a.food.meals, "прийом", "прийоми", "прийомів") + (a.food.snacks ? " і перекуси" : "");
    case "mode": return (START_FOOD_MODES[a.food.mode] || [""])[0];
    case "cookTime": return a.food.cookTime ? "до " + a.food.cookTime + " хв" : "неважливо";
    case "budget": return { low: "економно", mid: "середньо", any: "не обмежую" }[a.food.budget] || "";
    case "exclude": return excluded ? count(excluded, "продукт", "продукти", "продуктів") : "нічого";
    case "allergies": return a.food.allergies.length ? names(a.food.allergies, Object.assign({ unsure: "не впевнений" }, Object.fromEntries(START_ALLERGENS))) : "немає";
    case "likes": return a.food.likes.length ? a.food.likes.map(sGroupLabel).join(", ") : (a.food.likesText || "не вказано");
    case "wants": return { yes: "так", light: "лише легкий рух", no: "ні" }[a.move.wants] || "";
    case "days": return a.move.days + " на тиждень";
    case "minutes": return a.move.minutes + " хв";
    case "gear": return a.move.gear.length ? names(a.move.gear, PlanEngine.GEAR) : "без інвентарю";
    case "formats": return a.move.like.length ? a.move.like.map(id => (PlanEngine.FORMATS[id] || {}).label).filter(Boolean).join(", ") : "будь-які";
    case "weekdays": return a.move.weekdays.length ? START_WEEKDAYS.filter(([d]) => a.move.weekdays.includes(d)).map(([, label]) => label).join(", ") : "будь-які";
    case "level": return ((TRAINING_LEVELS.find(([id]) => id === Number(a.move.level)) || [])[1] || "не вказано");
    case "intensity": return { easy: "м’яко", moderate: "помірно", hard: "щільно" }[a.move.intensity] || "";
    case "limits": return a.move.limits.length ? names(a.move.limits, Object.fromEntries(Object.entries(PlanEngine.LIMIT_RULES).map(([id, item]) => [id, item.label]))) : "немає";
  }
  return "";
}

function myPlanEditBlock(plan) {
  const answers = PlanEngine.normalizeAnswers(state.startChoices || plan.answers);
  const groups = {};
  Object.entries(MY_PLAN_EDITS).forEach(([key, item]) => { (groups[item.group] = groups[item.group] || []).push(key); });
  const editing = myPlanEdit ? MY_PLAN_EDITS[myPlanEdit.key].group : null;
  const row = key => {
    let value = ""; try { value = myPlanValue(key, answers); } catch (error) {}
    return '<button type="button" class="mp-row' + (myPlanEdit && myPlanEdit.key === key ? " active" : "") + '" data-myplan-edit="' + key + '"><span>' + MY_PLAN_EDITS[key].label + '</span><em>' + esc(value) + '</em><i>›</i></button>' + (myPlanEdit && myPlanEdit.key === key ? myPlanEditForm(key) : "");
  };
  return '<p class="mp-lead">Обери, що змінити. Спершу покажемо, як зміниться план, і тільки потім спитаємо, чи зберігати.</p>'
    + Object.entries(groups).map(([title, keys]) => '<details class="mp-group" data-group="' + esc(title) + '"' + (editing === title || myPlanGroupOpen === title ? " open" : "") + '><summary><span>' + title + '</span><em>' + keys.length + '</em></summary><div class="mp-group-body">' + keys.map(row).join("") + '</div></details>').join("");
}

function myPlanEditForm(key) {
  const a = startDraft.answers;
  let body = "";
  if (key === "weight") body = sField("Вага зараз, кг", "body.weight", 'type="number" inputmode="decimal" min="25" max="300" step="0.1"');
  if (key === "targetWeight") body = sField("Бажана вага, кг (порожньо — без цілі по вазі)", "goal.targetWeight", 'type="number" inputmode="decimal" min="25" max="300" step="0.1"');
  if (key === "deadline") body = sField("Дата (лише перевіряє реалістичність)", "goal.deadline", 'type="date"');
  if (key === "dailyActivity") body = sPills("body.dailyActivity", Object.entries(EnergyCalc.DAILY_ACTIVITY).map(([id, item]) => [id, item.label]));
  if (key === "meals") body = sPills("food.meals", [[2, "2 прийоми"], [3, "3 прийоми"], [4, "4 і більше"]]) + '<label class="start-check"><input type="checkbox" data-field="food.snacks"' + (a.food.snacks ? " checked" : "") + '><span>Є перекуси між прийомами</span></label>';
  if (key === "mode") body = sPills("food.mode", Object.entries(START_FOOD_MODES).map(([id, [title]]) => [id, title]));
  if (key === "cookTime") body = sPills("food.cookTime", [[15, "до 15 хв"], [30, "до 30 хв"], [60, "до години"], [0, "неважливо"]]);
  if (key === "budget") body = sPills("food.budget", [["low", "Економно"], ["mid", "Середньо"], ["any", "Не обмежую"]]);
  if (key === "exclude") body = '<div class="start-exclude-list">' + START_EXCLUDE.map(startExcludeRow).join("") + '</div>';
  if (key === "allergies") body = sPills("food.allergies", START_ALLERGENS.concat([["unsure", "Не впевнена / не впевнений"]]), true);
  if (key === "likes") body = sPills("food.likes", START_LIKES.map(k => [k, sGroupLabel(k)]), true) + sField("Улюблені страви своїми словами", "food.likesText", 'maxlength="100"');
  if (key === "wants") body = sPills("move.wants", [["yes", "Так"], ["light", "Лише легкий рух"], ["no", "Ні"]]);
  if (key === "days") body = sPills("move.days", [[1, "1"], [2, "2"], [3, "3"], [4, "4"], [5, "5"]]);
  if (key === "minutes") body = sPills("move.minutes", [[15, "15 хв"], [20, "20 хв"], [30, "30 хв"], [45, "45 хв"], [60, "60 хв"]]);
  if (key === "gear") body = sPills("move.gear", Object.entries(PlanEngine.GEAR), true);
  if (key === "formats") body = sKicker("ПОДОБАЄТЬСЯ") + sPills("move.like", Object.entries(PlanEngine.FORMATS).map(([id, item]) => [id, item.label]), true) + sKicker("НЕ ХОЧУ") + sPills("move.dislike", Object.entries(PlanEngine.FORMATS).map(([id, item]) => [id, item.label]), true);
  if (key === "weekdays") body = sPills("move.weekdays", START_WEEKDAYS, true);
  if (key === "level") body = sLevels();
  if (key === "intensity") body = sPills("move.intensity", [["easy", "М’яко"], ["moderate", "Помірно"], ["hard", "Щільно"]]);
  if (key === "limits") body = sPills("move.limits", Object.entries(PlanEngine.LIMIT_RULES).map(([id, item]) => [id, item.label]), true);
  const preview = myPlanEdit.preview ? myPlanDiff(myPlanActive(), myPlanEdit.preview) : "";
  return '<div class="mp-edit"><b>' + esc(MY_PLAN_EDITS[key].label) + '</b>' + body + '<div class="mp-edit-actions"><button type="button" class="primary" data-myplan-preview>Показати, що зміниться</button><button type="button" data-myplan-cancel>Скасувати</button></div>' + preview + '</div>';
}

function myPlanDiff(current, next) {
  const lines = [];
  const t0 = current.energy && current.energy.target, t1 = next.energy && next.energy.target;
  if (t0 !== t1) lines.push("Орієнтир: " + (t0 ? num(t0) : "—") + " → " + (t1 ? num(t1) : "—") + " ккал.");
  else lines.push("Орієнтир не змінюється: " + (t1 ? num(t1) + " ккал" : "без цифри") + ".");
  const changedMeals = next.food.days.reduce((count, day, i) => count + day.meals.filter((m, j) => !current.food.days[i] || !current.food.days[i].meals[j] || current.food.days[i].meals[j].id !== m.id || current.food.days[i].meals[j].servings !== m.servings).length, 0);
  const totalMeals = next.food.days.reduce((count, day) => count + day.meals.length, 0);
  lines.push("Страв зміниться: " + changedMeals + " із " + totalMeals + (next.food.days.length !== current.food.days.length ? " · днів у плані: " + current.food.days.length + " → " + next.food.days.length : "") + ".");
  const s0 = current.move.sessions.map(s => s.weekdayName + ": " + s.name), s1 = next.move.sessions.map(s => s.weekdayName + ": " + s.name);
  lines.push(JSON.stringify(s0) === JSON.stringify(s1) ? "Рух лишається тим самим." : "Рух: " + (s1.length ? s1.join("; ") : "без тренувань") + ".");
  if (next.food.shortages.length) lines.push("Увага: під нові умови рецептів замало для " + next.food.shortages.map(s => s.slot).join(", ") + ".");
  return '<div class="mp-diff"><b>Що зміниться</b><ul>' + lines.map(l => '<li>' + esc(l) + '</li>').join("") + '</ul><div class="mp-edit-actions"><button type="button" class="primary" data-myplan-apply="week">Оновити план і тиждень</button><button type="button" data-myplan-apply="energy">Лише орієнтир, тиждень лишити</button></div><p class="mp-fine">Поточний тиждень піде в історію — його можна повернути.</p></div>';
}

/* ---------- weekly review: transparent rules on the person's own records ---------- */

function myPlanReview(plan) {
  if (!plan || !plan.startedOn) return null;
  const since = plan.startedOn;
  const days = diff(since, today());
  if (days < 7) return null;
  const weekIndex = Math.floor(days / 7);
  if (plan.reviews && plan.reviews[weekIndex]) return null;
  const from = offset(today(), -Math.min(14, days));
  const dates = [];
  for (let d = from; d <= today(); d = offset(d, 1)) dates.push(d);
  const withMeals = dates.filter(d => state.logs[d] && Array.isArray(state.logs[d].meals) && state.logs[d].meals.length);
  const complete = withMeals.filter(d => state.logs[d].nutritionComplete || state.logs[d].meals.length >= 3);
  const avg = complete.length ? Math.round(complete.reduce((sum, d) => sum + totals(d).kcal, 0) / complete.length) : 0;
  const target = plan.energy && plan.energy.ok ? plan.energy.target : 0;
  const planned = plan.move.sessions.filter(s => s.date <= today());
  const done = planned.filter(s => state.logs[s.date] && Array.isArray(state.logs[s.date].workouts) && state.logs[s.date].workouts.length);
  const base = { weekIndex, days: dates.length, records: withMeals.length, complete: complete.length, avg, target, planned: planned.length, done: done.length };
  if (withMeals.length < 4) return Object.assign(base, { noticed: "Записів їжі мало: " + withMeals.length + " із " + dates.length + " днів.", data: "дні з хоча б одним записом у щоденнику", action: null, text: "Відсутній запис не означає, що ти не їла / не їв. Орієнтир і меню не чіпаємо. Якщо зручно — записуй хоча б один прийом на день.", decline: "Гаразд" });
  if (planned.length >= 2 && done.length / planned.length < 0.5 && plan.answers.move.days > 1) return Object.assign(base, { noticed: "З " + planned.length + " запланованих занять у щоденнику є " + done.length + ".", data: "тренування в щоденнику у дні плану", action: "fewer-days", actionLabel: "Зменшити до " + (plan.answers.move.days - 1) + " на тиждень", text: "План має бути здійсненним, а не ідеальним. Менше занять, які відбуваються, краще за більше на папері. Повернути можна будь-коли.", decline: "Лишити як є" });
  if (target && complete.length >= 4 && avg > target + 250) return Object.assign(base, { noticed: "У дні з повними записами виходило ≈ " + num(avg) + " ккал при орієнтирі " + num(target) + ".", data: complete.length + " дн. з повним записом за " + dates.length + " дн.", action: null, text: "Після переїдання нічого не ріжемо. Варто перевірити, чи вистачає білка й чи не замалі порції вдень — часто вечір добирає за день.", decline: "Зрозуміло" });
  if (target && complete.length >= 4 && avg < target - 300) return Object.assign(base, { noticed: "У дні з повними записами виходило ≈ " + num(avg) + " ккал — помітно менше за орієнтир " + num(target) + ".", data: complete.length + " дн. з повним записом", action: null, text: "Нижче не опускаємо. Якщо відчуваєш голод чи втому, додай перекус зі списку; якщо все добре — просто перевір, чи все записано.", decline: "Зрозуміло" });
  const checks = (state.smartMeta && Array.isArray(state.smartMeta.weights) ? state.smartMeta.weights : []).slice().sort((a, b) => a.date < b.date ? -1 : 1);
  if (checks.length >= 3 && diff(checks[0].date, checks[checks.length - 1].date) >= 21 && complete.length >= 8 && target) {
    const change = checks[checks.length - 1].kg - checks[0].kg;
    const purpose = plan.energy.purpose;
    if (purpose === "lose" && change > -0.2 && target - 100 >= (plan.energy.floor || 0)) return Object.assign(base, { noticed: "За " + diff(checks[0].date, checks[checks.length - 1].date) + " днів вага не зменшилась (" + num(change, 1) + " кг) при повних записах.", data: checks.length + " зважування й " + complete.length + " повних днів", action: "adjust", kcal: -100, actionLabel: "Мінус 100 ккал до орієнтира", text: "Маленький крок, не урізання: −100 ккал, не нижче " + num(plan.energy.floor) + ". Якщо через два тижні без зміни — повернемось до розмови, а не до цифр.", decline: "Лишити орієнтир" });
    if ((purpose === "gain" || purpose === "muscle") && change < 0.2) return Object.assign(base, { noticed: "За " + diff(checks[0].date, checks[checks.length - 1].date) + " днів вага не зросла (" + num(change, 1) + " кг).", data: checks.length + " зважування й " + complete.length + " повних днів", action: "adjust", kcal: 100, actionLabel: "Плюс 100 ккал до орієнтира", text: "Невеликий плюс до орієнтира — і перевіримо через два тижні.", decline: "Лишити орієнтир" });
  }
  return Object.assign(base, { noticed: "Тиждень пройшов рівно: " + withMeals.length + " дн. із записами" + (planned.length ? ", занять " + done.length + " із " + planned.length : "") + ".", data: "щоденник і план за " + dates.length + " дн.", action: null, text: "Нічого міняти не пропонуємо. Якщо хочеш — зміни одну умову вище.", decline: "Добре" });
}

function myPlanReviewBlock(plan) {
  const review = myPlanReview(plan);
  if (!review) return "";
  return '<section class="mp-block mp-review"><h3>Тижневий погляд</h3><p><b>Що помітили:</b> ' + esc(review.noticed) + '</p><p><b>На яких даних:</b> ' + esc(review.data) + '.</p><p>' + esc(review.text) + '</p><div class="mp-edit-actions">' + (review.action ? '<button type="button" class="primary" data-myplan-review="apply">' + esc(review.actionLabel) + '</button>' : '') + '<button type="button" data-myplan-review="decline">' + esc(review.decline) + '</button></div><p class="mp-fine">Правило просте й записане в історію разом із рішенням. Зміни лише за згодою; відкат — в історії.</p></section>';
}

function myPlanReviewDecide(decision) {
  const plan = myPlanActive();
  const review = plan && myPlanReview(plan);
  if (!review) return;
  plan.reviews = plan.reviews || {};
  plan.reviews[review.weekIndex] = { decision, action: review.action || null, date: today() };
  if (decision === "apply" && review.action === "fewer-days") {
    const answers = PlanEngine.normalizeAnswers(state.startChoices);
    answers.move.days = Math.max(1, answers.move.days - 1);
    const next = PlanEngine.build(answers, { startIso: plan.food.start, relaxed: plan.food.relaxed });
    next.food = plan.food; // food week stays; only movement changes
    startMyPlan(next, { reason: "тижневий погляд: менше занять" });
    planHistoryAdd({ kind: "review", title: "Тижневий погляд: занять " + answers.move.days, rollback: true, snapshot: myPlanSnapshot(plan) });
  } else if (decision === "apply" && review.action === "adjust") {
    state.startChoices.meta = state.startChoices.meta || {};
    const before = state.startChoices.meta.adjust && Number(state.startChoices.meta.adjust.kcal) || 0;
    state.startChoices.meta.adjust = { kcal: before + review.kcal, reason: "тижневий погляд", date: today() };
    applySmartPlan(computeSmartPlan(state.startChoices), { fresh: false, reason: "тижневий погляд " + (review.kcal > 0 ? "+" : "") + review.kcal });
    planHistoryAdd({ kind: "review", title: "Тижневий погляд: " + (review.kcal > 0 ? "+" : "") + review.kcal + " ккал", rollbackAdjust: before, rollback: true });
  } else planHistoryAdd({ kind: "review", title: "Тижневий погляд: без змін (" + review.noticed.slice(0, 60) + ")" });
  persist();
  openMyPlan();
  try { render(); } catch (error) {}
  toast(decision === "apply" ? "Застосовано. Повернути можна в історії." : "Лишаємо як є.");
}

/* ---------- weigh-in reminder (opt-in) and history ---------- */

function myPlanWeighBlock() {
  const reminder = weighReminder();
  const pill = (on, value, label) => '<button type="button" class="start-pill' + (on ? " active" : "") + '" data-myplan-remind="' + value + '">' + label + '</button>';
  return '<details class="mp-group" data-group="weigh"' + (myPlanGroupOpen === "weigh" ? " open" : "") + '><summary><span>Вага</span><em>' + esc(myPlanWeighShort()) + '</em></summary><div class="mp-group-body"><p class="mp-lead">' + esc(weighStatusLine()) + '</p><button type="button" class="mp-wide" data-action="weigh-in">Зважитись зараз ↗</button>' + sKicker("НАГАДУВАТИ ПРО ЗВАЖУВАННЯ") + '<div class="start-pills">' + pill(!reminder.enabled, "off", "Не треба") + pill(reminder.enabled && reminder.everyDays === 7, "7", "Раз на тиждень") + pill(reminder.enabled && reminder.everyDays === 14, "14", "Раз на два тижні") + '</div>' + (reminder.enabled ? '<label class="start-field">О котрій<input type="time" id="mpRemindTime" value="' + esc(reminder.time) + '"></label>' : '') + '</div></details>';
}

function myPlanWeighShort() {
  const last = typeof latestWeightCheck === "function" ? latestWeightCheck() : null;
  if (last) return num(last.kg, 1) + " кг · " + fdate(last.date, true);
  const weight = state.profile && Number(state.profile.weight);
  return weight ? num(weight, 1) + " кг" : "ще не зважувались";
}

function myPlanHistoryBlock() {
  const list = planHistoryList().slice(0, 8);
  if (!list.length) return "";
  return '<details class="mp-group" data-group="history"' + (myPlanGroupOpen === "history" ? " open" : "") + '><summary><span>Історія змін</span><em>' + list.length + '</em></summary><div class="mp-group-body">' + list.map(entry => '<div class="mp-history"><div><small>' + fdate(entry.date, true) + '</small><b>' + esc(entry.title) + '</b>' + (entry.reason ? '<em>' + esc(entry.reason) + '</em>' : '') + '</div>' + (entry.rollback && (entry.snapshot || entry.rollbackAdjust !== undefined) ? '<button type="button" data-myplan-rollback="' + esc(entry.id) + '">Повернути</button>' : '') + '</div>').join("") + '</div></details>';
}

function myPlanRollback(id) {
  const entry = planHistoryList().find(item => item.id === id);
  if (!entry) return;
  if (entry.snapshot) {
    const restored = Object.assign({ version: 1, status: "active" }, entry.snapshot);
    startMyPlan(restored, { reason: "повернення з історії" });
    toast("Повернуто тиждень від " + fdate(restored.food.start) + ".");
  } else if (entry.rollbackAdjust !== undefined) {
    state.startChoices.meta = state.startChoices.meta || {};
    if (entry.rollbackAdjust) state.startChoices.meta.adjust = { kcal: entry.rollbackAdjust, reason: "повернення", date: today() }; else delete state.startChoices.meta.adjust;
    applySmartPlan(computeSmartPlan(state.startChoices), { fresh: false, reason: "повернення з історії" });
    toast("Орієнтир повернуто.");
  }
  entry.rollback = false;
  persist();
  openMyPlan();
  try { render(); } catch (error) {}
}

/* ---------- swaps that respect the plan's hard conditions ---------- */

function myPlanSwap(date, index) {
  const plan = myPlanActive();
  const day = plan && plan.food.days.find(d => d.date === date);
  if (!day || !day.meals[index]) return false;
  const used = new Set(plan.food.days.flatMap(d => d.meals.map(m => m.id)));
  const slot = plan.food.layout[index];
  const target = (day.target || 1800) * PlanEngine.LAYOUT[plan.food.layoutKey].fractions[index];
  const pick = PlanEngine.pickMeal(slot, target, plan.answers, plan.energy, used, String(Date.now()), new Set(plan.food.relaxed), index).pick;
  if (!pick) { toast("Під твої умови інших страв для цього прийому немає. Послаб одну м’яку умову."); return true; }
  day.meals[index] = { slot, name: day.meals[index].name, id: pick.id, servings: pick.servings, kcal: pick.kcal, p: pick.p, f: pick.f, c: pick.c, reasons: pick.reasons.slice(0, 3) };
  day.sum = day.meals.reduce((acc, m) => ({ kcal: acc.kcal + m.kcal, p: acc.p + m.p, f: acc.f + m.f, c: acc.c + m.c }), { kcal: 0, p: 0, f: 0, c: 0 });
  myPlanWriteWeek(plan);
  persist();
  if ($("modal").classList.contains("plan-sheet")) openMyPlan();
  try { render(); } catch (error) {}
  toast("Страву замінено. Список покупок оновиться.");
  return true;
}

if (typeof weekCandidate === "function") {
  const weekCandidateBeforePlan = weekCandidate;
  weekCandidate = function (recipe, prefs, slot) {
    if (!weekCandidateBeforePlan(recipe, prefs, slot)) return false;
    const plan = myPlanActive();
    if (!plan || !weekStudio || weekStudio.source !== "my-plan") return true;
    const reject = PlanEngine.foodReject(recipe, plan.answers, slot, new Set(plan.food.relaxed));
    return !reject || !reject.hard;
  };
}
if (typeof weekMealCard === "function") {
  const weekMealCardBeforePlan = weekMealCard;
  weekMealCard = function (meal, date, index) {
    const html = weekMealCardBeforePlan(meal, date, index);
    if (!weekStudio || weekStudio.source !== "my-plan" || !Array.isArray(weekStudio.names)) return html;
    return html.replace(/<small>[^<·]+ · /, '<small>' + esc(weekStudio.names[index] || "") + ' · ');
  };
}
if (actions["week-swap"]) {
  const weekSwapBeforePlan = actions["week-swap"];
  actions["week-swap"] = button => { if (weekStudio && weekStudio.source === "my-plan" && myPlanSwap(button.dataset.date, Number(button.dataset.index))) return; weekSwapBeforePlan(button); };
}
actions["start-continue"] = () => { $("modal").classList.remove("plan-sheet"); openStartFlow(); };
actions["my-plan"] = openMyPlan;

/* ---------- home: continue the questionnaire, and today's plan ---------- */

const homeBeforeMyPlan = homeApp;
homeApp = function () {
  const html = homeBeforeMyPlan();
  if (state.demo) return html;
  const plan = myPlanActive();
  if (!plan && startHasDraft() && !(state.startChoices && state.startChoices.meta && state.startChoices.meta.completed)) {
    const card = '<section class="mp-home"><span>АНКЕТА НЕ ЗАВЕРШЕНА</span><b>Відповіді збережено — план чекає.</b><button type="button" data-action="start-continue">Продовжити ↗</button></section>';
    const at = html.indexOf('<section class="day-plan-card">');
    return at >= 0 ? html.slice(0, at) + card + html.slice(at) : card + html;
  }
  if (!plan || myPlanStale(plan)) return html;
  const day = plan.food.days.find(d => d.date === selectedDate);
  const session = plan.move.sessions.find(s => s.date === selectedDate);
  if (!day && !session) return html;
  const card = '<section class="mp-home"><span>' + (selectedDate === today() ? "СЬОГОДНІ В ПЛАНІ" : "У ПЛАНІ НА " + fdate(selectedDate).toUpperCase()) + '</span>' + (day ? '<ul>' + day.meals.map(meal => { const recipe = myPlanRecipe(meal.id); return '<li>' + esc(meal.name) + ': ' + esc(recipe ? recipe.title : meal.id) + ' <i>≈ ' + num(meal.kcal) + '</i></li>'; }).join("") + '</ul>' : '') + '<b>' + (session ? '🏃 ' + esc(session.name) + ' · ' + session.minutes + ' хв' : 'Без тренування — день відпочинку') + '</b><button type="button" data-action="my-plan">Мій план ↗</button></section>';
  const at = html.indexOf('<section class="day-plan-card">');
  if (at < 0) return card + html;
  const close = html.indexOf("</section>", at);
  return html.slice(0, close + 10) + card + html.slice(close + 10);
};

/* ---------- events on the plan sheet ---------- */

document.addEventListener("click", event => {
  if (!$("modal").classList.contains("plan-sheet")) return;
  const edit = event.target.closest("[data-myplan-edit]");
  const preview = event.target.closest("[data-myplan-preview]");
  const cancel = event.target.closest("[data-myplan-cancel]");
  const apply = event.target.closest("[data-myplan-apply]");
  const next = event.target.closest("[data-myplan-next]");
  const relax = event.target.closest("[data-myplan-relax]");
  const review = event.target.closest("[data-myplan-review]");
  const remind = event.target.closest("[data-myplan-remind]");
  const rollback = event.target.closest("[data-myplan-rollback]");
  const plan = myPlanActive();
  if (plan && myPlanEdit && startHandleControl(event.target)) { myPlanEdit.preview = null; openMyPlan(); return; }
  if (edit) {
    startDraft = { step: 0, answers: PlanEngine.normalizeAnswers(state.startChoices), relaxed: plan ? plan.food.relaxed.slice() : [], savedAt: "" };
    if (myPlanEdit && myPlanEdit.key === edit.dataset.myplanEdit) { myPlanEdit = null; openMyPlan(); return; }
    myPlanEdit = { key: edit.dataset.myplanEdit, preview: null };
    myPlanGroupOpen = MY_PLAN_EDITS[myPlanEdit.key].group;
    openMyPlan("edit");
    const block = document.querySelector(".mp-edit");
    if (block) block.scrollIntoView({ block: "nearest", behavior: "smooth" });
    return;
  }
  if (cancel) { myPlanEdit = null; openMyPlan(); return; }
  if (preview && plan && myPlanEdit) {
    readStartFields();
    if (typeof startValidate === "function") { const step = startDraft.step; startDraft.step = 0; const ok = startValidate(); startDraft.step = step; if (!ok) return; }
    myPlanEdit.preview = PlanEngine.build(startDraft.answers, { startIso: plan.food.start, relaxed: startDraft.relaxed });
    openMyPlan();
    const block = document.querySelector(".mp-diff");
    if (block) block.scrollIntoView({ block: "center", behavior: "smooth" });
    return;
  }
  if (apply && plan && myPlanEdit && myPlanEdit.preview) {
    const label = MY_PLAN_EDITS[myPlanEdit.key].label.toLowerCase();
    const nextPlan = myPlanEdit.preview;
    if (apply.dataset.myplanApply === "energy") { nextPlan.food = plan.food; nextPlan.move = plan.move; }
    startMyPlan(nextPlan, { reason: "змінено: " + label });
    myPlanEdit = null;
    openMyPlan();
    try { render(); } catch (error) {}
    toast(apply.dataset.myplanApply === "energy" ? "Орієнтир оновлено, тиждень лишився." : "План оновлено. Попередній тиждень — в історії.");
    return;
  }
  if (next && plan) {
    const answers = PlanEngine.normalizeAnswers(state.startChoices);
    const fresh = PlanEngine.build(answers, { startIso: today(), relaxed: plan.food.relaxed });
    startMyPlan(fresh, { reason: myPlanStale(plan) ? "новий тиждень" : "нова цифра орієнтира" });
    openMyPlan();
    try { render(); } catch (error) {}
    toast("Новий тиждень зібрано. Попередній — в історії.");
    return;
  }
  if (relax && plan) {
    const key = relax.dataset.myplanRelax;
    const relaxed = plan.food.relaxed.includes(key) ? plan.food.relaxed : plan.food.relaxed.concat(key);
    const rebuilt = PlanEngine.build(plan.answers, { startIso: plan.food.start, relaxed });
    rebuilt.move = plan.move;
    startMyPlan(rebuilt, { reason: "послаблено: " + PlanEngine.relaxLabel(key) });
    openMyPlan();
    try { render(); } catch (error) {}
    toast("Умову послаблено. Меню зібрано заново.");
    return;
  }
  if (review) { myPlanReviewDecide(review.dataset.myplanReview); return; }
  if (remind) {
    const value = remind.dataset.myplanRemind;
    const current = weighReminder();
    state.settings.weighReminder = value === "off" ? { enabled: false, everyDays: current.everyDays, time: current.time } : { enabled: true, everyDays: Number(value), time: current.time };
    persist();
    openMyPlan();
    try { render(); } catch (error) {}
    return;
  }
  if (rollback) { myPlanRollback(rollback.dataset.myplanRollback); }
});

document.addEventListener("change", event => {
  if (event.target && event.target.id === "mpRemindTime") {
    const current = weighReminder();
    if (/^([01]\d|2[0-3]):[0-5]\d$/.test(event.target.value)) { state.settings.weighReminder = Object.assign(current, { time: event.target.value }); persist(); }
  }
});

$("modal").addEventListener("close", () => { myPlanEdit = null; myPlanTab = "today"; myPlanDayPick = null; myPlanGroupOpen = null; });
document.addEventListener("toggle", event => {
  const group = event.target;
  if (!group.classList || !group.classList.contains("mp-group")) return;
  if (group.open) myPlanGroupOpen = group.dataset.group; else if (myPlanGroupOpen === group.dataset.group) myPlanGroupOpen = null;
}, true);

/* The recipe browser reads the plan. It does not ask meal count, exclusions, pantry, time or budget again. */
const matchedFromPlan = typeof matchedRecipes === "function" ? matchedRecipes : null;
if (matchedFromPlan) matchedRecipes = function () {
  const list = matchedFromPlan();
  if (!state.startChoices || typeof PlanEngine === "undefined") return list;
  const answers = PlanEngine.normalizeAnswers(state.startChoices);
  const relaxed = new Set(state.myPlan && state.myPlan.food ? state.myPlan.food.relaxed : []);
  return list.filter(recipe => !PlanEngine.foodReject(recipe, answers, null, relaxed));
};
let menuSeededFromPlan = false;
function seedMenuFromPlan() {
  if (menuSeededFromPlan || !state.startChoices || !state.startChoices.food || typeof recipeFilter === "undefined") return;
  const food = state.startChoices.food;
  menuSeededFromPlan = true;
  if (food.cookTime) recipeFilter.maxTime = Number(food.cookTime) || 0;
  if (food.budget === "low") recipeFilter.collection = "budget";
  if (Array.isArray(food.pantry) && food.pantry.length && typeof RECIPE_INGREDIENTS !== "undefined") recipeFilter.pantry = food.pantry.filter(id => RECIPE_INGREDIENTS[id]);
  const avoid = [];
  const bags = food.exclude || {};
  for (const key of ["never", "week"]) for (const id of bags[key] || []) if (["fish", "dairy", "egg", "nuts"].includes(id) && !avoid.includes(id)) avoid.push(id);
  if (avoid.length) recipeFilter.exclude = avoid;
}
const recipesFromPlan = typeof recipesView === "function" ? recipesView : null;
if (recipesFromPlan) recipesView = function () { seedMenuFromPlan(); const html = recipesFromPlan(); return html.replace("Продукти · час · побажання", "Уже з твого плану"); };

/* ---------- English layer for the new screens ---------- */

if (typeof UI_PHRASES !== "undefined") UI_PHRASES.push(
  ["Почати мій план ↗", "Start my plan ↗"], ["Показати мій план ↗", "Show my plan ↗"], ["Далі: як живу і їм ↗", "Next: how I live and eat ↗"], ["Далі: який рух ↗", "Next: how I move ↗"],
  ["Якої зміни ти хочеш?", "What do you want to change?"], ["Як ти живеш і їси?", "How do you live and eat?"], ["Який рух тобі підходить?", "What movement suits you?"],
  ["ОРІЄНТИР НА ДЕНЬ", "DAILY GUIDE"], ["Орієнтир енергії", "Energy guide"], ["Чому так", "Why this"], ["Рух на тиждень", "Movement this week"], ["Змінити одну умову", "Change one condition"],
  ["Показати, що зміниться", "Show what changes"], ["Оновити план і тиждень", "Update plan and week"], ["Лише орієнтир, тиждень лишити", "Guide only, keep the week"], ["Скасувати", "Cancel"],
  ["Тижневий погляд", "Weekly look"], ["Що помітили:", "What we noticed:"], ["На яких даних:", "Based on:"], ["Історія", "History"], ["Повернути", "Restore"], ["Рецептів замало", "Not enough recipes"],
  ["Замінити ↻", "Swap ↻"], ["Рецепт ↗", "Recipe ↗"], ["Внести після їжі +", "Log after eating +"], ["✓ У щоденнику", "✓ In the diary"], ["відпочинок від тренувань", "rest from training"],
  ["СЬОГОДНІ В ПЛАНІ", "TODAY IN THE PLAN"], ["СЬОГОДНІ", "TODAY"], ["Мій план ↗", "My plan ↗"], ["Зважитись зараз ↗", "Weigh in now ↗"], ["Вимкнено", "Off"], ["Раз на 7 днів", "Every 7 days"], ["Раз на 14 днів", "Every 14 days"],
  ["Продовжити пізніше — відповіді збережено", "Continue later — answers are saved"], ["Продовжити ↗", "Continue ↗"], ["Пройти анкету заново", "Redo the questionnaire"], ["Звідки цифра? ↗", "Where does the number come from? ↗"],
  ["впевненість висока", "high confidence"], ["впевненість середня", "medium confidence"], ["впевненість низька", "low confidence"], ["Жіноча", "Female"], ["Чоловіча", "Male"], ["← Назад", "← Back"]
);
