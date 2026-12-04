// Prints the fragments of one file that still lack a translation:  node scripts/i18n/list.mjs app.js [names]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const store = JSON.parse(fs.readFileSync(path.join(here, "segments.json"), "utf8"));
const want = process.argv.slice(2);
const names = want.includes("names");
const done = new Set();
const dir = path.join(here, "tr");
if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (!/^(extra|words|names)/.test(f)) for (const line of fs.readFileSync(path.join(dir, f), "utf8").split("\n")) { const id = line.split("|")[0]; if (id) done.add(id); }
for (const [id, item] of Object.entries(store.items)) {
  if (item.gone || done.has(id)) continue;
  if ((item.k === "food") !== names) continue;
  if (want.filter(w => w !== "names").length && !want.includes(item.f)) continue;
  console.log(id + "\t" + item.t);
}
