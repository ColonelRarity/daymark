/* Barcode and QR: find a packaged product by the code on the pack.
   The code is looked up in this order: the person's own products, the Open Food Facts pack that
   ships inside the app (works offline), then the Open Food Facts site. Only the digits of the
   code leave the phone, and only in that last step.
   The camera is tried live first. If the WebView refuses a live camera, one photo of the code
   is decoded instead, and the digits can always be typed by hand. */
const SCAN_CACHE_KEY = "daymark-scan-cache-v1";
const scanFoods = new Map();
let scan = { open: false, stream: null, timer: 0, busy: false, detector: null, zxing: null, back: null, token: 0 };

function scanCheckDigit(body) {
  let sum = 0;
  const digits = String(body).split("").reverse();
  digits.forEach((digit, index) => { sum += Number(digit) * (index % 2 === 0 ? 3 : 1); });
  return (10 - (sum % 10)) % 10;
}

function scanValid(code) {
  if (!/^\d+$/.test(code) || ![8, 12, 13, 14].includes(code.length)) return false;
  return scanCheckDigit(code.slice(0, -1)) === Number(code.slice(-1));
}

/* Pull a product code out of whatever the camera read: plain digits, a GS1 link in a QR code,
   a GS1 element string, or a shop link that carries the barcode. Returns "" when there is none. */
