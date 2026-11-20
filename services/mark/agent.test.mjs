import test from "node:test";
import assert from "node:assert/strict";
import { readAgent, takeQuota, dayCard } from "./agent.mjs";

test("a person cannot spend the day twice", () => {
  const store = {};
  const limits = { text: 2, photo: 1 };
  assert.equal(takeQuota(store, "phone-1", "text", limits).ok, true);
  assert.equal(takeQuota(store, "phone-1", "text", limits).ok, true);
  assert.equal(takeQuota(store, "phone-1", "text", limits).ok, false);
  assert.equal(takeQuota(store, "phone-2", "photo", limits).ok, true);
  assert.equal(takeQuota(store, "phone-2", "photo", limits).ok, false);
});

test("the model may name the food and the grams, not the calories", () => {
  const agent = readAgent(JSON.stringify({
    reply: "Записав борщ і хліб. На сьогодні достатньо.",
    actions: [
      { type: "log", meal: "dinner", query: "борщ", grams: 175, unit: "g", kcal: 999 },
      { type: "log", meal: "dinner", query: "хліб", grams: 40, unit: "g" },
      { type: "stamp" },
      { type: "diagnose", query: "ні" }
    ]
  }));
  assert.equal(agent.actions.length, 3);
  assert.equal(agent.actions[0].kcal, undefined);
  assert.equal(agent.actions[0].query, "борщ");
  assert.equal(agent.actions[2].type, "stamp");
});

test("the day card keeps the numbers and drops the diary", () => {
  const card = dayCard({ left: 40.2, stamped: true, goal: "схуднення", mealsList: ["борщ", "торт"] });
  assert.equal(card.left, 40);
  assert.equal(card.stamped, true);
  assert.equal(card.mealsList, undefined);
});
