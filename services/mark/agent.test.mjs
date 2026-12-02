import test from "node:test";
import assert from "node:assert/strict";
import { readAgent, takeQuota, dayCard, recentTalk, systemPrompt, userTurn } from "./agent.mjs";
test("the next turn still sees what was already written", () => {
  const talk = recentTalk([
    { role: "user", text: "Ось бір'яні, запиши тарілку" },
    { role: "mark", text: "Записав.", cards: [{ name: "бір'яні з куркою", grams: 350, kcal: 700, saved: true }] }
  ]);
  assert.match(talk, /бір'яні з куркою 350 г 700 ккал/);
});

test("a person cannot spend the day twice", () => {
  const store = {};
  const limits = { text: 2, photo: 1 };
  assert.equal(takeQuota(store, "phone-1", "text", limits).ok, true);
  assert.equal(takeQuota(store, "phone-1", "text", limits).ok, true);
  assert.equal(takeQuota(store, "phone-1", "text", limits).ok, false);
  assert.equal(takeQuota(store, "phone-2", "photo", limits).ok, true);
  assert.equal(takeQuota(store, "phone-2", "photo", limits).ok, false);
});

test("a logged plate keeps an approximate calorie figure", () => {
  const agent = readAgent(JSON.stringify({
    reply: "Дві слойки. Цифри приблизні, поки база не підтвердить.",
    actions: [
      { type: "log", meal: "breakfast", query: "слойка з куркою", grams: 120, unit: "g", kcal: 340, p: 14, f: 18, c: 28 },
      { type: "stamp" },
      { type: "diagnose", query: "ні" }
    ]
  }));
  assert.equal(agent.actions.length, 2);
  assert.equal(agent.actions[0].kcal, 340);
  assert.equal(agent.actions[0].p, 14);
  assert.equal(agent.actions[0].query, "слойка з куркою");
  assert.equal(agent.actions[1].type, "stamp");
});

test("the day card keeps the numbers and drops the diary", () => {
  const card = dayCard({ left: 40.2, stamped: true, goal: "схуднення", mealsList: ["борщ", "торт"] });
  assert.equal(card.left, 40);
  assert.equal(card.stamped, true);
  assert.equal(card.mealsList, undefined);
});

test("Mark sees today's plates, sleep and the planned workout, and nothing older", () => {
  const card = dayCard({
    target: 2080, eaten: 900, left: 1180, protein: 40, proteinTarget: 140, sleepHours: 5.5, weight: 92.4, sex: "male",
    plannedWorkout: "Ноги без інвентарю 20 хв", workoutsDone: ["Прогулянка 30 хв"],
    todayMeals: [{ meal: "lunch", name: "Борщ", grams: 350, kcal: 175 }, { meal: "тиждень", name: "", grams: 1 }, "сміття"],
    history: [{ date: "2026-11-01" }], name: "Павло"
  });
  assert.equal(card.sleepHours, 5.5);
  assert.equal(card.weight, 92.4);
  assert.equal(card.plannedWorkout, "Ноги без інвентарю 20 хв");
  assert.deepEqual(card.todayMeals, [{ meal: "lunch", name: "Борщ", grams: 350, kcal: 175 }]);
  assert.equal(card.history, undefined);
  assert.equal(card.name, undefined);
});

test("a question may come back with a workout and no diary line", () => {
  const agent = readAgent(JSON.stringify({
    reply: "1. Їжа: лишилось 1180 ккал.\n2. Рух: ноги 20 хв.",
    actions: [{ type: "workout", kind: "home", minutes: 20 }, { type: "workout", kind: "парашут", minutes: 900 }]
  }));
  assert.deepEqual(agent.actions[0], { type: "workout", kind: "home", minutes: 20 });
  assert.deepEqual(agent.actions[1], { type: "workout", kind: "walk", minutes: 20 });
  assert.match(agent.reply, /\n2\. Рух/);
});

test("the prompt tells a question from a meal and keeps the calorie floor", () => {
  const prompt = systemPrompt();
  assert.match(prompt, /Питання не є записом у щоденник/);
  assert.match(prompt, /1500 ккал жінці і 1700 ккал чоловікові/);
  assert.match(userTurn("що робити?", dayCard({ left: 300 }), false, []), /Картка дня/);
});
