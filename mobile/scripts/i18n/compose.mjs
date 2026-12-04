// Composes translations of long recipe instructions from sentences that are already translated.
// Usage: node compose.mjs            lists sentences that still have no translation
//        node compose.mjs write      writes tr/r9-composed.txt for every fragment that can be composed
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const proto = path.join(here, "../../public/prototype");
const store = JSON.parse(fs.readFileSync(path.join(here, "segments.json"), "utf8"));
const ctx = { window: {} }; vm.createContext(ctx);
for (const l of ["en", "ru"]) vm.runInContext(fs.readFileSync(path.join(proto, "i18n-" + l + ".js"), "utf8"), ctx);
const D = ctx.window.DAYMARK_I18N;
const sents = text => text.split(/(?<=[.!?])\s+(?=[А-ЯІЇЄҐ])/);
const strip = s => s.replace(/[.!?]$/, "");
const lower = s => s.charAt(0).toLowerCase() + s.slice(1);
const upper = s => s.charAt(0).toUpperCase() + s.slice(1);
const LIST = /^Відміряй продукти за списком для обраної кількості порцій: (.+)\.$/;
const HEAD = { en: "Measure the ingredients from the list for the chosen number of servings: ", ru: "Отмерь продукты по списку для выбранного количества порций: " };
const one = (s, lang) => {
  const dict = D[lang];
  if (dict[s]) return dict[s];
  const end = /[.!?]$/.test(s) ? s.slice(-1) : "";
  const bare = strip(s);
  if (dict[bare]) return dict[bare] + end;
  if (dict[bare + "."]) return strip(dict[bare + "."]) + end;
  const m = s.match(LIST);
  if (m) {
    // ingredient names may contain commas ("гречка, суха"), so match greedily against known names
    const parts = m[1].split(", "); const out = [];
    for (let i = 0; i < parts.length; i += 1) {
      let hit = null;
      for (let j = Math.min(parts.length, i + 3); j > i; j -= 1) { const name = upper(parts.slice(i, j).join(", ")); if (dict[name]) { hit = [j, dict[name]]; break; } }
      if (!hit) return null;
      out.push(lower(hit[1])); i = hit[0] - 1;
    }
    return HEAD[lang] + out.join(", ") + ".";
  }
  return null;
};
const missing = new Map(); const lines = [];
for (const [id, item] of Object.entries(store.items)) {
  if (item.gone || item.k === "food") continue;
  if (D.en[item.t] && D.ru[item.t]) continue;
  if (!/studio-methods|recipe-expansion|recipes-data/.test(item.f)) continue;
  const parts = sents(item.t); const res = { en: [], ru: [] }; let ok = true;
  for (const s of parts) for (const lang of ["en", "ru"]) { const t = one(s, lang); if (t) res[lang].push(t); else { ok = false; missing.set(s, (missing.get(s) || 0) + 1); } }
  if (ok) lines.push(id + "|" + res.en.join(" ") + "|" + res.ru.join(" "));
}
if (process.argv[2] === "write") { fs.writeFileSync(path.join(here, "tr/r9-composed.txt"), lines.join("\n") + "\n"); console.log("composed", lines.length); }
console.log("missing sentences", missing.size);
if (process.argv[2] !== "write") for (const [s, n] of [...missing].sort((a, b) => b[1] - a[1])) console.log(n + "\t" + s);
