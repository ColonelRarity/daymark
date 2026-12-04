// Builds public/prototype/i18n-en.js and i18n-ru.js from the translation tables in scripts/i18n/tr/.
// A table line is  <number>|<English>|<Russian>  where the number is the fragment's id in segments.json.
// An empty side means "not translated yet"; "=" means "same as Ukrainian".
// tr/extra-*.txt lines are  <Ukrainian>|<English>|<Russian>  for texts that the code builds on the fly.
// tr/words-ru.txt lines are  <Ukrainian word or phrase>|<Russian>  and are used inside product names.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const proto = path.join(here, "../../public/prototype");
const store = JSON.parse(fs.readFileSync(path.join(here, "segments.json"), "utf8"));
const en = {}, ru = {};
const dir = path.join(here, "tr");
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(name => name.endsWith(".txt")).sort() : [];
let bad = 0;
// "|" separates the columns, except inside {жіноча|чоловіча} forms.
const split = line => { const parts = [""]; let depth = 0; for (const ch of line) { if (ch === "{") depth += 1; if (ch === "}") depth -= 1; if (ch === "|" && depth <= 0) parts.push(""); else parts[parts.length - 1] += ch; } return parts; };
for (const file of files) {
  const lines = fs.readFileSync(path.join(dir, file), "utf8").split("\n");
  for (const line of lines) {
    if (!line.trim() || line.startsWith("#")) continue;
    const parts = split(line);
    if (file.startsWith("words-ru")) { if (parts.length === 2 && parts[0] && parts[1]) ru[parts[0]] = parts[1] === "=" ? parts[0] : parts[1]; else { bad += 1; console.error("bad line", file, line.slice(0, 60)); } continue; }
    if (file.startsWith("names-en")) { if (parts.length === 2 && parts[0] && parts[1]) en[parts[0]] = parts[1]; else { bad += 1; console.error("bad line", file, line.slice(0, 60)); } continue; }
    if (parts.length !== 3) { bad += 1; console.error("bad line", file, line.slice(0, 80)); continue; }
    let key = parts[0];
    if (!file.startsWith("extra")) {
      const item = store.items[key];
      if (!item) { bad += 1; console.error("unknown id", file, key); continue; }
      key = item.t;
    }
    if (parts[1]) en[key] = parts[1] === "=" ? key : parts[1];
    if (parts[2]) ru[key] = parts[2] === "=" ? key : parts[2];
  }
}
// English names of reference products come from the source tables themselves.
const ctx = { window: {} };
vm.createContext(ctx);
for (const f of ["food-catalog.js", "food-ua-catalog.js"]) vm.runInContext(fs.readFileSync(path.join(proto, f), "utf8").replace(/^const /gm, "var "), ctx);
for (const card of [...ctx.FOOD_CATALOG, ...ctx.UA_FOOD_CATALOG]) {
  if (card.originalName && !/[Ѐ-ӿ]/.test(card.originalName) && card.name && /[Ѐ-ӿ]/.test(card.name) && !en[card.name]) en[card.name] = card.originalName;
}
const write = (lang, dict) => fs.writeFileSync(path.join(proto, "i18n-" + lang + ".js"), "window.DAYMARK_I18N=window.DAYMARK_I18N||{};window.DAYMARK_I18N." + lang + "=" + JSON.stringify(dict) + ";\n");
write("en", en);
write("ru", ru);
const live = Object.values(store.items).filter(item => !item.gone);
const left = { en: {}, ru: {} };
for (const item of live) {
  if (!en[item.t]) left.en[item.f + (item.k === "food" ? " [names]" : "")] = (left.en[item.f + (item.k === "food" ? " [names]" : "")] || 0) + 1;
  if (!ru[item.t] && item.k !== "food") left.ru[item.f] = (left.ru[item.f] || 0) + 1;
}
console.log("en", Object.keys(en).length, "ru", Object.keys(ru).length, "bad lines", bad);
console.log("left en", JSON.stringify(left.en));
console.log("left ru (texts)", JSON.stringify(left.ru));
