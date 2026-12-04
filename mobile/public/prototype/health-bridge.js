/* Apple Health. In the iPhone app the page asks the local server (/health/*), which reads HealthKit.
   In a browser there is no such server: the status request fails and everything here stays quiet,
   the card just says that Health works in the iPhone app. Data never leaves the device. */

const healthLink = { known: false, available: false, asked: false, busy: false };

function healthSettings() {
  const saved = state.settings && state.settings.health;
  return saved && typeof saved === "object" ? saved : { enabled: false, lastSync: "", seen: [], auto: {} };
}

const validateBeforeHealth = validateState;
validateState = function (data, options) {
  const out = validateBeforeHealth(data, options);
  const saved = data && data.settings && data.settings.health;
  if (saved && typeof saved === "object") {
    out.settings.health = {
      enabled: !!saved.enabled,
      lastSync: typeof saved.lastSync === "string" ? saved.lastSync.slice(0, 30) : "",
      seen: Array.isArray(saved.seen) ? saved.seen.filter(id => typeof id === "string" && id.length <= 64).slice(-400) : [],
      auto: Object.fromEntries(Object.entries(saved.auto && typeof saved.auto === "object" ? saved.auto : {}).filter(([date, kcal]) => /^\d{4}-\d\d-\d\d$/.test(date) && Number.isFinite(Number(kcal))).sort().slice(-90).map(([date, kcal]) => [date, Number(kcal)]))
    };
  }
  return out;
};

function healthGet(path, method) {
  return fetch(path, { method: method || "GET", cache: "no-store" }).then(response => {
    if (!response.ok) throw new Error("no health server");
    return response.json();
  });
}

function healthProbe() {
  return healthGet("/health/status").then(data => {
    healthLink.known = true;
    healthLink.available = !!(data && data.ok && data.available);
    healthLink.asked = !!(data && data.asked);
  }).catch(() => { healthLink.known = true; healthLink.available = false; });
}

const HEALTH_KINDS = { walk: "Ходьба", run: "Біг", cycle: "Велосипед", hike: "Похід", swim: "Плавання", strength: "Силове тренування", hiit: "Інтервальне тренування", yoga: "Йога", pilates: "Пілатес", elliptical: "Еліпсоїд", rowing: "Гребля", stairs: "Сходи", core: "Тренування корпусу", stretch: "Розтяжка", dance: "Танці", cardio: "Кардіо", other: "Тренування" };

/* Puts what Health returned into the same places the person fills by hand. Returns what changed.
   A value typed by hand for a day is never overwritten. */
