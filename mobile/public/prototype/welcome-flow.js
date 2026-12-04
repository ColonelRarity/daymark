/* First meeting: a calm, one-question-per-screen welcome instead of the long questionnaire.
   hello → name → how to address you → goal → numbers (can be skipped) → ready.
   Food, movement and health are not asked here. The plan starts with the planner's defaults,
   and a card on the home screen invites the person to tell about them later (the full
   questionnaire, opened at «Як живу і їм»).
   Everything stays on the device: answers go into the same draft as the questionnaire
   (daymark-start-draft-v1) after every screen, the screen number into daymark-welcome-step-v1,
   and both live in the app's own store file through storage-bridge.js. */

const WELCOME_STEP_KEY = "daymark-welcome-step-v1";
const WELCOME_LAST = 5;
const WELCOME_GOALS = [
  ["lose", "🌱", START_GOALS.lose[1], "До комфортної ваги у своєму темпі"],
  ["muscle", "💪", START_GOALS.muscle[1], "Сила, м’язи й відновлення"],
  ["gain", "🌿", START_GOALS.gain[1], "Регулярно й без поспіху"],
  ["form", "☀️", START_GOALS.form[1], "Ритм, енергія і самопочуття"]
];
let welcomeStep = 0;
let welcomeRest = null;

function welcomeStepLoad() {
  try {
    const raw = localStorage.getItem(WELCOME_STEP_KEY);
    if (raw === null) return null;
    return Math.min(WELCOME_LAST, Math.max(0, Number(raw) || 0));
  } catch (error) { return null; }
}
function welcomeStepSave() { try { localStorage.setItem(WELCOME_STEP_KEY, String(welcomeStep)); } catch (error) {} }
function welcomeStepClear() { try { localStorage.removeItem(WELCOME_STEP_KEY); } catch (error) {} }

/* The look follows the chosen address: she → Fresh, he → Ink. It can be changed later in «Оформлення». */
function welcomeTheme(sex) {
  if (sex !== "female" && sex !== "male") return;
  const value = sex === "male" ? "ink" : "fresh";
  document.documentElement.dataset.studio = value;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = value === "ink" ? "#0e1422" : "#f7f6f2";
  try { localStorage.setItem("daymark-studio-style", value); } catch (error) {}
}

function welcomeName() { return String(startDraft.answers.body.name || "").trim(); }
function welcomeWord(she, he) {
  const sex = startDraft.answers.body.sex;
  return sex === "female" ? she : sex === "male" ? he : she + " / " + he;
}

function welcomeDots() {
  return '<div class="wf-dots" aria-hidden="true">' + [1, 2, 3, 4].map(i => '<i class="' + (i <= welcomeStep ? "on" : "") + '"></i>').join("") + '</div>';
}

function welcomeHello() {
  return '<div class="wf-hero"><span class="wf-mark">↗</span><div class="wf-sun"></div></div>'
    + '<h1>Привіт. Я Daymark.</h1>'
    + '<p class="wf-lead">Допоможу рухатися до твоєї цілі маленькими кроками: без жорстких дієт, без поспіху і без докорів.</p>'
    + '<ul class="wf-promises">'
    + '<li><i>◷</i><span><b>Хвилина на знайомство</b><small>Кілька простих питань, по одному на екран.</small></span></li>'
    + '<li><i>🔒</i><span><b>Дані лишаються на телефоні</b><small>Без пошти і пароля. Профіль зберігається в застосунку на цьому пристрої.</small></span></li>'
    + '<li><i>✎</i><span><b>Усе можна змінити потім</b><small>Жодна відповідь не остаточна.</small></span></li>'
    + '</ul>';
}

function welcomeNameStep() {
  return welcomeDots() + '<h2>Як до тебе звертатися?</h2>'
    + '<p class="wf-lead">Ім’я або як тебе називають друзі. Його бачиш лише ти.</p>'
    + '<input class="wf-input" data-wf-field="body.name" maxlength="40" autocomplete="given-name" enterkeyhint="next" placeholder="Твоє ім’я" value="' + esc(welcomeName()) + '">';
}