function scanCodeFrom(text) {
  const raw = String(text || "").trim();
  if (!raw) return "";
  const plain = raw.replace(/[\s-]/g, "");
  if (/^\d{8}$|^\d{12,14}$/.test(plain)) return scanValid(plain) ? plain : "";
  const patterns = [
    /\/01\/(\d{14}|\d{13}|\d{12}|\d{8})(?=$|[/?#])/,
    /^\(?01\)?(\d{14})/,
    /[?&](?:barcode|ean|gtin|code)=(\d{8,14})(?=$|[&#])/i,
    /\/(?:product|produkt|barcode|ean|gtin)\/(\d{8,14})(?=$|[/?#])/i
  ];
  for (const pattern of patterns) {
    const hit = raw.match(pattern);
    if (hit && scanValid(hit[1])) return hit[1];
  }
  return "";
}

/* The same product can be printed as UPC-A (12), EAN-13 (13) or GTIN-14 with leading zeros. */
function scanVariants(code) {
  const list = [code];
  const bare = code.replace(/^0+/, "");
  if (code.length === 14 && code[0] === "0") list.push(code.slice(1));
  if (code.length === 12) list.push("0" + code);
  if (code.length === 13 && code[0] === "0") list.push(code.slice(1));
  if (bare.length >= 8 && !list.includes(bare)) list.push(bare);
  return [...new Set(list)];
}

function scanCacheLoad() {
  try { const rows = JSON.parse(localStorage.getItem(SCAN_CACHE_KEY) || "[]"); return Array.isArray(rows) ? rows : []; } catch (error) { return []; }
}

function scanCacheSave(food) {
  const rows = scanCacheLoad().filter(row => row && row.barcode !== food.barcode);
  rows.unshift({ barcode: food.barcode, name: food.name, brand: food.brand, unit: food.unit, serving: food.serving, kcal: food.kcal, p: food.p, f: food.f, c: food.c, category: food.category });
  try { localStorage.setItem(SCAN_CACHE_KEY, JSON.stringify(rows.slice(0, 60))); } catch (error) {}
}

function scanOnlineFood(code, row) {
  const number = (value, max) => { const n = Number(value); return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 10) / 10 : null; };
  const food = {
    id: "scan-" + code,
    name: String(row.name || "").slice(0, 140),
    originalName: String(row.name || "").slice(0, 140),
    brand: String(row.brand || "Open Food Facts").slice(0, 80),
    category: typeof FOOD_CATEGORIES !== "undefined" && FOOD_CATEGORIES[row.category] ? row.category : "other",
    unit: row.unit === "ml" ? "ml" : "g",
    basis: 100,
    serving: number(row.serving, 2000) || 100,
    kcal: number(row.kcal, 950), p: number(row.p, 100), f: number(row.f, 100), c: number(row.c, 100),
    quality: "label-community",
    url: "https://world.openfoodfacts.org/product/" + code,
    checked: new Date().toISOString().slice(0, 10),
    localized: /[а-яіїєґ]/i.test(String(row.name || "")),
    emoji: "",
    barcode: code,
    review: "Дані етикетки зі спільноти Open Food Facts. Звір свою упаковку: склад і рецептура можуть змінитися."
  };
  food.emoji = typeof foodEmoji === "function" ? foodEmoji(food) : "🍽";
  if (row.estimated) food.review = "В Open Food Facts для цього товару немає калорій, тож їх пораховано з білків, жирів і вуглеводів. Звір із пачкою.";
  return typeof offCheck === "function" && !row.estimated ? offCheck(food) : food;
}

async function scanFetchOnline(code) {
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = setTimeout(() => { if (controller) controller.abort(); }, 7000);
  try {
    const response = await fetch("https://world.openfoodfacts.org/api/v2/product/" + encodeURIComponent(code) + ".json?fields=product_name,product_name_uk,product_name_ru,product_name_en,generic_name,brands,nutriments,serving_quantity,quantity", { signal: controller ? controller.signal : undefined });
    if (!response.ok) return null;
    const data = await response.json();
    const product = data && data.status === 1 && data.product;
    if (!product) return null;
    const nutrients = product.nutriments || {};
    const value = key => { const n = Number(nutrients[key]); return nutrients[key] !== "" && nutrients[key] != null && Number.isFinite(n) ? n : NaN; };
    const serving = Number(product.serving_quantity);
    /* Per 100 g first; a label typed only per serving is scaled to 100 g. */
    const per100 = key => {
      const direct = value(key + "_100g");
      if (Number.isFinite(direct)) return direct;
      const portion = value(key + "_serving");
      return Number.isFinite(portion) && serving >= 5 ? portion / serving * 100 : NaN;
    };
    let kcal = per100("energy-kcal");
    if (!Number.isFinite(kcal) && Number.isFinite(per100("energy"))) kcal = per100("energy") / 4.184;
    const p = per100("proteins"), f = per100("fat"), c = per100("carbohydrates");
    let estimated = false;
    if (!Number.isFinite(kcal) && [p, f, c].every(Number.isFinite) && p + f + c > 0) { kcal = 4 * p + 9 * f + 4 * c; estimated = true; }
    const name = String(product.product_name_uk || product.product_name || product.product_name_ru || product.product_name_en || product.generic_name || "").trim();
    if (!name || !Number.isFinite(kcal)) return name ? { bare: true, name: name.slice(0, 140) } : null;
    return scanOnlineFood(code, {
      name: name,
      brand: String(product.brands || "").split(",")[0].trim(),
      kcal: kcal, p: p, f: f, c: c,
      serving: product.serving_quantity,
      estimated: estimated,
      unit: /(^|[\s\d])(ml|мл|l|л|cl)\b|(^|[\s\d])(мл|л)(?![а-яіїєґ])/i.test(String(product.quantity || "")) ? "ml" : "g"
    });
  } catch (error) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/* Returns { food, where } or { food: null, offline: true|false }. */
async function scanLookup(code) {
  const variants = scanVariants(code);
  const own = typeof allFoods === "function" ? allFoods().find(food => food.barcode && variants.includes(String(food.barcode))) : null;
  if (own) return { food: own, where: "own" };
  try {
    const rows = await loadOffPack();
    const row = rows.find(item => variants.includes(item[7]));
    if (row) return { food: offFood(row), where: "pack" };
  } catch (error) {}
  const cached = scanCacheLoad().find(row => row && variants.includes(row.barcode));
  if (cached) { const food = scanOnlineFood(cached.barcode, cached); scanFoods.set(food.id, food); return { food: food, where: "cache" }; }
  if (typeof navigator !== "undefined" && navigator.onLine === false) return { food: null, offline: true };
  let bare = "";
  for (const variant of variants) {
    const food = await scanFetchOnline(variant);
    if (food && food.bare) { bare = bare || food.name; continue; }
    if (food) { scanFoods.set(food.id, food); scanCacheSave(food); return { food: food, where: "online" }; }
  }
  return { food: null, offline: false, name: bare };
}

const scanBaseFoodById = foodById;
foodById = function (id) {
  return scanFoods.get(id) || scanBaseFoodById(id);
};

/* ---- reading the code ---- */
function scanLoadZxing() {
  if (window.ZXing) return Promise.resolve(window.ZXing);
  if (!scan.zxing) {
    scan.zxing = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "vendor/zxing.min.js";
      script.onload = () => window.ZXing ? resolve(window.ZXing) : reject(new Error("zxing"));
      script.onerror = () => { scan.zxing = null; reject(new Error("zxing")); };
      document.head.appendChild(script);
    });
  }
  return scan.zxing;
}

function scanZxingRead(ZXing, canvas) {
  const hints = new Map();
  hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, [ZXing.BarcodeFormat.EAN_13, ZXing.BarcodeFormat.EAN_8, ZXing.BarcodeFormat.UPC_A, ZXing.BarcodeFormat.UPC_E, ZXing.BarcodeFormat.CODE_128, ZXing.BarcodeFormat.ITF, ZXing.BarcodeFormat.QR_CODE, ZXing.BarcodeFormat.DATA_MATRIX]);
  hints.set(ZXing.DecodeHintType.TRY_HARDER, true);
  const reader = new ZXing.MultiFormatReader();
  reader.setHints(hints);
  const source = new ZXing.HTMLCanvasElementLuminanceSource(canvas);
  for (const Binarizer of [ZXing.HybridBinarizer, ZXing.GlobalHistogramBinarizer]) {
    try { return reader.decode(new ZXing.BinaryBitmap(new Binarizer(source))).getText(); } catch (error) {}
  }
  return "";
}

/* Draw a part of the picture, optionally turned, onto a working canvas. */
function scanCanvas(source, width, height, crop, quarterTurns, limit) {
  const area = crop || { x: 0, y: 0, w: width, h: height };
  const scale = Math.min(1, (limit || 1400) / Math.max(area.w, area.h));
  const w = Math.max(1, Math.round(area.w * scale));
  const h = Math.max(1, Math.round(area.h * scale));
  const canvas = document.createElement("canvas");
  const turned = quarterTurns % 2 === 1;
  canvas.width = turned ? h : w;
  canvas.height = turned ? w : h;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate(quarterTurns * Math.PI / 2);
  context.drawImage(source, area.x, area.y, area.w, area.h, -w / 2, -h / 2, w, h);
  return canvas;
}

async function scanDetect(source, width, height, thorough) {
  if (!width || !height) return "";
  if (scan.detector === null && "BarcodeDetector" in window) {
    try { scan.detector = new window.BarcodeDetector({ formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "itf", "qr_code", "data_matrix"] }); } catch (error) { scan.detector = false; }
  }
  if (scan.detector) {
    try {
      const found = await scan.detector.detect(source);
      for (const item of found || []) if (item.rawValue) return String(item.rawValue);
    } catch (error) {}
  }
  let ZXing;
  try { ZXing = await scanLoadZxing(); } catch (error) { return ""; }
  const middle = { x: Math.round(width * 0.08), y: Math.round(height * 0.25), w: Math.round(width * 0.84), h: Math.round(height * 0.5) };
  const tries = thorough
    ? [[null, 0, 1400], [null, 1, 1400], [middle, 0, 1400], [null, 0, 800], [null, 2, 1400], [null, 3, 1400], [middle, 1, 1400], [null, 0, 2200]]
    : [[middle, 0, 900], [null, 0, 900]];
  for (const [crop, turns, limit] of tries) {
    const text = scanZxingRead(ZXing, scanCanvas(source, width, height, crop, turns, limit));
    if (text) return text;
  }
  return "";
}

function scanStopCamera() {
  clearTimeout(scan.timer);
  scan.timer = 0;
  if (scan.stream) {
    try { scan.stream.getTracks().forEach(track => track.stop()); } catch (error) {}
    scan.stream = null;
  }
  const video = $("scanVideo");
  if (video) { try { video.pause(); video.srcObject = null; } catch (error) {} }
}

async function scanStartCamera() {
  const stage = $("scanStage");
  const video = $("scanVideo");
  if (!stage || !video) return;
  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function") { scanCameraOff("Живу камеру тут не відкрити. Сфотографуй код або введи цифри."); return; }
  const token = scan.token;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } });
    if (token !== scan.token || !scan.open) { stream.getTracks().forEach(track => track.stop()); return; }
    scan.stream = stream;
    video.srcObject = stream;
    video.setAttribute("playsinline", "");
    video.muted = true;
    await video.play();
    stage.classList.add("live");
    scanSay("Наведи рамку на штрихкод або QR. Знайду сам.");
    const tick = async () => {
      if (token !== scan.token || !scan.open || !scan.stream) return;
      if (!scan.busy && video.videoWidth) {
        const text = await scanDetect(video, video.videoWidth, video.videoHeight, false);
        if (token !== scan.token || !scan.open) return;
        if (text) { const taken = await scanGot(text); if (taken) return; }
      }
      scan.timer = setTimeout(tick, 220);
    };
    tick();
  } catch (error) {
    const denied = error && (error.name === "NotAllowedError" || error.name === "SecurityError");
    scanCameraOff(denied ? "Камеру не дозволено. Сфотографуй код кнопкою нижче або введи цифри." : "Живу камеру зараз не відкрити. Сфотографуй код або введи цифри.");
  }
}

