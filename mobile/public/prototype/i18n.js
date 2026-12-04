/* Interface languages. Ukrainian is the source text everywhere in the code.
   For English and Russian the screen is translated after it is drawn:
   every text on the page is looked up in the dictionary of the chosen language
   (i18n-en.js, i18n-ru.js, built by scripts/i18n/build.mjs). */

const I18N = {
  langs: { uk: "Українська", en: "English", ru: "Русский" },
  dicts: {},
  index: {},
  src: new WeakMap(),
  out: new WeakMap(),
  attrs: new WeakMap(),
  misses: new Map(),
  ATTRS: ["placeholder", "aria-label", "title", "alt"],
  CYR: /[Ѐ-ӿ]/,
  LETTER: /[0-9A-Za-zÀ-ɏЀ-ӿ’'’]/,
  WORD: /[A-Za-zЀ-ӿ’'’]/
};

function i18nReady(lang) {
  return lang === "uk" || Boolean(I18N.index[lang]);
}

function i18nBuild(lang) {
  const raw = (window.DAYMARK_I18N || {})[lang];
  if (!raw || I18N.index[lang]) return;
  const exact = new Map();
  const first = new Map();
  const put = (key, value) => {
    if (!key || value == null) return;
    if (!exact.has(key)) exact.set(key, value);
    /* the same phrase without its edge punctuation can be found inside a longer text */
    let k = key, v = value;
    const lead = k.match(/^[^0-9A-Za-zЀ-ӿ]+/);
    if (lead) { if (!v.startsWith(lead[0])) return; k = k.slice(lead[0].length); v = v.slice(lead[0].length); }
    const tail = k.match(/[.,:;!?…\s]+$/);
    if (tail) { if (v.endsWith(tail[0])) { k = k.slice(0, -tail[0].length); v = v.slice(0, -tail[0].length); } else if (/^[.!?…]+$/.test(tail[0]) && !/[.!?…]$/.test(v)) { k = k.slice(0, -tail[0].length); } else return; }
    if (!k || !I18N.CYR.test(k)) return;
    const word = (k.match(/^[0-9A-Za-zЀ-ӿ’'’]+/) || [""])[0].toLowerCase();
    if (!word) return;
    const low = k.toLowerCase();
    let list = first.get(word);
    if (!list) first.set(word, list = []);
    if (!list.some(item => item[0] === low && item[1] === k)) list.push([low, k, v]);
  };
  Object.keys(raw).forEach(key => put(key, raw[key]));
  if (lang === "en" && typeof UI_PHRASES !== "undefined") UI_PHRASES.forEach(pair => { if (!exact.has(pair[0])) put(pair[0], pair[1]); });
  first.forEach(list => list.sort((a, b) => b[0].length - a[0].length || (a[1] < b[1] ? -1 : 1)));
  I18N.dicts[lang] = exact;
  I18N.index[lang] = first;
}

/* Russian forms that depend on who we talk to are written as {жіноча|чоловіча}. */
function i18nVoice(text) {
  if (text.indexOf("{") < 0) return text;
  const sex = typeof uiSex === "function" ? uiSex() : "";
  return text.replace(/\{([^{}|]*)\|([^{}|]*)\}/g, (all, f, m) => sex === "female" ? f : sex === "male" ? m : (f && m ? m + "/" + f : m || f));
}

function i18nCase(found, key, value) {
  if (found === key || !value) return value;
  const letters = found.replace(/[^A-Za-zЀ-ӿ]/g, "");
  if (letters.length > 1 && found === found.toUpperCase() && key !== key.toUpperCase()) return value.toUpperCase();
  const a = found[0], b = key[0];
  if (a !== b && a === a.toUpperCase() && b === b.toLowerCase()) return value[0].toUpperCase() + value.slice(1);
  if (a !== b && a === a.toLowerCase() && b === b.toUpperCase() && value.length > 1 && value[1] === value[1].toLowerCase() && !/^I\b/.test(value)) return value[0].toLowerCase() + value.slice(1);
  return value;
}

function i18nText(text, lang) {
  lang = lang || uiLang();
  if (lang === "uk" || text == null) return text;
  const value = String(text);
  if (!I18N.CYR.test(value) || !I18N.index[lang]) return value;
  const lead = value.match(/^[\s ]*/)[0];
  const tail = value.match(/[\s ]*$/)[0];
  const core = value.slice(lead.length, value.length - tail.length).replace(/[\s ]+/g, " ");
  if (!core) return value;
  const exact = I18N.dicts[lang];
  const hit = exact.get(core);
  if (hit != null) return lead + i18nVoice(hit) + tail;
  const first = I18N.index[lang];
  const low = core.toLowerCase();
  let out = "";
  let index = 0;
  let missed = "";
  while (index < core.length) {
    const ch = core[index];
    const before = index > 0 ? core[index - 1] : "";
    if (!I18N.LETTER.test(ch) || (before && I18N.LETTER.test(before))) { out += ch; index += 1; continue; }
    let end = index;
    while (end < core.length && I18N.LETTER.test(core[end])) end += 1;
    const list = first.get(low.slice(index, end));
    let done = false;
    if (list) {
      for (let i = 0; i < list.length; i += 1) {
        const item = list[i];
        if (!low.startsWith(item[0], index)) continue;
        const after = core[index + item[0].length] || "";
        if (after && I18N.LETTER.test(after)) continue;
        out += i18nCase(core.substr(index, item[0].length), item[1], i18nVoice(item[2]));
        index += item[0].length;
        done = true;
        break;
      }
    }
    if (!done) {
      const word = core.slice(index, end);
      if (I18N.CYR.test(word)) missed += (missed ? " " : "") + word;
      out += word;
      index = end;
    }
  }
  if (missed && I18N.debug) I18N.misses.set(core, missed);
  return lead + out + tail;
}

/* For code that builds a text itself (a prompt, a share message). */
function tr(text) {
  return i18nText(text, uiLang());
}

function i18nSkip(node) {
  const parent = node.nodeType === 1 ? node : node.parentElement;
  if (!parent) return true;
  const tag = parent.tagName;
  if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA" || tag === "NOSCRIPT") return true;
  return Boolean(parent.closest && parent.closest("[data-keep-lang]"));
}

function i18nNode(node) {
  const now = node.nodeValue;
  if (I18N.out.get(node) !== now) I18N.src.set(node, now);
  const source = I18N.src.get(node);
  if (source == null || i18nSkip(node)) return;
  const next = i18nText(source, uiLang());
  I18N.out.set(node, next);
  if (next !== now) node.nodeValue = next;
}

function i18nAttrs(element) {
  for (let i = 0; i < I18N.ATTRS.length; i += 1) {
    const name = I18N.ATTRS[i];
    if (!element.hasAttribute(name)) continue;
    let memo = I18N.attrs.get(element);
    if (!memo) I18N.attrs.set(element, memo = {});
    const now = element.getAttribute(name);
    const slot = memo[name] || (memo[name] = { src: now, out: null });
    if (slot.out !== now) slot.src = now;
    const next = i18nText(slot.src, uiLang());
    slot.out = next;
    if (next !== now) element.setAttribute(name, next);
  }
}

function i18nTree(root) {
  if (!root) return;
  if (root.nodeType === 3) { i18nNode(root); return; }
  if (root.nodeType !== 1 || i18nSkip(root)) return;
  i18nAttrs(root);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let node = walker.nextNode();
  while (node) {
    if (node.nodeType === 3) i18nNode(node);
    else i18nAttrs(node);
    node = walker.nextNode();
  }
}

function i18nRefresh() {
  const lang = uiLang();
  document.documentElement.lang = lang;
  if (!I18N.title) I18N.title = document.title;
  document.title = i18nText(I18N.title, lang);
  i18nTree(document.body);
}

function i18nLoad(lang, done) {
  if (lang === "uk" || I18N.index[lang]) { done(); return; }
  if ((window.DAYMARK_I18N || {})[lang]) { i18nBuild(lang); done(); return; }
  const script = document.createElement("script");
  script.src = "i18n-" + lang + ".js";
  script.onload = () => { i18nBuild(lang); done(); };
  script.onerror = () => done();
  document.head.appendChild(script);
}

function setUiLang(lang) {
  lang = I18N.langs[lang] ? lang : "uk";
  try { localStorage.setItem(LANG_KEY, lang); } catch (error) {}
  i18nLoad(lang, () => {
    if (typeof render === "function") render();
    i18nRefresh();
  });
}

try { I18N.debug = localStorage.getItem("daymark-i18n-debug") === "1"; } catch (error) {}

new MutationObserver(records => {
  if (uiLang() === "uk" && !I18N.used) return;
  I18N.used = true;
  for (let i = 0; i < records.length; i += 1) {
    const record = records[i];
    if (record.type === "characterData") i18nNode(record.target);
    else if (record.type === "attributes") { if (!i18nSkip(record.target)) i18nAttrs(record.target); }
    else for (let j = 0; j < record.addedNodes.length; j += 1) i18nTree(record.addedNodes[j]);
  }
}).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: I18N.ATTRS });

["alert", "confirm", "prompt"].forEach(name => {
  const raw = window[name];
  if (typeof raw !== "function") return;
  window[name] = function (message, ...rest) { return raw.call(window, tr(message), ...rest); };
});

/* The dictionary of the saved language is loaded before the first screen is drawn. */
if (uiLang() !== "uk") {
  document.write('<script src="i18n-' + uiLang() + '.js"><\/script><script>i18nBuild(uiLang());i18nRefresh();<\/script>');
}
