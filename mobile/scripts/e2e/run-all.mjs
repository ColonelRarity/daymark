#!/usr/bin/env node
/* Walks the live prototype the way a person does, in the Chrome that is already on this Mac.
   Starts its own prototype server on a throwaway store and a stand-in for Mark's server, so
   nothing here touches a real diary or spends model money.
   Usage: npm run test:e2e   (from mobile/)   ·   add --show to watch the browser. */
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const fixtures = path.join(here, "fixtures");
const PORT = 14711, MARK_PORT = 8799;
const URL = "http://127.0.0.1:" + PORT + "/index.html";
const store = fs.mkdtempSync(path.join(os.tmpdir(), "daymark-e2e-"));
let failed = 0;
const ok = (name, cond, extra) => { if (!cond) failed += 1; console.log((cond ? "PASS " : "FAIL ") + name + (extra ? " · " + extra : "")); };
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

const server = spawn(process.execPath, [path.join(here, "..", "prototype-server.mjs"), "--port", String(PORT), "--dir", store], { stdio: "ignore" });
const markSeen = [];
const mark = http.createServer((req, res) => {
  const head = { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Authorization, Content-Type" };
  if (req.method === "OPTIONS") { res.writeHead(204, head); return res.end(); }
  let body = ""; req.on("data", chunk => body += chunk); req.on("end", () => {
    const turn = JSON.parse(body || "{}"); markSeen.push(turn);
    let out = { reply: "Ок.", actions: [] };
    if (turn.image) out = { reply: "Бачу курячу грудку з рисом і салат. Разом близько 520 ккал.", actions: [
      { type: "log", meal: "lunch", query: "куряча грудка на грилі", grams: 150, unit: "g", kcal: 248, p: 46, f: 5, c: 0 },
      { type: "log", meal: "lunch", query: "рис варений", grams: 180, unit: "g", kcal: 234, p: 4, f: 0.5, c: 51 },
      { type: "log", meal: "lunch", query: "салат з огірків і помідорів", grams: 120, unit: "g", kcal: 40, p: 1, f: 2, c: 5 }] };
    else if (/робити/.test(turn.text || "")) out = { reply: "1. Їжа: бери білок.\n2. Рух: 20 хв вдома.", actions: [{ type: "workout", kind: "home", minutes: 20 }] };
    res.writeHead(200, head); res.end(JSON.stringify(Object.assign({ ok: true, quota: { text: 30, photo: 5 } }, out)));
  });
}).listen(MARK_PORT, "127.0.0.1");

async function open(page) { await page.goto(URL); await page.waitForFunction(() => typeof state !== "undefined" && typeof actions !== "undefined"); await wait(700); }

async function onboard(page) {
  await open(page);
  const tap = async selector => { await page.click(selector, { timeout: 3000 }); await wait(350); };
  if (await page.locator("[data-wf-next]").count()) {
    await tap("[data-wf-next]");
    await page.fill('[data-wf-field="body.name"]', "Тест");
    await tap("[data-wf-next]");
    await tap('[data-wf-sex="male"]'); await wait(300);
    await tap('[data-wf-goal="lose"]');
    await tap("[data-wf-next]");
    await page.fill('[data-wf-field="body.age"]', "34");
    await page.fill('[data-wf-field="body.height"]', "180");
    await page.fill('[data-wf-field="body.weight"]', "92");
    await page.fill('[data-wf-field="goal.targetWeight"]', "82");
    await tap("[data-wf-next]");
    await tap("[data-wf-next]");
    await wait(500);
    return;
  }
  await page.click('[data-start-set="body.sex:male"]');
  await page.evaluate(() => { const set = (field, value) => { const el = document.querySelector('[data-field="' + field + '"]'); if (el) el.value = value; }; set("body.age", 34); set("body.height", 180); set("body.weight", 92); set("goal.targetWeight", 82); });
  for (let step = 0; step < 6; step += 1) {
    const next = page.locator("button", { hasText: /Далі|Показати мій план|Це мій план|Беру|Почати/ }).last();
    if (!(await next.count())) break;
    await next.click({ timeout: 3000 }).catch(() => {});
    await wait(800);
    if (!(await page.evaluate(() => { const modal = document.getElementById("modal"); return modal.open && modal.classList.contains("start-flow"); }))) break;
  }
}

const lastMark = page => page.evaluate(() => { const bubble = [...document.querySelectorAll("#markLog .mark-bubble.mark")].pop(); return bubble ? bubble.innerText.replace(/\n+/g, " | ") : ""; });
const say = async (page, text) => { await page.fill("#markText", text); await page.keyboard.press("Enter"); await page.waitForFunction(() => !markBusy, null, { timeout: 30000 }); await wait(250); return lastMark(page); };

async function main() {
  await wait(600);
  const browser = await chromium.launch({ channel: "chrome", headless: !process.argv.includes("--show"), args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "uk-UA" });
  await context.grantPermissions(["camera"]);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("dialog", dialog => dialog.accept());

  /* first run */
  await open(page);
  ok("welcome: first run opens the welcome, not the questionnaire", await page.evaluate(() => document.getElementById("modal").classList.contains("welcome-flow") && /Привіт/.test(document.getElementById("modalBody").innerText)));
  await page.click("[data-wf-next]"); await wait(300); await page.click("[data-wf-next]"); await wait(300);
  await page.click("[data-wf-next]"); await wait(300);
  ok("welcome: «Далі» without an address stays on that screen", await page.evaluate(() => welcomeStep === 2));
  await page.reload(); await page.waitForFunction(() => typeof state !== "undefined"); await wait(700);
  ok("welcome: a reopened app returns to the same screen", await page.evaluate(() => welcomeStep === 2 && document.getElementById("modal").classList.contains("welcome-flow")));
  await page.evaluate(() => welcomeGo(0)); await wait(600);
  await onboard(page);
  ok("welcome: «він» switches the look to Ink", await page.evaluate(() => document.documentElement.dataset.studio === "ink" && localStorage.getItem("daymark-studio-style") === "ink"));
  ok("start: plan is built", await page.evaluate(() => state.profile.sex === "male" && state.profile.name === "Тест" && Number(state.settings.calories) > 1500 && !!state.dayPlan && !document.getElementById("modal").open), await page.evaluate(() => String(state.settings.calories)));
  ok("welcome: home invites to tell about food and movement", await page.evaluate(() => { navigate("today"); return !!document.querySelector('.wf-home [data-action="welcome-rest"]'); }));
  await page.click('.wf-home [data-action="welcome-rest"]'); await wait(500);
  ok("welcome: the rest opens on «Як живу і їм»", await page.evaluate(() => document.getElementById("modal").classList.contains("start-flow") && startDraft.step === 1));
  for (let step = 1; step < 4; step += 1) { await page.locator("[data-start-next]").click({ timeout: 3000 }).catch(() => {}); await wait(700); }
  ok("welcome: finishing the rest keeps one goal and drops the card", await page.evaluate(() => { navigate("today"); return state.goals.length === 1 && !state.startChoices.meta.welcome && !document.querySelector(".wf-home") && !document.getElementById("modal").open; }), await page.evaluate(() => JSON.stringify({ goals: state.goals.length, welcome: !!state.startChoices.meta.welcome, card: !!document.querySelector(".wf-home"), open: document.getElementById("modal").open, step: startDraft.step, cls: document.getElementById("modal").className })));

  /* every screen */
  const views = await page.evaluate(() => { const bad = []; for (const view of Object.keys(VIEW_NAMES)) { try { navigate(view); } catch (error) { bad.push(view + ": " + error.message); continue; } const box = document.getElementById("view"); if (box.innerText.length < 80 || /undefined|NaN|\[object/.test(box.innerText)) bad.push(view); box.querySelectorAll("[data-action]").forEach(el => { if (!actions[el.dataset.action]) bad.push(view + " → " + el.dataset.action); }); } navigate("today"); return bad; });
  ok("screens: all twelve render and every button has a handler", views.length === 0, views.join(", "));

  /* storage */
  let puts = 0; page.on("response", response => { if (response.url().endsWith("/store") && response.request().method() === "PUT") puts += 1; });
  await page.evaluate(async () => { const bridge = window.DaymarkStore; await fetch("/store", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.assign(bridge.exportAll(), { revision: bridge.revision + 1 })) }); localStorage.setItem("daymark-probe", "x"); });
  await wait(2500); const settled = puts; await wait(1500);
  ok("store: a refused save is retried once, not forever", puts === settled && await page.evaluate(() => !DaymarkStore.dirty), "PUT after settle: " + (puts - settled));

  /* diary */
  await page.evaluate(() => document.querySelector('[data-action="food-add"]').click()); await wait(400);
  await page.fill("#diarySearch", "гречка варена"); await wait(900);
  await page.click('#diaryBody [data-action="diary-pick"]'); await wait(300);
  await page.evaluate(() => { const add = [...document.querySelectorAll("#diaryBody [data-action]")].find(el => /diary-add|diary-commit|diary-save/.test(el.dataset.action)); if (add) add.click(); }); await wait(400);
  const eaten = await page.evaluate(() => ({ count: log().meals.length, kcal: totals().kcal }));
  ok("diary: search, pick and add write one meal", eaten.count === 1 && eaten.kcal > 0, JSON.stringify(eaten));
  await page.evaluate(() => { const done = document.querySelector('[data-action="diary-done"]'); if (done) done.click(); navigate("today"); }); await wait(300);
  ok("diary: the day card shows the calories", await page.evaluate(kcal => document.getElementById("view").innerText.includes(String(Math.round(kcal))), eaten.kcal));

  /* barcode */
  ok("scan: code reading rules", await page.evaluate(() => scanCodeFrom("4823077614699") === "4823077614699" && scanCodeFrom("4823077614698") === "" && scanCodeFrom("https://id.gs1.org/01/04823077614699/10/A") === "04823077614699" && scanCodeFrom("https://example.com/x") === ""));
  const scanned = async file => { await page.evaluate(() => actions.scan()); await wait(600); await page.setInputFiles("#scanFile", path.join(fixtures, file)); await page.waitForFunction(() => !scan.open || document.querySelector(".scan-missing") || /Не бачу/.test(document.getElementById("scanNote").textContent), null, { timeout: 40000 }); await wait(250); return page.evaluate(() => diary.open && diary.view === "card" && diary.food ? diary.food.barcode : ""); };
  ok("scan: a photo of a barcode opens the product card", await scanned("ean-roshen.png") === "4823077614699");
  ok("scan: a small sideways photo is read too", await scanned("ean-rot.png") === "4823077614699");
  await page.evaluate(() => actions.scan()); await wait(900);
  ok("scan: live camera starts", await page.evaluate(() => document.getElementById("scanStage").classList.contains("live")));
  await page.fill("#scanDigits", "4823077614698"); await page.click("#scanForm button"); await wait(250);
  ok("scan: a mistyped code is refused", await page.evaluate(() => /не сходиться/.test(document.getElementById("scanNote").textContent)));
  await page.fill("#scanDigits", "4820029143894"); await page.click("#scanForm button"); await page.waitForFunction(() => !scan.open, null, { timeout: 30000 }); await wait(200);
  ok("scan: typed digits find the product and the camera is released", await page.evaluate(() => diary.food && diary.food.barcode === "4820029143894" && !scan.stream));
  await page.evaluate(() => { const done = document.querySelector('[data-action="diary-done"]'); if (done) done.click(); });

  /* Mark without a server */
  await page.evaluate(() => { window.MARK_REMOTE = { url: "", secret: "" }; navigate("today"); document.querySelector('[data-action="mark"]').click(); }); await wait(400);
  const before = await page.evaluate(() => log().meals.length);
  let reply = await say(page, "що мені робити сьогодні?");
  ok("Mark offline: a question gets a day plan and writes nothing", /План на сьогодні/.test(reply) && /Їжа/.test(reply) && /Рух/.test(reply) && await page.evaluate(count => log().meals.length === count, before), reply.slice(0, 90));
  reply = await say(page, "скільки калорій у 200 г гречки?");
  ok("Mark offline: a calorie question is answered, not logged", /ккал на 100/.test(reply) && await page.evaluate(count => log().meals.length === count, before), reply.slice(0, 90));
  reply = await say(page, "на обід борщ половина тарілки і два шматки хліба");
  ok("Mark offline: a plain meal is logged with portions", /Борщ 150 г/.test(reply) && /Хліб білий 80 г/.test(reply) && await page.evaluate(count => log().meals.length === count + 2, before), reply.slice(0, 110));
  reply = await say(page, "вечеря шось таке з фрікадельками");
  ok("Mark offline: a doubtful match is offered, not written", /Перевір/.test(reply) && await page.evaluate(count => log().meals.length === count + 2, before));
  reply = await say(page, "яка погода завтра?");
  ok("Mark offline: off-topic comes back to the plate", /синоптик/.test(reply));
  ok("Mark offline: says it works from the phone", await page.evaluate(() => !document.getElementById("markStatus").hidden));

  /* Mark with a server */
  await page.evaluate(port => { window.MARK_REMOTE = { url: "http://127.0.0.1:" + port, secret: "test" }; }, MARK_PORT);
  const mealsBefore = await page.evaluate(() => log().meals.length);
  await page.setInputFiles("#markFile", path.join(fixtures, "plate.png")); await wait(700);
  await page.click("#markForm .mark-send"); await page.waitForFunction(() => !markBusy, null, { timeout: 20000 }); await wait(250);
  reply = await lastMark(page);
  ok("Mark online: a photo comes back as three cards with calories", /Записати все/.test(reply) && /248 ккал/.test(reply), reply.slice(0, 80));
  ok("Mark online: nothing is written before the person agrees", await page.evaluate(count => log().meals.length === count, mealsBefore));
  await page.click('[data-action="mark-keep-all"]'); await wait(400);
  ok("Mark online: «Записати все» writes the three plates", await page.evaluate(count => log().meals.length === count + 3, mealsBefore));
  reply = await say(page, "що мені робити сьогодні?");
  const card = markSeen[markSeen.length - 1].context || {};
  ok("Mark online: the server sees today's plates, protein and profile, and no name", Array.isArray(card.todayMeals) && card.todayMeals.length >= 3 && card.proteinTarget > 0 && card.sex === "male" && card.name === undefined);
  await page.click('[data-action="mark-workout"]'); await wait(600);
  ok("Mark online: a suggested workout opens the programme", await page.evaluate(() => currentView === "move" && document.getElementById("modal").open));
  await page.evaluate(() => { try { closeModal(); } catch (error) {} });

  /* training */
  const library = await page.evaluate(() => ({ exercises: Object.keys(TRAINING_EXERCISES).length, own: Object.keys(TRAINING_EXERCISES).filter(id => ExerciseMotion.has(id)).length, bad: TRAINING_PLANS.flatMap(plan => plan.items.filter(([id]) => !TRAINING_EXERCISES[id]).map(item => plan.id + ":" + item[0])), swaps: Object.values(TRAINING_EXERCISES).filter(item => item.swap && !TRAINING_EXERCISES[item.swap]).length }));
  ok("training: every exercise has its own figure and every programme resolves", library.exercises >= 87 && library.own === library.exercises && !library.bad.length && !library.swaps, JSON.stringify(library));
  await page.evaluate(() => { trainingTab = "plans"; navigate("move"); trainingOpen("home-classic-25"); trainingExercise("pushup", "home-classic-25"); }); await wait(500);
  const first = await page.evaluate(() => document.querySelector(".mx-live path.mx-torso").getAttribute("d")); await wait(900);
  ok("training: the figure moves", first !== await page.evaluate(() => document.querySelector(".mx-live path.mx-torso").getAttribute("d")));
  await page.evaluate(() => trainingOpen("home-abs-15")); await wait(300);
  await page.click('[data-action="training-start"]'); await wait(500);
  for (let guard = 0; guard < 60; guard += 1) {
    const next = await page.evaluate(() => { const list = [...document.querySelectorAll("#modal [data-action]")].filter(el => el.offsetParent).map(el => el.dataset.action); return ["training-flow-next", "training-flow-complete"].find(name => list.includes(name)) || ""; });
    if (!next) break;
    await page.evaluate(name => document.querySelector('#modal [data-action="' + name + '"]').click(), next); await wait(110);
  }
  ok("training: finishing a programme writes the workout", await page.evaluate(() => log().workouts.some(item => item.programId === "home-abs-15")));
  await page.evaluate(() => { const modal = document.getElementById("modal"); modal.classList.remove("training-player-dialog", "training-show-dialog"); try { closeModal(); } catch (error) {} navigate("today"); });

  /* day mark and reload */
  await page.evaluate(() => { const button = document.querySelector('[data-action="studio-check"]'); if (button) button.click(); }); await wait(400);
  await page.evaluate(() => { const confirm = document.querySelector('#modal [data-action="confirm-mark"]'); if (confirm) confirm.click(); }); await wait(400);
  ok("day: «Закреслити день» marks today", await page.evaluate(() => !!goal().checks[today()]));
  const snapshot = await page.evaluate(() => { DaymarkStore.flushBlocking(); return JSON.stringify({ meals: log().meals.length, workouts: log().workouts.length, mark: goal().checks[today()] }); });
  await open(page);
  ok("store: everything is still there after a restart", snapshot === await page.evaluate(() => JSON.stringify({ meals: log().meals.length, workouts: log().workouts.length, mark: goal().checks[today()] })), snapshot);
  ok("no script errors on the way", errors.length === 0, [...new Set(errors)].join(" ; ").slice(0, 300));
  await browser.close();
}

main().catch(error => { failed += 1; console.log("FAIL run stopped · " + error.message.split("\n")[0]); }).finally(() => {
  server.kill(); mark.close(); fs.rmSync(store, { recursive: true, force: true });
  console.log(failed ? "\n" + failed + " failed" : "\nall passed");
  process.exit(failed ? 1 : 0);
});
