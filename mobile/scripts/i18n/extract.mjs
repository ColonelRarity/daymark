// Collects every Ukrainian text fragment the prototype can show, so each one gets a translation.
// Usage: node scripts/i18n/extract.mjs   (keeps the numbers of fragments it already knows)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const parser = require("@babel/parser");

const here = path.dirname(fileURLToPath(import.meta.url));
const proto = path.join(here, "../../public/prototype");
const CYR = /[Ѐ-ӿ]/;
const SKIP_FILES = new Set(["mark-remote.js", "locale.js", "i18n.js", "i18n-en.js", "i18n-ru.js", "off-meta.js"]);
const FOOD_FILES = new Set(["food-catalog.js", "common-products.js", "generic-dishes.js", "food-ua-catalog.js"]);
const FOOD_KEYS = new Set(["name", "brand", "servingLabel", "review", "city"]);
const SKIP_KEYS = new Set(["aliases", "alias", "keywords", "keys", "match", "synonyms", "originalName", "words", "tokens", "stems", "triggers", "patterns"]);
const SKIP_CALLS = new Set(["replace", "replaceAll", "includes", "indexOf", "startsWith", "endsWith", "split", "test", "match", "lastIndexOf", "search"]);

export function pieces(raw) {
  const out = [];
  let text = String(raw);
  const attr = /(?:placeholder|aria-label|title|alt|data-tip|data-label)\s*=\s*(?:"([^"<>]*)"?|'([^'<>]*)'?)/g;
  let m;
  while ((m = attr.exec(text))) out.push(m[1] != null ? m[1] : m[2]);
  text = text.replace(/<[^<>]*>/g, "\u0001");
  text = text.replace(/^[^<>\u0001]*>/, "\u0001").replace(/<[^<>\u0001]*$/, "\u0001");
  text.split("\u0001").forEach(part => out.push(part));
  return out.map(clean).filter(part => part && CYR.test(part) && !/=\s*["']/.test(part));
}
export function clean(text) {
  return String(text).replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/[\s ]+/g, " ").trim();
}

function walk(node, parent, key, visit) {
  if (!node || typeof node.type !== "string") return;
  visit(node, parent, key);
  for (const k of Object.keys(node)) {
    if (k === "loc" || k === "start" || k === "end" || k.endsWith("Comments")) continue;
    const child = node[k];
    if (Array.isArray(child)) child.forEach(item => walk(item, node, k, visit));
    else if (child && typeof child.type === "string") walk(child, node, k, visit);
  }
}

const found = new Map(); // text -> {file, kind}
const files = fs.readdirSync(proto).filter(name => name.endsWith(".js") && !SKIP_FILES.has(name)).sort();
const order = (() => {
  const html = fs.readFileSync(path.join(proto, "index.html"), "utf8");
  const list = [...html.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
  return files.slice().sort((a, b) => (list.indexOf(a) < 0 ? 999 : list.indexOf(a)) - (list.indexOf(b) < 0 ? 999 : list.indexOf(b)) || a.localeCompare(b));
})();

function add(text, file, kind) {
  if (!found.has(text)) found.set(text, { file, kind });
}

for (const file of order) {
  const source = fs.readFileSync(path.join(proto, file), "utf8");
  let ast;
  try { ast = parser.parse(source, { sourceType: "script", errorRecovery: true }); }
  catch (error) { console.error("skip", file, error.message); continue; }
  const food = FOOD_FILES.has(file);
  walk(ast.program, null, null, (node, parent, key) => {
    let value = null;
    if (node.type === "StringLiteral") value = node.value;
    else if (node.type === "TemplateElement") value = node.value.cooked;
    if (value == null || !CYR.test(value)) return;
    if (parent && parent.type === "ObjectProperty") {
      if (key === "key") return;
      const name = parent.key.name || parent.key.value;
      if (SKIP_KEYS.has(name)) return;
      if (food) {
        if (!FOOD_KEYS.has(name)) return;
        add(clean(value), file, name === "name" ? "food" : "text");
        return;
      }
    } else if (food && !(parent && parent.type === "ObjectProperty")) {
      return;
    }
    if (parent && parent.type === "CallExpression" && key === "arguments" && parent.callee.type === "MemberExpression" && SKIP_CALLS.has(parent.callee.property.name) && parent.arguments[0] === node) return;
    if (parent && parent.type === "BinaryExpression" && /^[!=]==?$/.test(parent.operator)) return;
    if (parent && parent.type === "SwitchCase") return;
    pieces(value).forEach(part => add(part, file, "text"));
  });
  if (file === "food-catalog.js") {
    const m = source.match(/const FOOD_CATEGORIES=(\{[^;]*\});/);
    if (m) Object.values(JSON.parse(m[1])).forEach(v => add(clean(v), file, "text"));
  }
}
// static page shell
pieces(fs.readFileSync(path.join(proto, "index.html"), "utf8")).forEach(part => add(part, "index.html", "text"));

const storePath = path.join(here, "segments.json");
const store = fs.existsSync(storePath) ? JSON.parse(fs.readFileSync(storePath, "utf8")) : { next: 1, items: {} };
const known = new Map(Object.entries(store.items).map(([id, item]) => [item.t, id]));
let fresh = 0;
for (const [text, info] of found) {
  if (known.has(text)) { store.items[known.get(text)].f = info.file; store.items[known.get(text)].k = info.kind; store.items[known.get(text)].live = 1; continue; }
  const id = String(store.next++);
  store.items[id] = { t: text, f: info.file, k: info.kind, live: 1 };
  fresh += 1;
}
for (const id of Object.keys(store.items)) { if (!store.items[id].live) store.items[id].gone = 1; else delete store.items[id].gone; delete store.items[id].live; }
fs.writeFileSync(storePath, JSON.stringify(store));
const per = {};
for (const item of Object.values(store.items)) { if (item.gone) continue; const k = item.f + (item.k === "food" ? " [names]" : ""); per[k] = per[k] || [0, 0]; per[k][0] += 1; per[k][1] += item.t.length; }
console.log("fragments", Object.values(store.items).filter(i => !i.gone).length, "new", fresh);
Object.entries(per).sort((a, b) => b[1][1] - a[1][1]).forEach(([k, v]) => console.log(String(v[0]).padStart(6), String(v[1]).padStart(8), k));