function healthApply(data) {
  const changed = { steps: 0, energy: 0, weight: 0, workouts: 0, sleep: 0 };
  if (!data || !data.ok) return changed;
  const settings = Object.assign({ enabled: true, lastSync: "", seen: [] }, healthSettings());
  const seen = new Set(settings.seen || []);
  const auto = Object.assign({}, settings.auto || {});
  const ok = date => validDate(date) && date <= today();
  state.smartMeta = state.smartMeta || {};
  const manual = state.smartMeta.manual || {};

  for (const row of data.steps || []) {
    const steps = Math.round(Number(row.value));
    if (!ok(row.date) || !(steps > 0) || steps > 200000 || manual[row.date]) continue;
    const entry = log(row.date);
    if (entry.steps !== steps) { entry.steps = steps; changed.steps += 1; }
  }

  for (const row of data.energy || []) {
    const kcal = Math.round(Number(row.value));
    if (!ok(row.date) || !(kcal > 0) || kcal > 50000) continue;
    const entry = log(row.date);
    const current = entry.dailyActivity;
    /* Ours to update only while it still holds the number we wrote; a hand-typed total stays. */
    if (current && Number.isFinite(current.activeKcal) && current.activeKcal !== auto[row.date]) continue;
    auto[row.date] = kcal;
    if (!current || current.activeKcal !== kcal) { entry.dailyActivity = { activeKcal: kcal, device: "Apple Watch / Apple Health", source: "watch-manual" }; changed.energy += 1; }
  }

  const weights = (data.weight || []).filter(row => ok(row.date) && Number(row.kg) >= 35 && Number(row.kg) <= 250).sort((a, b) => a.date < b.date ? -1 : 1);
  if (typeof rememberStartingWeight === "function") rememberStartingWeight();
  for (const row of weights) {
    const kg = Math.round(Number(row.kg) * 10) / 10;
    const same = weightChecks().find(item => item.date === row.date);
    if (same && Math.abs(Number(same.kg) - kg) < 0.05) continue;
    if (same && same.kind === "start") continue;
    recordWeight(kg, row.date);
    changed.weight += 1;
  }

  const minuteOf = time => /^\d\d:\d\d$/.test(time || "") ? Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) : null;
  for (const row of data.workouts || []) {
    const id = String(row.id || "");
    const minutes = Math.round(Number(row.minutes));
    if (!id || seen.has(id) || !ok(row.date) || !(minutes >= 1) || minutes > 1440) continue;
    seen.add(id);
    const entry = log(row.date);
    if (!Array.isArray(entry.workouts)) entry.workouts = [];
    const kcal = Number(row.kcal) > 0 ? Math.round(Number(row.kcal)) : null;
    const start = minuteOf(row.start);
    /* The same session may already be in the diary: done in Daymark's player while the watch recorded it. */
    const twin = entry.workouts.find(item => {
      const itemStart = minuteOf(item.startTime);
      if (start !== null && itemStart !== null) return start < itemStart + item.minutes && start + minutes > itemStart;
      return Math.abs(item.minutes - minutes) <= 10;
    });
    if (twin) {
      if (kcal && !Number.isFinite(twin.activeKcal)) { twin.activeKcal = kcal; twin.source = "watch-manual"; changed.workouts += 1; }
      continue;
    }
    if (entry.workouts.length >= 100) continue;
    entry.workouts.push({ id: uid(), name: HEALTH_KINDS[row.kind] || HEALTH_KINDS.other, activityId: null, minutes, source: kcal ? "watch-manual" : "manual", weight: null, met: null, activeKcal: kcal, grossKcal: null, distance: Number(row.km) > 0 ? Number(row.km) : null, startTime: start !== null ? row.start : "", notes: "З Apple Health" + (row.source ? " · " + String(row.source).slice(0, 40) : ""), countEnergy: true });
    changed.workouts += 1;
  }

  for (const row of data.sleep || []) {
    if (!ok(row.date) || minuteOf(row.bed) === null || minuteOf(row.wake) === null) continue;
    const entry = log(row.date);
    if (entry.sleep && entry.sleep.bed && entry.sleep.wake) continue;
    entry.sleep = { bed: row.bed, wake: row.wake, quality: "okay" };
    changed.sleep += 1;
  }

  state.settings.health = { enabled: true, lastSync: new Date().toISOString(), seen: [...seen].slice(-400), auto };
  return changed;
}

function healthSummaryLine(changed) {
  const bits = [];
  if (changed.weight) bits.push("вагу");
  if (changed.steps) bits.push("кроки");
  if (changed.workouts) bits.push("тренування");
  if (changed.energy) bits.push("активні калорії");
  if (changed.sleep) bits.push("сон");
  return bits.length ? "З Apple Health оновлено: " + bits.join(", ") + "." : "";
}

function healthSync(options) {
  const loud = options && options.loud;
  if (healthLink.busy || !healthLink.available || !healthSettings().enabled) return Promise.resolve(null);
  healthLink.busy = true;
  const first = !healthSettings().lastSync;
  return healthGet("/health/summary?days=" + (first ? 60 : 14)).then(data => {
    const changed = healthApply(data);
    persist();
    const line = healthSummaryLine(changed);
    if (line || loud) { try { render(); } catch (error) {} }
    if (line && (loud || changed.weight || changed.workouts)) toast(line);
    else if (loud) toast("Нових даних в Apple Health немає.");
    return changed;
  }).catch(() => { if (loud) toast("Не вдалося прочитати Apple Health. Спробуй ще раз."); return null; }).finally(() => { healthLink.busy = false; });
}