function welcomeSexStep() {
  const name = welcomeName();
  const sex = startDraft.answers.body.sex;
  const card = (value, icon, title, line) => '<button type="button" class="wf-card' + (sex === value ? " active" : "") + '" data-wf-sex="' + value + '"><i>' + icon + '</i><span><b>' + title + '</b><small>' + line + '</small></span></button>';
  return welcomeDots() + '<h2>' + (name ? esc(name) + ", як" : "Як") + ' мені до тебе звертатися?</h2>'
    + '<p class="wf-lead">Щоб підказки звучали природно.</p>'
    + card("female", "🌸", "У жіночому роді", "«Ти молодчина, ти впоралася»")
    + card("male", "🌿", "У чоловічому роді", "«Ти молодчина, ти впорався»")
    + '<details class="wf-why"><summary>Навіщо це ще потрібно?</summary><p>Формула, якою Daymark рахує енергію в спокої, трохи відрізняється для жіночого і чоловічого тіла, приблизно на 166 ккал на день. Без цього персональна цифра калорій була б неточною. Відповідь лишається на телефоні.</p></details>';
}

function welcomeGoalStep() {
  const a = startDraft.answers;
  const custom = String(a.goal.custom || "").trim();
  const extraIds = START_EXTRA.flatMap(([, ...items]) => items.map(([id]) => id));
  const card = ([id, icon, title, line]) => '<button type="button" class="wf-card' + (a.goal.id === id && !custom ? " active" : "") + '" data-wf-goal="' + id + '"><i>' + icon + '</i><span><b>' + title + '</b><small>' + line + '</small></span></button>';
  const more = START_EXTRA.map(([title, ...items]) => '<h3>' + title + '</h3><div class="wf-chips">' + items.map(([id, label]) => '<button type="button" class="wf-chip' + (a.goal.id === id && !custom ? " active" : "") + '" data-wf-goal="' + id + '">' + label + '</button>').join("") + '</div>').join("");
  return welcomeDots() + '<h2>Чого тобі зараз хочеться найбільше?</h2>'
    + '<p class="wf-lead">Обери одне. Ціль можна змінити будь-коли.</p>'
    + WELCOME_GOALS.map(card).join("")
    + '<details class="wf-why"' + (extraIds.includes(a.goal.id) || custom ? " open" : "") + '><summary>Інша ціль</summary>' + more
    + '<label class="wf-label">Або своїми словами<input class="wf-input small" data-wf-field="goal.custom" maxlength="70" placeholder="Наприклад, пробігти перші 5 км" value="' + esc(custom) + '"></label></details>';
}

function welcomeBodyStep() {
  const field = (label, path, attrs) => '<label class="wf-label">' + label + '<input class="wf-input small" data-wf-field="' + path + '" ' + attrs + ' value="' + esc(startGet(path) == null ? "" : startGet(path)) + '"></label>';
  return welcomeDots() + '<h2>Трохи цифр для орієнтира</h2>'
    + '<p class="wf-lead">З ними план порахує твою норму. Якщо не хочеться зараз, пропусти: Daymark працюватиме і без них.</p>'
    + '<div class="wf-two">' + field("Вік", "body.age", 'type="number" inputmode="numeric" min="14" max="100" placeholder="років"') + field("Зріст", "body.height", 'type="number" inputmode="decimal" min="100" max="250" placeholder="см"') + '</div>'
    + '<div class="wf-two">' + field("Вага зараз", "body.weight", 'type="number" inputmode="decimal" min="25" max="300" step="0.1" placeholder="кг"') + field("Бажана вага", "goal.targetWeight", 'type="number" inputmode="decimal" min="25" max="300" step="0.1" placeholder="кг, якщо є"') + '</div>'
    + '<p class="wf-soft">🔒 Цифри бачиш лише ти. Вони зберігаються на цьому телефоні.</p>';
}

function welcomeReadyStep() {
  const name = welcomeName();
  let plan = null;
  try { plan = startPlan(); startDraft.preview = plan; } catch (error) {}
  const kcal = plan && plan.energy && plan.energy.target;
  const line = kcal
    ? "Твій орієнтир на початок: близько <b>" + num(kcal) + " ккал</b> на день і тиждень страв під нього."
    : "Почнемо зі щоденника без норми калорій. Додаси вік, зріст і вагу в «Моєму плані», і цифра з’явиться.";
  return '<div class="wf-hero ready"><span class="wf-mark">✓</span><div class="wf-sun"></div></div>'
    + '<h1>' + (name ? "Раді знайомству, " + esc(name) + "!" : "Раді знайомству!") + '</h1>'
    + '<p class="wf-lead">Твоя ціль: <b>' + esc(startTitle()) + '</b>.</p>'
    + '<div class="wf-summary"><p>' + line + '</p></div>'
    + '<ul class="wf-promises">'
    + '<li><i>🥗</i><span><b>Про їжу і рух розкажеш потім</b><small>На головній буде картка. Коли знайдеться хвилинка, план стане точнішим.</small></span></li>'
    + '<li><i>🔒</i><span><b>Усе збережено на телефоні</b><small>Профіль і щоденник живуть у застосунку. Копію можна зробити в «Моєму просторі».</small></span></li>'
    + '</ul>';
}