function scanCameraOff(text) {
  const stage = $("scanStage");
  if (stage) stage.classList.remove("live");
  scanSay(text);
}

function scanSay(text, tone) {
  const line = $("scanNote");
  if (!line) return;
  line.textContent = text;
  line.className = "scan-note" + (tone ? " " + tone : "");
}

async function scanFromFile(file) {
  if (!file || !String(file.type).startsWith("image/")) { scanSay("Потрібне фото штрихкоду.", "warn"); return; }
  scan.busy = true;
  scanSay("Читаю код з фото…");
  try {
    const url = URL.createObjectURL(file);
    const image = await new Promise((resolve, reject) => { const picture = new Image(); picture.onload = () => resolve(picture); picture.onerror = reject; picture.src = url; });
    const text = await scanDetect(image, image.naturalWidth, image.naturalHeight, true);
    URL.revokeObjectURL(url);
    scan.busy = false;
    if (!text) { scanSay("Не бачу коду на фото. Зніми ближче, рівно і без відблиску, або введи цифри під смужками.", "warn"); return; }
    const taken = await scanGot(text);
    if (!taken) scan.busy = false;
  } catch (error) {
    scan.busy = false;
    scanSay("Не вдалося відкрити фото. Спробуй ще раз.", "warn");
  }
}

