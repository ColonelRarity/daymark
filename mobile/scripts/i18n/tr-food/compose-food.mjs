// Composes English and Russian names of products and dishes from the word tables in tr-food/.
// Writes ../tr/names-en-composed.txt, ../tr/words-ru-composed.txt and prints the words it could not translate.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const proto = path.join(root, "../../public/prototype");
const store = JSON.parse(fs.readFileSync(path.join(root, "segments.json"), "utf8"));
const EN = new Map(), RU = new Map(), fullEn = new Map(), fullRu = new Map();
const norm = s => s.toLowerCase().replace(/[`ʼ']/g, "’");
for (const f of fs.readdirSync(here).filter(n => n.endsWith(".txt")).sort()) {
  for (const line of fs.readFileSync(path.join(here, f), "utf8").split("\n")) {
    if (!line.trim() || line.startsWith("#")) continue;
    const [uk, en, ru] = line.split("|");
    if (f.startsWith("full")) { if (en) fullEn.set(uk, en); if (ru) fullRu.set(uk, ru); continue; }
    if (en) EN.set(norm(uk), en);
    if (ru) RU.set(norm(uk), ru);
  }
}
// Names that already have an English original in the reference tables.
const ctx = { window: {} }; vm.createContext(ctx);
for (const f of ["food-catalog.js", "food-ua-catalog.js"]) vm.runInContext(fs.readFileSync(path.join(proto, f), "utf8").replace(/^const /gm, "var "), ctx);
const original = new Set();
for (const card of [...ctx.FOOD_CATALOG, ...ctx.UA_FOOD_CATALOG]) if (card.originalName && !/[Ѐ-ӿ]/.test(card.originalName) && card.name) original.add(card.name);
const HARD = "гкхжшчщ";
const fallbackRu = word => {
  let w = word.replace(/’/g, "").replace(/ська$/, "ская").replace(/ське$/, "ское").replace(/ські$/, "ские").replace(/цька$/, "цкая").replace(/ськ/g, "ск").replace(/цьк/g, "цк").replace(/і/g, "и").replace(/ї/g, "и").replace(/є/g, "е").replace(/ґ/g, "г");
  if (/ий$/.test(w) && w.length > 3 && !HARD.includes(w.charAt(w.length - 3)) && !/ний$/.test(word.replace(/ній$/, "ний")) ) w = w.slice(0, -2) + "ый";
  else if (/ний$/.test(word)) w = w.slice(0, -2) + "ый";
  return w;
};
const cap = (out, src) => src.charAt(0) !== src.charAt(0).toLowerCase() ? out.charAt(0).toUpperCase() + out.slice(1) : out;
const tokens = text => text.match(/[A-Za-zА-Яа-яІіЇїЄєҐґ][A-Za-zА-Яа-яІіЇїЄєҐґ’'`ʼ-]*[A-Za-zА-Яа-яІіЇїЄєҐґ]|[A-Za-zА-Яа-яІіЇїЄєҐґ]|[^A-Za-zА-Яа-яІіЇїЄєҐґ]+/g) || [];
const isWord = t => /^[A-Za-zА-Яа-яІіЇїЄєҐґ]/.test(t);
const missEn = new Map(), missRu = new Map();
const STOP = new Set(["з", "зі", "із", "у", "в", "на", "без", "для", "до", "під", "та", "і", "й", "або"]);
const regender = (adj, g, known) => {
  const stem = adj.replace(/(ый|ий|ой|ая|яя|ое|ее|ые|ие)$/, ""); if (stem === adj) return adj;
  const soft = /(ий|яя|ее|ие)$/.test(adj) && !HARD.includes(stem.slice(-1));
  if (g === "m") { for (const e of ["ый", "ой", "ий"]) if (known.has(stem + e)) return stem + e; return stem + (soft ? "ий" : HARD.includes(stem.slice(-1)) ? "ий" : "ый"); }
  if (g === "f") return stem + (soft ? "яя" : "ая");
  if (g === "n") return stem + (soft ? "ее" : HARD.includes(stem.slice(-1)) && "жшчщ".includes(stem.slice(-1)) ? "ее" : "ое");
  return stem + (soft || HARD.includes(stem.slice(-1)) ? "ие" : "ые");
};
const knownRu = new Set([...RU.values()].map(v => v.replace(/#.$/, "")));
const ukAdj = w => /(ий|ій|а|я|е|є|і)$/.test(w);
const compose = (text, lang) => {
  const table = lang === "en" ? EN : RU, miss = lang === "en" ? missEn : missRu;
  const toks = tokens(text); const out = [];
  for (let i = 0; i < toks.length; i += 1) {
    const t = toks[i];
    if (!isWord(t)) { out.push({ s: t }); continue; }
    if (!/[А-Яа-яІіЇїЄєҐґ]/.test(t)) { out.push({ s: t, w: true }); continue; }
    // two-word phrases first ("волоський горіх")
    let hit = null;
    if (toks[i + 1] === " " && toks[i + 2] && isWord(toks[i + 2])) { const two = norm(t + " " + toks[i + 2]); if (table.has(two)) { hit = table.get(two); out.push({ s: cap(hit.replace(/^~|#.$/g, ""), t), w: true, uk: two }); i += 2; continue; } }
    const key = norm(t); let v = table.get(key);
    if (v === undefined) { if (lang === "ru") v = fallbackRu(key); else { miss.set(key, (miss.get(key) || 0) + 1); v = t; } if (lang === "ru" && !RU.has(key)) miss.set(key, (miss.get(key) || 0) + 1); }
    const adj = v.startsWith("~"); const g = (v.match(/#(.)$/) || [])[1];
    out.push({ s: cap(v.replace(/^~|#.$/g, ""), t), w: true, adj, g, uk: key });
  }
  if (lang === "en") {
    // "Картопля запечена" -> "Baked potato": an adjective right after its noun moves in front of it.
    for (let i = 0; i + 2 < out.length; i += 1) {
      const a = out[i], sp = out[i + 1], b = out[i + 2];
      if (a.w && !a.adj && a.uk && !STOP.has(a.uk) && sp.s === " " && b.adj && !(out[i - 2] && out[i - 2].adj && out[i - 1].s === " ")) {
        let j = i + 2; const adjs = [b];
        while (out[j + 1] && out[j + 1].s === " " && out[j + 2] && out[j + 2].adj) { adjs.push(out[j + 2]); j += 2; }
        const firstCap = a.s.charAt(0) !== a.s.charAt(0).toLowerCase();
        const words = [...adjs.map(x => x.s.toLowerCase()), firstCap ? a.s.charAt(0).toLowerCase() + a.s.slice(1) : a.s];
        if (firstCap) words[0] = words[0].charAt(0).toUpperCase() + words[0].slice(1);
        out.splice(i, j - i + 1, { s: words.join(" ").replace(/(cauli|wal) /, "$1"), w: true }); 
      }
    }
  } else {
    for (let i = 0; i < out.length; i += 1) {
      if (!out[i].g) continue; const g = out[i].g;
      // adjectives right before the noun
      for (let j = i - 2; j >= 0 && out[j].w && out[j + 1].s === " " && out[j].uk && ukAdj(out[j].uk) && /(ый|ий|ой|ая|яя|ое|ее|ые|ие)$/.test(out[j].s); j -= 2) out[j].s = cap(regender(out[j].s.toLowerCase(), g, knownRu), out[j].s);
      // adjectives after it, up to the first preposition
      for (let j = i + 1; j < out.length; j += 1) { const o = out[j]; if (!o.w) continue; if (o.uk && STOP.has(o.uk)) break; if (o.g) break; if (o.uk && ukAdj(o.uk) && /(ый|ий|ой|ая|яя|ое|ее|ые|ие)$/.test(o.s)) o.s = cap(regender(o.s.toLowerCase(), g, knownRu), o.s); }
    }
  }
  return out.map(o => o.s).join("");
};
const en = [], ru = [];
for (const item of Object.values(store.items)) {
  if (item.gone || item.k !== "food" || !/[А-Яа-яІіЇїЄєҐґ]/.test(item.t)) continue;
  const e = fullEn.get(item.t) || (original.has(item.t) ? "" : compose(item.t, "en"));
  const r = fullRu.get(item.t) || compose(item.t, "ru");
  if (e && e !== item.t && !e.includes("|")) en.push(item.t + "|" + e);
  if (r && !r.includes("|") && !item.t.includes("|")) ru.push(item.t + "|" + (r === item.t ? "=" : r));
}
fs.writeFileSync(path.join(root, "tr/names-en-composed.txt"), en.join("\n") + "\n");
fs.writeFileSync(path.join(root, "tr/words-ru-composed.txt"), ru.join("\n") + "\n");
console.log("en", en.length, "ru", ru.length, "missing en words", missEn.size, "ru fallbacks", missRu.size);
if (process.argv[2] === "miss") { console.log([...missEn].sort((a, b) => b[1] - a[1]).map(x => x[0]).join(" ")); console.log("--ru"); console.log([...missRu].sort((a, b) => b[1] - a[1]).slice(400).map(x => x[0] + ">" + fallbackRu(x[0])).join(" ")); }