function paintWelcome() {
  const bodies = [welcomeHello, welcomeNameStep, welcomeSexStep, welcomeGoalStep, welcomeBodyStep, welcomeReadyStep];
  const next = ["Почнімо", welcomeName() ? "Далі" : "Далі без імені", "Далі", "Далі", "Далі", welcomeWord("Я готова", "Я готовий") + " ↗"][welcomeStep];
  const back = welcomeStep > 0 && welcomeStep < WELCOME_LAST ? '<button type="button" class="wf-back" data-wf-back aria-label="Назад">←</button>' : "";
  const skip = welcomeStep === 4 ? '<button type="button" class="wf-skip" data-wf-skip>Пропустити поки</button>' : "";
  const html = '<div class="wf-shell wf-s' + welcomeStep + '"><div class="wf-top">' + back + '</div><div class="wf-scroll">' + bodies[welcomeStep]() + '</div><div class="wf-foot">' + skip + '<button type="button" class="wf-next" data-wf-next>' + next + '</button></div></div>';
  openModal("ЗНАЙОМСТВО", html);
  $("modal").classList.add("welcome-flow");
  $("modal").classList.remove("start-flow");
  const scroller = document.querySelector(".wf-scroll");
  if (scroller) scroller.scrollTop = 0;
  const input = welcomeStep === 1 && document.querySelector('[data-wf-field="body.name"]');
  if (input && !input.value) setTimeout(() => { try { input.focus({ preventScroll: true }); } catch (error) {} }, 250);
}

function readWelcomeFields() {
  document.querySelectorAll("#modalBody [data-wf-field]").forEach(field => startSet(field.dataset.wfField, field.value));
}

function welcomeSave() { startDraftSave(); welcomeStepSave(); }

function openWelcome() {
  state.needsSetup = true;
  const saved = welcomeStepLoad();
  if (!(saved !== null && startDraftLoad())) {
    startDraft = { step: 0, answers: PlanEngine.normalizeAnswers({ v: 2, goal: { id: "lose" } }), relaxed: [], savedAt: "" };
    if (state.profile) {
      startDraft.answers.body.name = state.profile.name || "";
      startDraft.answers.body.sex = state.profile.sex || "";
    }
  }
  welcomeStep = saved || 0;
  paintWelcome();
}

function welcomeGo(step) {
  welcomeStep = Math.min(WELCOME_LAST, Math.max(0, step));
  welcomeSave();
  paintWelcome();
}

function welcomeNext() {
  readWelcomeFields();
  const a = startDraft.answers;
  if (welcomeStep === 2 && a.body.sex !== "female" && a.body.sex !== "male") {
    toast("Обери, як до тебе звертатися.");
    return;
  }
  if (welcomeStep === 4) {
    a.body.age = startRange(a.body.age, 14, 100);
    a.body.height = startRange(a.body.height, 100, 250);
    a.body.weight = startRange(a.body.weight, 25, 300);
    a.goal.targetWeight = startRange(a.goal.targetWeight, 25, 300);
  }
  if (welcomeStep < WELCOME_LAST) { welcomeGo(welcomeStep + 1); return; }
  welcomeFinish();
}

function welcomeFinish() {
  startDraft.step = 3;
  if (!startDraft.preview) { try { startDraft.preview = startPlan(); } catch (error) {} }
  welcomeStepClear();
  $("modal").classList.remove("welcome-flow");
  finishStart();
  if (state.startChoices && state.startChoices.meta) {
    state.startChoices.meta.welcome = { since: today(), goalId: state.active };
    persist();
  }
  try { render(); } catch (error) {}
  const name = String(state.profile && state.profile.name || "").trim();
  toast(name ? "Готово, " + name + ". Почнімо з сьогодні." : "Готово. Почнімо з сьогодні.");
}

/* ---------- which first screen ---------- */

const openFullStart = openStartFlow;
openStartFlow = function () {
  const done = state.startChoices && state.startChoices.meta && state.startChoices.meta.completed;
  if (!done && (welcomeStepLoad() !== null || !startHasDraft())) { openWelcome(); return; }
  $("modal").classList.remove("welcome-flow");
  openFullStart();
};

