/* Pure reading of what a person says to Mark. No network and no diary writes. */
(function (root) {
  const MEAL = [
    [/сніданок|завтрак|breakfast/i, "breakfast"],
    [/ланч|обід|обед|lunch/i, "lunch"],
    [/вечеря|вечерю|ужин|dinner/i, "dinner"],
    [/перекус|snack/i, "snack"],
    [/напій|напой|drink/i, "drink"]
  ];
  const OFF = /погод|мод[ауие]|одяг|політик|футбол|кіно|серіал|крипт|акці|гороскоп|новин/;
  const ON = /їж|калор|снідан|обід|вечер|перекус|ланч|тренув|крок|сон|медитац|настр|голод|ваг|план|таріл|порці|з['’]ї/;

  function mealType(text) {
    for (const [pattern, type] of MEAL) if (pattern.test(text)) return type;
    return null;
  }

  function isOffTopic(text) {
    return OFF.test(String(text || "")) && !ON.test(String(text || ""));
  }

  function portion(text) {
    const grams = String(text || "").match(/(\d+(?:[.,]\d+)?)\s*(?:грам(?:ів|и)?|гр|г|g)\b/i);
    if (grams) return { grams: Number(grams[1].replace(",", ".")), unit: "g", fraction: null };
    const ml = String(text || "").match(/(\d+(?:[.,]\d+)?)\s*(?:мл|ml)\b/i);
    if (ml) return { grams: Number(ml[1].replace(",", ".")), unit: "ml", fraction: null };
    if (/повн/i.test(text) && /таріл/i.test(text)) return { grams: null, unit: "g", fraction: 1 };
    if (/половин/i.test(text)) return { grams: null, unit: "g", fraction: 0.5 };
    if (/третин/i.test(text)) return { grams: null, unit: "g", fraction: 0.33 };
    if (/чверт/i.test(text)) return { grams: null, unit: "g", fraction: 0.25 };
    return { grams: null, unit: "g", fraction: null };
  }

  const FILLER = /^(?:алло|ало|алё|точка|крапка|привіт|привет|доброго|добрий|день|це|ну|от|так|марк|слухай|запиши|запишіть|будь|ласка)[\s,.:;!-]*/i;
  const NOISE = "(?:алло|ало|точка|крапка|привіт|привет|це|кучі|куча|відсотків|відсоток|відсотки|процентів|біло)";

  function stripNoise(value) {
    return String(value || "").replace(new RegExp("(^|[^A-Za-zА-Яа-яІіЇїЄєҐґ])" + NOISE + "(?=$|[^A-Za-zА-Яа-яІіЇїЄєҐґ])", "gi"), "$1 ");
  }

  function dedupeWords(value) {
    const words = String(value || "").split(/\s+/).filter(Boolean);
    for (let size = 3; size >= 1; size -= 1) {
      for (let index = 0; index + size * 2 <= words.length; index += 1) {
        const left = words.slice(index, index + size).join(" ").toLocaleLowerCase("uk");
        const right = words.slice(index + size, index + size * 2).join(" ").toLocaleLowerCase("uk");
        if (left === right) {
          words.splice(index + size, size);
          index -= 1;
        }
      }
    }
    return words.join(" ");
  }

  function cleanSpeech(text) {
    let body = String(text || "").replace(/[«»"“”]/g, " ");
    let guard = 0;
    while (FILLER.test(body) && guard < 8) {
      body = body.replace(FILLER, "");
      guard += 1;
    }
    return stripNoise(dedupeWords(body)).replace(/\s+/g, " ").trim();
  }

  function items(text) {
    let body = cleanSpeech(text);
    for (const [pattern] of MEAL) body = body.replace(pattern, " ");
    body = body.replace(/повн[а-яіїєґ'’]*\s+тарілк[а-яіїєґ'’]*|половин[а-яіїєґ'’]*(?:\s+тарілк[а-яіїєґ'’]*)?|третин[а-яіїєґ'’]*|чверт[а-яіїєґ'’]*|тарілк[а-яіїєґ'’]*/gi, " ");
    body = body.replace(/\d+(?:[.,]\d+)?\s*(?:грам(?:ів|и)?|гр|г|мл|ml|g|%)/gi, " ");
    body = stripNoise(body);
    return body.split(/,| і | та | з |\+|також|;/i).map(part => stripNoise(part).replace(/\d+/g, " ").replace(/[^0-9A-Za-zА-Яа-яІіЇїЄєҐґ'’\s-]/g, " ").replace(/\s+/g, " ").trim()).filter(part => part.length > 1 && !/^(алло|ало|точка|привіт|це|біло|відсотків)$/i.test(part));
  }

  function intent(text) {
    if (isOffTopic(text)) return "off";
    if (/закресл|познач(ити)? день|відміть день/i.test(text)) return "stamp";
    if (/достатньо|наївся|наїлась|наїлася|фул-?стоп|більше не їм/i.test(text)) return "enough";
    if (/медитац|заспок|афірмац/i.test(text)) return "meditation";
    if (/тренув|прогулян|зал\b|розмин|крок/i.test(text)) return "workout";
    if (/порадь|що з['’]?їсти|вкласт|доїсти|залишил/i.test(text)) return "advice";
    if (mealType(text) || items(text).length) return "log";
    if (/сумно|устал|злю|не можу|сором|молодец|тривог|настрій|важко/i.test(text)) return "emotion";
    return "chat";
  }

  function dayLine(context) {
    const day = context || {};
    const left = day.left;
    if (day.target && left !== null && left !== undefined && left <= 80) {
      return day.stamped
        ? "На сьогодні достатньо їсти. Кухня зачинена, навіть якщо печиво проситься."
        : "На сьогодні достатньо їсти. Закресли день і відійди від холодильника.";
    }
    if (left !== null && left !== undefined && left < -120) {
      return "Орієнтир уже позаду на " + Math.abs(Math.round(left)) + " ккал. Далі сьогодні чай, не другий раунд.";
    }
    if (day.carbTarget && day.carbs > day.carbTarget) {
      return "Вуглеводів уже " + Math.round(day.carbs) + " г при орієнтирі " + Math.round(day.carbTarget) + ". Далі білок і овоч, хліб хай посидитиме.";
    }
    if ((day.hour === null || day.hour === undefined || day.hour >= 16) && (day.steps || 0) < 3000 && day.meals > 0) {
      return "Кроків " + (day.steps || 0) + ". Диван сьогодні у виграші. Десять хвилин пішки це виправляють.";
    }
    if (day.meals > 0 && left !== null && left !== undefined && left < 220 && !day.stamped) {
      return "День майже зібраний, а в календарі порожньо. Закресли його.";
    }
    return "";
  }

  function mealLine(meal) {
    const unit = meal.unit === "ml" ? " мл" : " г";
    const kcal = meal.kcal === null || meal.kcal === undefined || meal.kcal === "" ? "" : " · ≈ " + Math.round(Number(meal.kcal)) + " ккал";
    return meal.name + " " + meal.grams + unit + kcal;
  }

  function speak(input) {
    const bag = input || {};
    const parsed = bag.parsed || {};
    const day = bag.context || {};
    const saved = bag.saved || [];
    const missing = bag.missing || [];
    const nudge = dayLine(day);
    if (parsed.offTopic || parsed.intent === "off") return "Я не синоптик і не стиліст. Я той, хто пам’ятає тарілку. Що сьогодні з’їв або з’їла?";
    if (parsed.intent === "stamp") {
      if (day.stamped && !day.stampDone) return "День уже закреслений. Другий раз він від цього смачнішим не стане.";
      if (day.stampDone) return "Закреслив. День тепер у календарі, навіть якщо компот ще шукає привід.";
      return "Сьогодні поза ціллю, тож хрестик не ставиться. Повернись до дня, який у плані.";
    }
    if (parsed.intent === "enough") {
      if (day.left !== null && day.left !== undefined && day.left > 250) return "Рано кричати «досить». До орієнтира ще близько " + Math.round(day.left) + " ккал. Доїж, потім уже геройствуй.";
      return "Так, на сьогодні їжі достатньо." + (day.stamped ? " День уже закреслений, можеш відпускати холодильник." : " Закресли день, поки рука не потягнулась до печива.");
    }
    if (parsed.intent === "meditation") return "Важкий день не лікується ще одним печивом. Видихни і скажи, що в тарілці.";
    if (parsed.intent === "emotion") return "Чую. Зривати день через це не будемо. Один чесний запис їжі, і їдемо далі.";
    if (parsed.intent === "workout") {
      const steps = day.steps || 0;
      return steps < 4000
        ? "Кроків " + steps + ". Цього мало для дня, який щось обіцяв. Десять хвилин пішки зараз корисніші за промову."
        : "Рух уже є: " + steps + " кроків. Якщо лишились сили, додай прогулянку, не подвиг.";
    }
    if (saved.length) {
      const where = { breakfast: "Сніданок", lunch: "Ланч", dinner: "Вечеря", snack: "Перекус", drink: "Напій" }[saved[0].type] || "щоденник";
      let line = "Записав у «" + where + "»: " + saved.map(mealLine).join("; ") + ".";
      if (missing.length) line += " Не спіймав у базі: " + missing.join(", ") + ".";
      const after = day.left === null || day.left === undefined ? "" : " До орієнтира лишається близько " + Math.max(0, Math.round(day.left)) + " ккал.";
      return line + after + (nudge ? " " + nudge : "");
    }
    if (missing.length) return "«" + missing.join(", ") + "» у базі немає однією стравою. Назви складовими: курка, салат, соус, грінки. Калорії візьму з продуктів.";
    if (parsed.intent === "advice") return nudge || "Назви страву і прийом. Я порахую з бази, а не з настрою.";
    return nudge || "Кинь їжу прямо: «вечеря, борщ, половина тарілки». Грами й калорії візьму з бази.";
  }

  function parseMealUtterance(text) {
    const raw = String(text || "").trim();
    const amount = portion(raw);
    return {
      text: raw,
      type: mealType(raw),
      intent: intent(raw),
      offTopic: isOffTopic(raw),
      items: items(raw),
      grams: amount.grams,
      unit: amount.unit,
      fraction: amount.fraction
    };
  }

  function toneFor(day) {
    const check = day && day.checkIn;
    if (check && (check.energy === "low" || check.hunger === "high")) return "support";
    if (day && day.over) return "steady";
    if (day && day.logged) return "praise";
    return "motivate";
  }

  const api = { parseMealUtterance: parseMealUtterance, isOffTopic: isOffTopic, toneFor: toneFor, mealType: mealType, cleanSpeech: cleanSpeech, speak: speak, dayLine: dayLine };
  root.MarkParse = api;
})(typeof window !== "undefined" ? window : globalThis);
