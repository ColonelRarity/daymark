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

function markCut(word) {
  const stem = markStem(word);
  return stem.slice(0, Math.max(3, Math.min(stem.length - (stem.length <= 5 ? 1 : 0), 6)));
}

/* "вареники" and "вареників" are one word; "вареники" and "варення" are not. */
function markSameWord(said, named) {
  const a = String(said || ""), b = String(named || "");
  if (a.length < 3 || b.length < 3) return a === b && !!a;
  let same = 0;
  while (same < a.length && same < b.length && a[same] === b[same]) same += 1;
  if (same < 3) return false;
  const ending = /^[аеєиіїоуюяйьвмх']{0,3}$/;
  return ending.test(a.slice(same)) && ending.test(b.slice(same));
}

const markSure = new WeakSet();

const MARK_STAPLES = [
  [/^кур(к|оч|ят|яч|иц)/, "Куряче філе, запечене без олії"],
  [/^(яйц|яєц|яйк|яйце)/, "Яйце куряче, варене"],
  [/^(бігмак|біг-мак)/, "Біг Мак"],
  [/^свинин/, "Свинина, запечена без олії"],
  [/^яловичин/, "Яловичина, тушкована"],
  [/^(пюре|пюрешк)/, "Картопляне пюре"],
  [/^омлет/, "Омлет"],
  [/^(каву|кава|кави)$/, "Кава заварена без цукру"],
  [/^(чай|чаю)$/, "Чай чорний без цукру"]
];

/* What a person most likely ate when they say one plain word: the cooked, everyday product,
   not the dry grain, the powder or a restaurant dish that merely contains it. */
function markPick(query) {
  if (typeof diarySearch !== "function" || !query) return null;
  const norm = value => typeof diaryNormalize === "function" ? diaryNormalize(value) : String(value || "").toLowerCase();
  const words = norm(query).split(/\s+/).filter(word => word.length > 1);
  if (!words.length) return null;
  const stems = words.map(markCut);
  if (words.length === 1) {
    for (const [pattern, staple] of MARK_STAPLES) {
      if (!pattern.test(words[0])) continue;
      const hit = (diarySearch(staple, 6).list || []).find(food => norm(food.name) === norm(staple)) || (diarySearch(staple, 3).list || [])[0];
      if (hit) { markSure.add(hit); return hit; }
    }
  }
  const pool = new Map();
  const add = text => { try { for (const food of diarySearch(text, 16).list || []) if (!pool.has(food.id)) pool.set(food.id, food); } catch (error) {} };
  add(query);
  add(words.map(word => markStem(word)).join(" "));
  add(stems.join(" "));
  let best = null;
  let bestScore = -Infinity;
  for (const food of pool.values()) {
    const name = norm(food.name);
    if (!stems.every(stem => name.includes(stem))) continue;
    const first = name.split(/[\s,]+/)[0] || "";
    let score = 0;
    if (first.startsWith(stems[0])) score += 45;
    if (name === norm(query)) score += 60;
    if (food.quality === "common-product") score += 40;
    else if (food.quality === "user") score += 45;
    else if (food.quality === "reference") score += 12;
    else if (food.quality === "label-community") score -= 15;
    if (/варен|готов|заварен|запечен|тушкован|свіж|на воді/.test(name)) score += 14;
    if (/без цукру|без олії/.test(name)) score += 8;
    if (/сух|крупа|порошок|борошно|мелен|листок|сире|сирий|сира|концентрат|сублім|розчинн|дитяч|фасован/.test(name)) score -= 60;
    if (/з цукром|у паніровці|смажен|фастфуд|на молоці/.test(name)) score -= 10;
    if (words.length === 1 && new RegExp("(^| )(з|із|зі) [^ ]*" + stems[0]).test(name)) score -= 45;
    score -= Math.max(0, name.split(/\s+/).length - words.length) * 3;
    if (food.kcal == null || food.kcal === "") score -= 30;
    if (score > bestScore) { bestScore = score; best = food; }
  }
  if (best) {
    const first = norm(best.name).split(/[\s,]+/)[0] || "";
    if (markSameWord(words[0], first) && (words.length === 1 || bestScore >= 40)) markSure.add(best);
  }
  return best;
}

function markWholeDish(head, tail) {
  if (typeof diarySearch !== "function") return null;
  const norm = value => typeof diaryNormalize === "function" ? diaryNormalize(value) : String(value || "").toLowerCase();
  const headWord = norm(head).split(/\s+/).filter(word => word.length > 1)[0] || "";
  const headStems = norm(head).split(/\s+/).filter(word => word.length > 1).map(markCut);
  const tailStems = norm(tail).split(/\s+/).filter(word => word.length > 1).map(markCut);
  if (!headStems.length || !tailStems.length) return null;
  const pool = [];
  for (const text of [head + " з " + tail, headStems.concat(tailStems).join(" ")]) { try { pool.push(...(diarySearch(text, 12).list || [])); } catch (error) {} }
  const fits = pool.filter(food => {
    const name = norm(food.name);
    const first = name.split(/[\s,]+/)[0] || "";
    return markSameWord(headWord, first) && headStems.concat(tailStems).every(stem => name.includes(stem)) && food.kcal != null && food.kcal !== "";
  });
  if (!fits.length) return null;
  const whole = fits.sort((a, b) => norm(a.name).length - norm(b.name).length)[0];
  markSure.add(whole);
  return whole;
}

function markFindLoose(query) {
  const picked = markPick(query);
  if (picked) return picked;
  const direct = markFind(query);
  if (direct) return direct;
  const loose = markMatchFoods({ items: [query] });
  return loose[0] || null;
}

/* One piece of a thing people count: a slice of bread, an egg, a banana. */
function markUnitGrams(food, piece) {
  const name = typeof diaryNormalize === "function" ? diaryNormalize(food.name) : String(food.name || "").toLowerCase();
  if (/яйц|яєць|яйк/.test(name)) return 55;
  if (/банан/.test(name)) return 120;
  if (/яблук|груш|апельсин|персик/.test(name)) return 170;
  if (/мандарин|ківі|слив/.test(name)) return 70;
  if (/сирник|млинц|оладк|котлет|вареник|пельмен|печив|цукерк/.test(name)) return /вареник|пельмен/.test(name) ? 15 : /печив|цукерк/.test(name) ? 12 : 60;
  if (/піц/.test(name)) return 110;
  if (markIsSide(food) || piece) return snapPieceGrams(food);
  if (food.unit === "ml" || /кава|чай|сік|молок|кефір|компот|вод/.test(name)) return 250;
  return Math.round(Number(food.serving) || 100);
}

function markBuild(parsed) {
  const type = parsed.type || (typeof diaryTypeForNow === "function" ? diaryTypeForNow() : "snack");
  const amounts = Array.isArray(parsed.counts) ? parsed.counts : [];
  const rows = [];
  const missing = [];
  const seen = new Set();
  const list = parsed.items || [];
  for (let index = 0; index < list.length; index += 1) {
    let query = list[index];
    let amount = amounts[index] || {};
    let food = null;
    // "вареники з картоплею" is one dish when the base has it under that name.
    if (amounts[index + 1] && amounts[index + 1].withPrev && !amounts[index + 1].grams && !amounts[index + 1].count) {
      const whole = markWholeDish(query, list[index + 1]);
      if (whole) { food = whole; index += 1; }
    }
    let guess = false;
    if (!food) {
      food = markFindLoose(query);
      // "вареники з картоплею" without that exact dish in the base: the head alone is only a guess.
      guess = !!(amounts[index + 1] && amounts[index + 1].withPrev);
    }
    if (!food) { missing.push(query); continue; }
    if (seen.has(food.id)) continue;
    seen.add(food.id);
    rows.push({ food: food, amount: amount, guess: guess });
  }
  const plates = rows.filter(row => !markIsSide(row.food));
  const perItem = rows.some(row => row.amount.grams);
  const meals = [];
  rows.forEach(row => {
    const food = row.food;
    const amount = row.amount;
    const side = markIsSide(food);
    let grams;
    if (amount.grams) grams = amount.grams;
    else if (amount.count) grams = markUnitGrams(food, amount.piece) * amount.count;
    else if (!perItem && parsed.grams && (plates.length ? row === plates[0] : rows.length === 1)) grams = parsed.grams;
    else if (side) grams = snapPieceGrams(food);
    else if (parsed.fraction) grams = (Number(food.serving) || 350) * parsed.fraction;
    else grams = Number(food.serving) || 250;
    if (!amount.grams && grams < 15 && !side) grams = 100;
    const meal = markMealFromFood(food, Object.assign({}, parsed, { unit: amount.unit === "ml" ? "ml" : parsed.unit }), type, Math.max(1, Math.round(grams)));
    meal.sure = markSure.has(food) && !row.guess;
    meals.push(meal);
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
  const slot = typeof diaryTypeForNow === "function" ? diaryTypeForNow() : "";
  const perMeal = context.left === null ? 600 : Math.max(250, Math.min(room, 750));
  const fits = RECIPES.map(recipe => ({ recipe: recipe, estimate: recipeEstimate(recipe, 1) })).filter(row => row.estimate.kcal >= 120 && row.estimate.kcal <= perMeal + 80);
  const inSlot = fits.filter(row => !slot || slot === "snack" || row.recipe.category === slot || (slot === "lunch" && row.recipe.category === "dinner") || (slot === "dinner" && row.recipe.category === "lunch"));
  const ranked = (inSlot.length >= 3 ? inSlot : fits).sort((a, b) => (b.estimate.p || 0) / Math.max(1, b.estimate.kcal) - (a.estimate.p || 0) / Math.max(1, a.estimate.kcal));
  const list = ranked.slice(0, 3).map(row => row.recipe);
  return list.map(recipe => {
    const estimate = recipeEstimate(recipe, 1);
    return { id: recipe.id, title: recipe.title, kcal: Math.round(estimate.kcal / 10) * 10, slot: recipe.category === "dinner" ? "dinner" : recipe.category === "breakfast" ? "breakfast" : "lunch", note: context.left === null ? "ідея на один прийом" : "у межах залишку" };
  });
}

/* What Mark is allowed to know about the day. Today only: no archive, no name, no photo. */
function markDayFacts() {
  const context = markContext();
  const eaten = typeof totals === "function" ? totals(today()) : {};
  const targets = typeof macroTargets === "function" ? macroTargets() || {} : {};
  const entry = log(today());
  const profile = state.profile || {};
  const number = (value, min, max) => { const n = Number(value); return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 10) / 10 : null; };
  let planned = null;
  try { planned = typeof plannedWorkout === "function" ? plannedWorkout(today()) : null; } catch (error) { planned = null; }
  let sleep = null;
  try { const hours = typeof sleepDuration === "function" ? sleepDuration(entry.sleep) : 0; sleep = hours ? Math.round(hours * 10) / 10 : null; } catch (error) {}
  let done = 0;
  try { done = Object.keys(goal().checks || {}).length; } catch (error) {}
  let energy = {};
  try { energy = typeof dayEnergy === "function" ? dayEnergy(today()) : {}; } catch (error) {}
  return {
    left: context.left,
    target: context.target,
    eaten: context.eaten,
    steps: context.steps,
    stepGoal: number(state.settings && state.settings.steps, 500, 60000),
    meals: context.meals,
    carbs: context.carbs,
    carbTarget: context.carbTarget,
    protein: Math.round(eaten.p || 0),
    proteinTarget: number(targets.p, 1, 500),
    fat: Math.round(eaten.f || 0),
    fatTarget: number(targets.f, 1, 500),
    stamped: context.stamped,
    hour: context.hour,
    goal: context.goal,
    sex: profile.sex === "female" || profile.sex === "male" ? profile.sex : "",
    age: number(profile.age, 14, 100),
    height: number(profile.height, 100, 250),
    weight: number(profile.weight, 30, 300),
    targetWeight: number(profile.targetWeight, 30, 300),
    sleepHours: sleep,
    workoutsDone: (entry.workouts || []).slice(0, 5).map(item => String(item.name || "").slice(0, 60) + (item.minutes ? " " + item.minutes + " хв" : "")),
    plannedWorkout: planned ? String(planned.name || "").slice(0, 60) + (planned.minutes ? " " + planned.minutes + " хв" : "") : "",
    mealsPerDay: number(energy.meals, 1, 8),
    daysDone: done,
    todayMeals: (entry.meals || []).filter(item => item.source !== "demo").slice(-14).map(item => ({
      meal: item.type, name: String(item.name || "").slice(0, 60), grams: Math.round(Number(item.grams) || 0), kcal: item.kcal == null ? null : Math.round(Number(item.kcal))
    }))
  };
}

function markSpeakContext(extra) {
  return Object.assign(markDayFacts(), extra || {});
}

/* ---- Mark answers a question from what is already in the phone, when the server is silent. ---- */
function markPlanFor(kind, minutes) {
  if (typeof TRAINING_PLANS === "undefined") return null;
  let planned = null;
  try { planned = typeof plannedWorkout === "function" ? plannedWorkout(today()) : null; } catch (error) {}
  if (!kind && planned && planned.programId) {
    const own = TRAINING_PLANS.find(plan => plan.id === planned.programId);
    if (own) return own;
  }
  const place = { walk: "outdoor", cardio: "outdoor", run: "outdoor", home: "home", stretch: "home", gym: "gym" }[kind] || "";
  let pool = TRAINING_PLANS.filter(plan => !place || plan.place === place);
  if (kind === "stretch") { const soft = pool.filter(plan => /розтяж|мобіл|відновл|м.який|спин/i.test(plan.name + " " + (plan.tag || ""))); if (soft.length) pool = soft; }
  if (kind === "walk") { const walks = pool.filter(plan => /прогул|ходьб/i.test(plan.name)); if (walks.length) pool = walks; }
  if (!place) {
    try { const best = typeof trainingRecommend === "function" ? trainingRecommend() : null; if (best && best.plan) return best.plan; } catch (error) {}
  }
  if (!pool.length) return null;
  const want = Number(minutes) || 25;
  return pool.slice().sort((a, b) => Math.abs(a.minutes - want) - Math.abs(b.minutes - want))[0];
}

function markWorkoutCard(plan) {
  if (!plan) return null;
  return { kind: "workout", id: "w-" + plan.id, programId: plan.id, name: plan.name, minutes: plan.minutes, tag: plan.tag || "" };
}

function markFoodLine(facts) {
  if (!facts.target) return "Орієнтира калорій ще немає: заповни стать, вагу і зріст у плані, і я рахуватиму залишок.";
  const left = facts.left;
  if (left <= 80 && left >= -120) return "Їжа: орієнтир " + facts.target + " ккал зібраний. На сьогодні їсти достатньо, далі вода або чай.";
  if (left < -120) return "Їжа: орієнтир перевищено на " + Math.abs(left) + " ккал. Не карай себе голодом завтра, просто повертайся до плану.";
  const perDay = facts.mealsPerDay || 3;
  const mainEaten = new Set((facts.todayMeals || []).map(item => item.meal).filter(type => type === "breakfast" || type === "lunch" || type === "dinner")).size;
  const byClock = facts.hour >= 19 ? 1 : facts.hour >= 14 ? 2 : 3;
  const mealsLeft = Math.max(1, Math.min(perDay - Math.min(perDay - 1, mainEaten), byClock));
  let line = "Їжа: з’їдено " + facts.eaten + " з " + facts.target + " ккал, лишається близько " + left + ". Це " + mealsLeft + (mealsLeft === 1 ? " прийом" : " прийоми") + " приблизно по " + Math.round(left / mealsLeft / 10) * 10 + " ккал.";
  if (facts.proteinTarget && facts.protein < facts.proteinTarget - 15) line += " Білка ще треба близько " + Math.round(facts.proteinTarget - facts.protein) + " г: курка, риба, яйця, сир.";
  if (facts.carbTarget && facts.carbs > facts.carbTarget) line += " Вуглеводів уже вище орієнтира, тож далі без хліба і солодкого.";
  return line;
}

function markMoveLine(facts) {
  if (facts.workoutsDone.length) return "Рух: тренування вже є (" + facts.workoutsDone[0] + "). Досить легкої прогулянки." ;
  if (facts.plannedWorkout) return "Рух: у плані сьогодні " + facts.plannedWorkout + ". Зроби його до вечері.";
  const goalSteps = facts.stepGoal || 8000;
  if (facts.steps < goalSteps * 0.5) return "Рух: кроків " + facts.steps + " з " + goalSteps + ". Пройдись 20–30 хвилин у бадьорому темпі.";
  if (facts.steps < goalSteps) return "Рух: кроків " + facts.steps + ", до орієнтира " + (goalSteps - facts.steps) + ". Вистачить короткої прогулянки після їжі.";
  return "Рух: кроки на сьогодні зібрані (" + facts.steps + "). Можна додати розтяжку на 10 хвилин.";
}

function markSleepLine(facts) {
  if (facts.sleepHours === null) return "Сон: запису ночі немає. Цілься лягти так, щоб вийшло 7–8 годин.";
  if (facts.sleepHours < 6.5) return "Сон: було лише " + String(facts.sleepHours).replace(".", ",") + " год. Сьогодні без важкого тренування і лягай на годину раніше: недосип розганяє апетит.";
  return "Сон: " + String(facts.sleepHours).replace(".", ",") + " год, цього досить. Тримай той самий час відбою.";
}

function markKcalAnswer(parsed) {
  const amounts = parsed.counts || [];
  const cards = [];
  const lines = [];
  const missing = [];
  (parsed.items || []).forEach((query, index) => {
    const food = markFindLoose(query);
    if (!food) { missing.push(query); return; }
    if (food.kcal == null || food.kcal === "") { missing.push(query); return; }
    const amount = amounts[index] || {};
    const grams = amount.grams || (amount.count ? markUnitGrams(food, amount.piece) * amount.count : (parsed.grams && (parsed.items.length === 1 || index === 0) ? parsed.grams : Math.round(Number(food.serving) || 100)));
    const meal = markMealFromFood(food, parsed, typeof diaryTypeForNow === "function" ? diaryTypeForNow() : "snack", Math.round(grams));
    meal.saved = false;
    meal.kcalSource = "base";
    markPending[meal.id] = meal;
    cards.push(meal);
    lines.push(food.name + ": " + Math.round(Number(food.kcal)) + " ккал на 100 " + (meal.unit === "ml" ? "мл" : "г") + ", тож " + meal.grams + (meal.unit === "ml" ? " мл" : " г") + " це близько " + Math.round(meal.kcal) + " ккал");
  });
  if (!cards.length) return { text: "У базі не знайшов «" + (missing.join(", ") || parsed.text) + "». Назви продукт простіше, наприклад «гречка варена» або «куряче філе».", cards: [] };
  let text = lines.join(". ") + ".";
  if (cards.length > 1) text += " Разом близько " + Math.round(cards.reduce((sum, meal) => sum + (Number(meal.kcal) || 0), 0)) + " ккал.";
  if (missing.length) text += " Не знайшов: " + missing.join(", ") + ".";
  text += " У щоденник я цього не писав. Якщо з’їв, тисни «Записати».";
  return { text: text, cards: cards };
}

function markLocalAnswer(parsed) {
  const facts = markDayFacts();
  const kind = parsed.ask || (parsed.intent === "workout" ? "workout" : parsed.intent === "advice" ? "eat" : "today");
  if (kind === "kcal") return markKcalAnswer(parsed);
  if (kind === "workout") {
    const plan = markPlanFor("", 0);
    const card = markWorkoutCard(plan);
    let text = markMoveLine(facts);
    if (facts.sleepHours !== null && facts.sleepHours < 6) text += " Після короткої ночі бери легке навантаження.";
    if (card && !facts.workoutsDone.length) text += " Підходить «" + card.name + "», " + card.minutes + " хв.";
    return { text: text, cards: card && !facts.workoutsDone.length ? [card] : [] };
  }
  if (kind === "eat") {
    const ideas = markSuggestions(markContext());
    let text = markFoodLine(facts);
    if (facts.target && facts.left > 120 && ideas.length) text += " Ідеї в межах залишку: " + ideas.map(idea => idea.title + " (≈ " + idea.kcal + " ккал)").join("; ") + ".";
    return { text: text, cards: [] };
  }
  if (kind === "sleep") return { text: markSleepLine(facts), cards: [] };
  if (kind === "progress") {
    let text = "Закреслених днів: " + facts.daysDone + ".";
    if (facts.weight && facts.targetWeight) text += " Вага " + facts.weight + " кг, ціль " + facts.targetWeight + " кг. Спокійний темп це близько 0,5 кг на тиждень, тож попереду приблизно " + Math.max(1, Math.round(Math.abs(facts.weight - facts.targetWeight) / 0.5)) + " тижнів.";
    text += " " + markFoodLine(facts);
    return { text: text, cards: [] };
  }
  const plan = facts.workoutsDone.length ? null : markPlanFor("", 0);
  const card = markWorkoutCard(plan);
  const text = ["План на сьогодні.", "1. " + markFoodLine(facts), "2. " + markMoveLine(facts), "3. " + markSleepLine(facts), facts.stamped ? "День уже закреслений." : "Коли їжа зійдеться з орієнтиром, закресли день."].join("\n");
  return { text: text, cards: card ? [card] : [] };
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
    cards: (line.cards || []).map(meal => meal.kind === "workout" ? meal : ({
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
    for (const line of markLines) for (const meal of line.cards) if (meal && meal.id && meal.kind !== "workout") markPending[meal.id] = meal;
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

let markRemoteState = "";

/* The server answers in Ukrainian unless the message itself asks for another language. */
function markLangHint() {
  const lang = typeof uiLang === "function" ? uiLang() : "uk";
  return lang === "en" ? "\n(Reply in English.)" : lang === "ru" ? "\n(Отвечай на русском языке.)" : "";
}

async function markRemoteTurn(text, image) {
  const remote = window.MARK_REMOTE || {};
  if (!remote.url) { markRemoteState = "none"; return null; }
  const history = markLines.slice(0, -1).slice(-12).map(line => ({
    role: line.role,
    text: line.text,
    cards: (line.cards || []).filter(meal => meal.kind !== "workout").map(meal => ({ name: meal.name, grams: meal.grams, unit: meal.unit, kcal: meal.kcal, saved: !!meal.saved }))
  }));
  const response = await fetch(String(remote.url).replace(/\/$/, "") + "/v1/turn", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": "Bearer " + (remote.secret || "") },
    body: JSON.stringify({ user: markUserId(), text: String(text || "").slice(0, 600) + markLangHint(), lang: typeof uiLang === "function" ? uiLang() : "uk", image: image || null, context: markSpeakContext(), history: history })
  }).catch(error => { markRemoteState = "offline"; throw error; });
  const data = await response.json().catch(() => null);
  markRemoteState = response.status === 401 ? "auth" : data && data.ok ? "ok" : data && data.reason === "quota" ? "quota" : "error";
  return data;
}

function markStatusLine() {
  if (markRemoteState === "auth") return "Сервер Марка не прийняв ключ застосунку. Відповідаю з бази в телефоні.";
  if (markRemoteState === "offline" || markRemoteState === "error") return "Немає зв’язку з сервером Марка. Відповідаю з бази в телефоні, фото поки не розберу.";
  if (markRemoteState === "none") return "Сервер Марка не підключений. Відповідаю з бази в телефоні.";
  return "";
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
    try { remote = await markRemoteTurn(trimmed || "Подивись на це фото. Назви продукти, грами і калорії з БЖВ.", image || null); } catch (error) { remote = null; }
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
    if (action.type === "workout") {
      const card = markWorkoutCard(markPlanFor(action.kind || "", action.minutes));
      if (card && !cards.some(item => item.kind === "workout")) cards.push(card);
      continue;
    }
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
        name: String(action.query).charAt(0).toLocaleUpperCase("uk") + String(action.query).slice(1),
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
  if (parsed.intent === "ask" || parsed.intent === "advice" || parsed.intent === "workout") {
    const answer = markLocalAnswer(parsed);
    markPush("mark", answer.text, "", answer.cards);
    return;
  }
  const saved = [];
  let missing = [];
  if (parsed.intent === "log" && parsed.items.length) {
    const built = markBuild(parsed);
    missing = built.missing;
    const unsure = built.meals.filter(meal => !meal.sure);
    for (const meal of built.meals) delete meal.sure;
    if (unsure.length) {
      // A guess never goes into the diary by itself: the person confirms each card.
      for (const meal of built.meals) { meal.saved = false; meal.kcalSource = "base"; markPending[meal.id] = meal; }
      let line = "Знайшов у базі схоже. Перевір і тисни «Записати» на тому, що справді було.";
      if (missing.length) line += " Не знайшов: " + missing.join(", ") + ".";
      markPush("mark", line, "", built.meals);
      return;
    }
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
  const text = line.text ? "<p>" + esc(line.text).replace(/\n/g, "<br>") + "</p>" : (!photo && line.role === "user" && !(line.cards || []).length ? "<p>📷 Фото</p>" : "");
  const cards = (line.cards || []).map(meal => {
    if (meal.kind === "workout") return '<article class="mark-workout"><b>' + esc(meal.name) + "</b><small>" + (meal.minutes ? meal.minutes + " хв" : "") + (meal.tag ? " · " + esc(meal.tag) : "") + '</small><button type="button" data-action="mark-workout" data-id="' + esc(meal.programId || "") + '">Відкрити тренування</button></article>';
    const source = meal.kcalSource === "estimate" ? " · приблизно" : "";
    const macros = meal.p == null && meal.f == null && meal.c == null ? "" : " · Б " + (meal.p == null ? "—" : meal.p) + " Ж " + (meal.f == null ? "—" : meal.f) + " В " + (meal.c == null ? "—" : meal.c);
    const kcal = meal.kcal == null ? "без оцінки" : "≈ " + Math.round(meal.kcal) + " ккал" + macros + source;
    const button = meal.saved ? "<small>У щоденнику</small>" : '<button type="button" data-action="mark-keep" data-id="' + meal.id + '">Записати</button>';
    return "<article><b>" + esc(meal.name) + "</b><small>" + meal.grams + (meal.unit === "ml" ? " мл" : " г") + " · " + kcal + "</small>" + button + "</article>";
  }).join("");
  const open = (line.cards || []).filter(meal => meal.kind !== "workout" && !meal.saved);
  const all = open.length > 1 ? '<button type="button" class="mark-keep-all" data-action="mark-keep-all" data-ids="' + open.map(meal => esc(meal.id)).join(",") + '">Записати все · ' + Math.round(open.reduce((sum, meal) => sum + (Number(meal.kcal) || 0), 0)) + " ккал</button>" : "";
  return '<div class="mark-bubble ' + line.role + '">' + photo + text + (cards ? '<div class="mark-cards">' + cards + all + "</div>" : "") + "</div>";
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
  const status = $("markStatus");
  if (status) { const line = markStatusLine(); status.hidden = !line; status.textContent = line; }
  markPaintAttach();
}

function markOpen(options) {
  const scene = markScene();
  const modal = $("modal");
  if (modal) {
    modal.classList.remove("start-flow");
    modal.classList.add("mark-chat-modal");
  }
  openModal("МАРК / " + scene.label, '<div class="mark-chat"><p class="mark-scene">' + esc(scene.hint) + '</p><p class="mark-status" id="markStatus" hidden></p><div class="mark-log" id="markLog"></div><form class="mark-compose" id="markForm"><div class="mark-pending" id="markAttach" hidden></div><div class="mark-compose-row"><button class="mark-plus" id="markCam" type="button" aria-label="Прикріпити фото">+</button><input id="markFile" type="file" accept="image/*" hidden><button class="mark-plus" id="markMic" type="button" aria-label="Сказати">🎤</button><textarea id="markText" name="text" rows="1" maxlength="400" placeholder="' + esc(scene.placeholder) + '"></textarea><button class="mark-send" type="submit" aria-label="Надіслати">↑</button></div></form></div>');
  if (!markLines.length) markPush("mark", markLocalReply({ intent: "chat", offTopic: false, items: [] }, markContext(), []));
  markPaint();
  $("markForm").onsubmit = event => {
    event.preventDefault();
    const text = $("markText") ? $("markText").value : "";
    markSend(text);
  };
  const field = $("markText");
  if (field) field.onkeydown = event => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    markSend(field.value);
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
  recognition.lang = appLocale();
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
actions["mark-keep-all"] = button => {
  let count = 0;
  for (const id of String(button.dataset.ids || "").split(",")) {
    const meal = markPending[id];
    if (!meal || meal.saved) continue;
    if (!markSaveMeal(meal)) { toast("Не вдалося записати."); break; }
    meal.saved = true;
    count += 1;
  }
  markSaveChat();
  if (count) toast("Записано страв: " + count);
  try { render(); } catch (error) {}
  markPaint();
};
actions["mark-workout"] = button => {
  const id = button.dataset.id;
  const modal = $("modal");
  if (modal) modal.classList.remove("mark-chat-modal");
  try { closeModal(); } catch (error) {}
  try { if (typeof trainingTab !== "undefined") trainingTab = "plans"; } catch (error) {}
  navigate("move");
  if (id && typeof trainingOpen === "function") setTimeout(() => trainingOpen(id), 60);
};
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
  try { remote = await markRemoteTurn("Що на фото? Назви продукти, грами і калорії з БЖВ.", uri); } catch (error) { remote = null; }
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
