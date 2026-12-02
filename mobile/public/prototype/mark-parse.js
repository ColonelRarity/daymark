/* Pure reading of what a person says to Mark. No network and no diary writes. */
(function (root) {
  const MEAL = [
    [/сніданок|завтрак|breakfast/i, "breakfast"],
    [/ланч|обід|обед|lunch/i, "lunch"],
    [/вечеря|вечерю|ужин|dinner/i, "dinner"],
    [/перекус|snack/i, "snack"],
    [/напій|напой|drink|випив|випила/i, "drink"]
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
    const grams = String(text || "").match(/(\d+(?:[.,]\d+)?)\s*(?:грам(?:ів|и)?|гр|г|g)(?=$|[^A-Za-zА-Яа-яІіЇїЄєҐґ])/i);
    if (grams) return { grams: Number(grams[1].replace(",", ".")), unit: "g", fraction: null };
    const ml = String(text || "").match(/(\d+(?:[.,]\d+)?)\s*(?:мл|ml)(?=$|[^A-Za-zА-Яа-яІіЇїЄєҐґ])/i);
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
    let body = String(text || "").replace(/[«»"“”]/g, " ").replace(/[’ʼ`]/g, "'");
    let guard = 0;
    while (FILLER.test(body) && guard < 8) {
      body = body.replace(FILLER, "");
      guard += 1;
    }
    return stripNoise(dedupeWords(body)).replace(/\s+/g, " ").trim();
  }

  function prepared(text) {
    let body = cleanSpeech(text);
    for (const [pattern] of MEAL) body = body.replace(pattern, " ");
    body = body.replace(/повн[а-яіїєґ'’]*\s+тарілк[а-яіїєґ'’]*|половин[а-яіїєґ'’]*(?:\s+тарілк[а-яіїєґ'’]*)?|третин[а-яіїєґ'’]*|чверт[а-яіїєґ'’]*|тарілк[а-яіїєґ'’]*/gi, " ");
    return stripNoise(body.replace(/[:?!]/g, " "));
  }

  function items(text) {
    return parts(prepared(text)).map(part => part.name);
  }

  const LEAD = /^(?:(?:я|ми|сьогодні|щойно|вже|тільки|зранку|вранці|ввечері|вдень|на|у|в|собі|ще|потім|а|й)\s+|(?:з'?їв|з'?їла|поїв|поїла|випив|випила|перекусив|перекусила|поснідав|поснідала|пообідав|пообідала|повечеряв|повечеряла|запиши|додай|внеси|було|був|була|взяв|взяла)(?:\s+|$))+/i;

  const QLEAD = /^(?:а\s+|і\s+|ну\s+)?(?:скільки|яка|який|які)\s+(?:там\s+)?(?:калорій|калорії|ккал|калорійність|білка|білків|жирів|вуглеводів|бжв|бжу)(?:\s+(?:має|мають|містить|буде))?(?:\s+(?:у|в|на))?\s*/i;

  function parts(body) {
    const out = [];
    const chunks = String(body || "").split(/(,| і | й | та | з | із | зі |\+|також|;)/i);
    for (let index = 0; index < chunks.length; index += 2) {
      const raw = chunks[index];
      const joined = index > 0 && /^ (з|із|зі) $/i.test(chunks[index - 1]);
      let piece = stripNoise(raw).replace(/[^0-9A-Za-zА-Яа-яІіЇїЄєҐґ'’.,\s-]/g, " ").replace(/\s+/g, " ").trim();
      let guard = 0;
      piece = piece.replace(QLEAD, "").trim();
      while (LEAD.test(piece) && guard < 6) { piece = piece.replace(LEAD, "").trim(); guard += 1; }
      let grams = null, unit = "g";
      const weight = piece.match(/(\d+(?:[.,]\d+)?)\s*(грам(?:ів|и)?|гр|г|g|мл|ml)(?=$|[^A-Za-zА-Яа-яІіЇїЄєҐґ])/i);
      if (weight) {
        grams = Number(weight[1].replace(",", "."));
        unit = /мл|ml/i.test(weight[2]) ? "ml" : "g";
        piece = (piece.slice(0, weight.index) + " " + piece.slice(weight.index + weight[0].length)).replace(/\s+/g, " ").trim();
      }
      piece = piece.replace(/\d+\s*%/g, " ").trim();
      const counted = countOf(piece);
      const name = counted.name.replace(/\d+/g, " ").replace(/[.,]/g, " ").replace(/\s+/g, " ").trim();
      if (name.length > 1 && !/^(алло|ало|точка|привіт|це|біло|відсотків)$/i.test(name)) out.push({ name: name, count: counted.count, piece: counted.piece, grams: grams, unit: unit, withPrev: joined && out.length > 0 });
    }
    return out;
  }

  function counts(text) {
    return parts(prepared(text)).map(part => ({ count: part.count, piece: part.piece, grams: part.grams, unit: part.unit, withPrev: part.withPrev }));
  }

  const ATE = /з['’ʼ]?їв|з['’ʼ]?їла|поїв|поїла|випив|випила|запиши|додай|внеси|перекусив|перекусила|поснідав|поснідала|пообідав|пообідала|повечеряв|повечеряла/i;
  const ASK = /^(?:а\s+|і\s+|ну\s+)?(?:скільки|що|шо|як|яке|який|яка|які|чи|коли|чому|де|можна|варто|порадь|підкажи|розкажи|поясни|допоможи|треба|чим)(?=$|[^A-Za-zА-Яа-яІіЇїЄєҐґ])/i;

  /* A question is answered, never written into the diary. "Запиши вечерю: борщ" is still a record. */
  function isQuestion(text) {
    const line = cleanSpeech(text);
    if (!line) return false;
    if (/запиши|додай|внеси/i.test(line)) return false;
    if (ATE.test(line) && !/\?/.test(line)) return false;
    return /\?/.test(line) || ASK.test(line);
  }

  function askKind(text) {
    const line = cleanSpeech(text).toLocaleLowerCase("uk");
    if (/калор|ккал|білк|жирів|вуглевод|бжв|бжу/.test(line) && /скільки|яка|який|які/.test(line) && !/лишил|залишил|ще можна|сьогодні|за день/.test(line)) return "kcal";
    if (/тренув|вправ|зал(?:$|[^а-яіїєґ])|розмин|прогулян|пробіж|біг|спорт|крок|позайма/.test(line)) return "workout";
    if (/що (?:мені )?(?:з'?їсти|поїсти|приготувати|їсти)|чим (?:перекусити|повечеряти|поснідати|пообідати)|на (?:вечерю|обід|сніданок|перекус)|голод/.test(line)) return "eat";
    if (/сон|спати|заснути|лягти|втом/.test(line)) return "sleep";
    if (/ваг|схуд|темп|прогрес|ціл/.test(line)) return "progress";
    return "today";
  }

  const COUNT_WORDS = { "пів": 0.5, "півтора": 1.5, "півтори": 1.5, "один": 1, "одна": 1, "одне": 1, "одну": 1, "два": 2, "дві": 2, "двоє": 2, "три": 3, "троє": 3, "чотири": 4, "п'ять": 5, "шість": 6, "сім": 7, "вісім": 8, "десять": 10 };
  const PIECE = "(?:шматк|шматоч|скибк|скибоч|штук|шт|кусн|кусоч|порці|склянк|чашк|ложк|жмен)[а-яіїєґ']*\\.?";

  /* "два шматки хліба" → { name: "хліба", count: 2, piece: true }. A bare "2 яйця" counts too. */
  function countOf(part) {
    let body = String(part || "").trim();
    let count = null;
    let piece = false;
    const word = body.match(/^([A-Za-zА-Яа-яІіЇїЄєҐґ']+)\s+/);
    if (word && Object.prototype.hasOwnProperty.call(COUNT_WORDS, word[1].toLocaleLowerCase("uk"))) {
      count = COUNT_WORDS[word[1].toLocaleLowerCase("uk")];
      body = body.slice(word[0].length);
    } else {
      const digit = body.match(/^(\d+(?:[.,]\d+)?)\s*(?:x|х|×)?\s+/i);
      if (digit) { count = Number(digit[1].replace(",", ".")); body = body.slice(digit[0].length); }
    }
    const unit = body.match(new RegExp("^" + PIECE + "\\s+", "i"));
    if (unit) { piece = true; body = body.slice(unit[0].length); if (count === null) count = 1; }
    if (count !== null && !(count > 0 && count <= 20)) count = null;
    return { name: body.trim(), count: count, piece: piece };
  }

  function intent(text) {
    if (isOffTopic(text)) return "off";
    if (/закресл|познач(ити)? день|відміть день/i.test(text)) return "stamp";
    if (/достатньо|наївся|наїлась|наїлася|фул-?стоп|більше не їм/i.test(text)) return "enough";
    if (isQuestion(text)) return "ask";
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
    if (parsed.intent === "ask") return bag.answer || nudge || "Запитай про день, їжу або тренування, і я відповім з того, що вже записано.";
    if (parsed.intent === "advice") return bag.answer || nudge || "Назви страву і прийом. Я порахую з бази, а не з настрою.";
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
      counts: counts(raw),
      ask: intent(raw) === "ask" ? askKind(raw) : null,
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

  const api = { parseMealUtterance: parseMealUtterance, isOffTopic: isOffTopic, toneFor: toneFor, mealType: mealType, cleanSpeech: cleanSpeech, speak: speak, dayLine: dayLine, isQuestion: isQuestion, askKind: askKind, countOf: countOf };
  root.MarkParse = api;
})(typeof window !== "undefined" ? window : globalThis);
