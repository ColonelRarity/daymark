import test from "node:test";
import assert from "node:assert/strict";
import { readAgent, takeQuota, dayCard, recentTalk } from "./agent.mjs";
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