function healthStatusLine() {
  const settings = healthSettings();
  if (healthLink.known && !healthLink.available) return "Працює в застосунку на iPhone";
  if (!settings.enabled) return "Не під’єднано";
  return settings.lastSync ? "Під’єднано · оновлено " + new Date(settings.lastSync).toLocaleString(appLocale(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "Під’єднано";
}

function healthModal() {
  const settings = healthSettings();
  const last = settings.lastSync ? new Date(settings.lastSync).toLocaleString(appLocale(), { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) : "";
  let body;
  if (!healthLink.known) body = '<p class="modal-sub">Перевіряємо, чи доступний Apple Health…</p>';
  else if (!healthLink.available) body = '<p class="modal-sub">Apple Health працює в застосунку Daymark на iPhone. У браузері вагу, кроки й тренування можна внести вручну.</p><button class="btn ghost full" data-action="watch-day">Внести кроки й активні калорії вручну</button>';
  else if (!settings.enabled) body = '<p class="modal-sub">Daymark братиме з Apple Health вагу, кроки, активні калорії, тренування й сон, щоб не вносити їх двічі. Усе лишається на цьому iPhone.</p><button class="btn blue full" data-action="health-connect">Під’єднати Apple Health</button><p class="note">iPhone покаже список даних. Можна дозволити лише частину.</p>';
  else body = '<p class="modal-sub">Під’єднано.' + (last ? ' Останнє оновлення: ' + esc(last) + '.' : '') + ' Дані оновлюються самі, коли відкриваєш застосунок.</p><button class="btn blue full" data-action="health-sync">Оновити зараз</button><button class="btn ghost full" data-action="health-off">Вимкнути</button><p class="note">Внесене вручну Apple Health не перезаписує. Щоб змінити, які дані бачить Daymark: Параметри iPhone → Здоров’я → Доступ до даних і пристрої → Daymark.</p>';
  openModal("ПРИСТРОЇ / APPLE HEALTH", '<h2 class="modal-title">Apple Health</h2>' + body);
}

actions.integration = () => { healthModal(); if (!healthLink.known) healthProbe().then(() => { if ($("modal").open && /APPLE HEALTH/.test($("modalEyebrow").textContent)) healthModal(); }); };
actions["health-connect"] = () => {
  healthGet("/health/connect", "POST").then(data => {
    if (!data || !data.ok) { toast("Доступ до Apple Health не надано."); return; }
    state.settings.health = Object.assign(healthSettings(), { enabled: true });
    persist();
    healthLink.asked = true;
    healthModal();
    healthSync({ loud: true }).then(() => { if ($("modal").open && /APPLE HEALTH/.test($("modalEyebrow").textContent)) healthModal(); });
  }).catch(() => toast("Не вдалося відкрити Apple Health."));
};
actions["health-sync"] = () => healthSync({ loud: true }).then(() => { if ($("modal").open && /APPLE HEALTH/.test($("modalEyebrow").textContent)) healthModal(); });
actions["health-off"] = () => { state.settings.health = Object.assign(healthSettings(), { enabled: false }); persist(); healthModal(); toast("Apple Health вимкнено. Уже збережені записи лишились."); };

healthProbe().then(() => healthSync());
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && healthLink.available) healthSync(); });

if (typeof UI_PHRASES !== "undefined") UI_PHRASES.push(["Під’єднати Apple Health", "Connect Apple Health"], ["Оновити зараз", "Sync now"], ["Вимкнути", "Turn off"]);