/* The rest of the questionnaire, after the welcome: open it on «Як живу і їм». */
function openWelcomeRest() {
  $("modal").classList.remove("welcome-flow");
  const welcome = state.startChoices && state.startChoices.meta && state.startChoices.meta.welcome;
  welcomeRest = welcome ? welcome.goalId : null;
  openFullStart();
  if (startDraft.step === 0) { startDraft.step = 1; paintStart(); }
}
actions["welcome-rest"] = openWelcomeRest;
actions["welcome-rest-hide"] = () => {
  const welcome = state.startChoices && state.startChoices.meta && state.startChoices.meta.welcome;
  if (!welcome) return;
  welcome.hiddenUntil = offset(today(), 3);
  persist();
  render();
  toast("Добре, нагадаю за кілька днів.");
};

/* Finishing the full questionnaire after the welcome replaces the welcome goal, keeping its marks. */
const finishStartBeforeWelcome = finishStart;
finishStart = function () {
  const oldId = welcomeRest;
  const old = oldId && Array.isArray(state.goals) ? state.goals.find(goal => goal && goal.id === oldId) : null;
  const sexBefore = state.profile && state.profile.sex;
  if (startDraft.answers.meta) delete startDraft.answers.meta.welcome;
  finishStartBeforeWelcome();
  welcomeRest = null;
  if (state.startChoices && state.startChoices.meta) delete state.startChoices.meta.welcome;
  if (state.profile && state.profile.sex && state.profile.sex !== sexBefore) welcomeTheme(state.profile.sex);
  if (!old || !Array.isArray(state.goals)) { persist(); try { render(); } catch (error) {} return; }
  const fresh = state.goals.find(goal => goal && goal.id === state.active);
  if (fresh) {
    fresh.checks = Object.assign({}, old.checks || {}, fresh.checks || {});
    if (old.start && old.start < fresh.start) fresh.start = old.start;
  }
  state.goals = state.goals.filter(goal => goal && goal.id !== oldId);
  persist();
  try { render(); } catch (error) {}
};

/* The home card lives in welcome-home.js: it loads last, after the studio home replaces homeApp. */

/* ---------- events ---------- */

document.addEventListener("click", event => {
  if (!$("modal").classList.contains("welcome-flow")) return;
  const sex = event.target.closest("[data-wf-sex]");
  const goal = event.target.closest("[data-wf-goal]");
  if (sex) {
    readWelcomeFields();
    startSet("body.sex", sex.dataset.wfSex);
    welcomeTheme(sex.dataset.wfSex);
    welcomeSave();
    document.querySelectorAll("[data-wf-sex]").forEach(button => button.classList.toggle("active", button === sex));
    setTimeout(() => { if (welcomeStep === 2) welcomeGo(3); }, 180);
    return;
  }
  if (goal) {
    readWelcomeFields();
    startSet("goal.id", goal.dataset.wfGoal);
    startSet("goal.custom", "");
    const input = document.querySelector('[data-wf-field="goal.custom"]');
    if (input) input.value = "";
    document.querySelectorAll("[data-wf-goal]").forEach(button => button.classList.toggle("active", button === goal));
    welcomeSave();
    return;
  }
  if (event.target.closest("[data-wf-back]")) { readWelcomeFields(); welcomeGo(welcomeStep - 1); return; }
  if (event.target.closest("[data-wf-skip]")) { ["body.age", "body.height", "body.weight", "goal.targetWeight"].forEach(path => startSet(path, "")); welcomeGo(WELCOME_LAST); return; }
  if (event.target.closest("[data-wf-next]")) welcomeNext();
});

document.addEventListener("input", event => {
  if (!event.target || !event.target.dataset || !event.target.dataset.wfField || !$("modal").classList.contains("welcome-flow")) return;
  readWelcomeFields();
  if (event.target.dataset.wfField === "goal.custom" && event.target.value.trim()) document.querySelectorAll("[data-wf-goal]").forEach(button => button.classList.remove("active"));
  if (event.target.dataset.wfField === "body.name") {
    const next = document.querySelector("[data-wf-next]");
    if (next) next.textContent = welcomeName() ? "Далі" : "Далі без імені";
  }
  clearTimeout(welcomeSave.timer);
  welcomeSave.timer = setTimeout(welcomeSave, 400);
});

document.addEventListener("keydown", event => {
  if (event.key !== "Enter" || !$("modal").classList.contains("welcome-flow")) return;
  if (!event.target || !event.target.dataset || !event.target.dataset.wfField) return;
  event.preventDefault();
  welcomeNext();
});