/* Returns true when the scanner is done with this code (found or shown as missing). */
async function scanGot(text) {
  const code = scanCodeFrom(text);
  if (!code) {
    if (/^https?:\/\//i.test(String(text))) scanSay("Це QR з посиланням, у ньому немає коду товару. Наведи на штрихкод зі смужками.", "warn");
    else if (/^\d{8,14}$/.test(String(text).replace(/\s/g, ""))) scanSay("Код прочитався з помилкою. Потримай рівніше або введи цифри.", "warn");
    else scanSay("У цьому коді немає номера товару. Наведи на штрихкод зі смужками.", "warn");
    return false;
  }
  if (scan.busy && scan.lastCode === code) return true;
  scan.busy = true;
  scan.lastCode = code;
  scanSay("Код " + code + ". Шукаю продукт…");
  const result = await scanLookup(code);
  scan.busy = false;
  if (!scan.open) return true;
  if (result.food) { scanUse(result.food); return true; }
  scanStopCamera();
  scanMissing(code, result.offline, result.name);
  return true;
}

function scanUse(food) {
  const back = scan.back || {};
  scanClose(true);
  if (typeof diaryOpen !== "function") { if (typeof catalogMeal === "function") catalogMeal(food); return; }
  diaryOpen(back.type || diaryTypeForNow(), back.date || selectedDate);
  diary.food = food;
  diary.item = null;
  diary.view = "card";
  diaryPaint();
  toast(food.suspect ? "Знайшов: " + food.name + ". Цифри в базі сумнівні, звір із пачкою." : "Знайшов: " + food.name);
}

function scanMissing(code, offline, name) {
  const body = $("scanResult");
  const stage = $("scanStage");
  if (stage) stage.hidden = true;
  if (!body) return;
  body.hidden = false;
  body.innerHTML = '<div class="scan-missing"><b>' + (offline ? "Немає мережі" : name ? "Товар знайшовся, але без калорій" : "Цього товару ще немає в базі") + "</b><p>Код " + esc(code) + ". " + (offline ? "У базі в телефоні його немає, а без інтернету ширшу базу не спитати." : name ? "В Open Food Facts це «" + esc(name) + "», але калорії туди ще ніхто не вніс." : "Його немає ні в базі телефона, ні в Open Food Facts.") + ' Можна внести цифри з етикетки один раз, і продукт лишиться у твоїх.</p><button class="btn blue full" data-action="scan-label" data-code="' + esc(code) + '" data-name="' + esc(name || "") + '">Внести з етикетки</button><button class="btn ghost full" data-action="scan">Сканувати інший код</button></div>';
  scanSay("");
}

function scanClose(silent) {
  scan.token += 1;
  scan.open = false;
  scan.busy = false;
  scanStopCamera();
  const modal = $("modal");
  if (modal) modal.classList.remove("scan-modal");
  if (!silent) { try { closeModal(); } catch (error) {} }
}

function scanOpen() {
  const back = typeof diary !== "undefined" && diary && diary.open ? { type: diary.type, date: diary.date } : { type: null, date: typeof selectedDate !== "undefined" ? selectedDate : null };
  scanStopCamera();
  scan.token += 1;
  scan.open = true;
  scan.busy = false;
  scan.lastCode = "";
  scan.back = back;
  if (typeof diary !== "undefined" && diary) diary.open = false;
  const modal = $("modal");
  if (modal) { modal.classList.remove("diary-sheet", "mark-chat-modal", "start-flow"); modal.classList.add("scan-modal"); }
  modalData = { mode: "scan" };
  openModal("ШТРИХКОД / QR", '<div class="scan-sheet"><h2 class="modal-title">Наведи на код</h2><p class="modal-sub">Штрихкод на упаковці або QR з кодом товару. Знайду продукт і підставлю калорії на 100 г.</p>'
    + '<div class="scan-stage" id="scanStage"><video id="scanVideo" playsinline muted autoplay></video><div class="scan-frame" aria-hidden="true"><i></i></div><div class="scan-idle" aria-hidden="true">▥</div></div>'
    + '<p class="scan-note" id="scanNote" role="status" aria-live="polite">Відкриваю камеру…</p>'
    + '<div id="scanResult" hidden></div>'
    + '<label class="btn blue full scan-photo">Сфотографувати код<input id="scanFile" type="file" accept="image/*" capture="environment" hidden></label>'
    + '<form class="scan-manual" id="scanForm"><label>Або цифри під смужками<input id="scanDigits" inputmode="numeric" pattern="[0-9 ]*" maxlength="18" autocomplete="off" placeholder="4820000000000"></label><button class="btn ghost" type="submit">Знайти</button></form>'
    + '<p class="scan-fine">База в телефоні: ' + (typeof OFF_PACK_COUNT === "number" ? num(OFF_PACK_COUNT) : "250 000") + ' товарів, працює без мережі. Якщо товару там немає, питаю Open Food Facts лише за номером коду.</p></div>');
  $("scanFile").onchange = event => { const file = event.target.files && event.target.files[0]; event.target.value = ""; if (file) scanFromFile(file); };
  $("scanForm").onsubmit = async event => {
    event.preventDefault();
    const digits = String($("scanDigits").value || "").replace(/\D/g, "");
    if (![8, 12, 13, 14].includes(digits.length)) { scanSay("У коді має бути 8, 12, 13 або 14 цифр.", "warn"); return; }
    if (!scanValid(digits)) { scanSay("Остання цифра не сходиться. Перевір цифри під смужками.", "warn"); return; }
    await scanGot(digits);
  };
  scanStartCamera();
}

actions.scan = scanOpen;
actions["scan-label"] = button => {
  const code = button.dataset.code || "";
  scanClose(true);
  if (typeof diaryOpen === "function" && typeof diaryCustomForm === "function") {
    const back = scan.back || {};
    diaryOpen(back.type || diaryTypeForNow(), back.date || selectedDate);
    diary.view = "custom";
    diary.barcode = code;
    diaryPaint();
    const nameField = button.dataset.name && document.querySelector('#modalBody input[name="name"]');
    if (nameField && !nameField.value) nameField.value = button.dataset.name;
    return;
  }
  mealModal("label");
};

/* Leaving the sheet by any road turns the camera off. */
(function () {
  const modal = $("modal");
  if (modal) modal.addEventListener("close", () => { if (scan.open) { scan.token += 1; scan.open = false; scanStopCamera(); modal.classList.remove("scan-modal"); } });
  const before = closeModal;
  closeModal = function () {
    if (scan.open) { scan.token += 1; scan.open = false; scanStopCamera(); const sheet = $("modal"); if (sheet) sheet.classList.remove("scan-modal"); }
    return before.apply(this, arguments);
  };
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && scan.open) scanStopCamera(); else if (document.visibilityState === "visible" && scan.open && !scan.stream && $("scanStage") && !$("scanStage").hidden) scanStartCamera(); });
})();
