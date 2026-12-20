/**
 * Wengua 问卦 as a Xiaohongshu mini tool (小红书小工具).
 *
 * Runs fully offline in the mini tool sandbox: the dataset and the core library
 * are bundled, so no network request is ever made. The cast uses the core's
 * SecureRng (crypto.getRandomValues). The question never leaves the page.
 *
 * Coins: the six lines are cast at once when the person starts, then revealed
 * one toss at a time. Every line is an independent draw, so revealing them one
 * by one gives exactly the same odds as tossing on every tap.
 */
import { castCoins, castYarrow, parseManual, type CoinLine } from "../../../js/src/casting.js";
import { hexagram, trigram, type Hexagram, type Text } from "../../../js/src/data.js";
import { buildReading, type Reading, type HexagramSummary } from "../../../js/src/reading.js";
import { SecureRng } from "../../../js/src/rng.js";
import type { SelectedText } from "../../../js/src/selection.js";
import PLAIN from "./plain.json";

type Script = "zh_hans" | "zh_hant" | "en";
type Method = "coins" | "yarrow" | "manual";

/** Wengua's own plain-language notes, [简体, 繁體]; see plain/make_plain.py. */
interface Plain { n: number; key: [string, string]; plain: [string, string]; en: [string, string]; lines: [string, string][] }
const plainOf = (n: number): Plain => (PLAIN as Plain[])[n - 1]!;

// ---------------------------------------------------------------- strings

interface Strings {
  [key: string]: string | ((...a: any[]) => string);
}

const ZH_HANS: Strings = {
  title: "问卦",
  subtitle: "三枚铜钱问一卦",
  question: "带着一件心事来读（可不填）",
  placeholder: "比如：关于换工作，我应当明白什么？",
  privacy: "问题只留在你的手机上，不上传，不保存。",
  coins: "掷铜钱", yarrow: "蓍草", manual: "自己掷",
  coinsSub: "最常用", yarrowSub: "古法，一步完成", manualSub: "用手里的铜钱",
  choose: "选一种起卦方式",
  step1: "想一件心事，写下来也行", step2: "选一种起卦方式，得到六爻", step3: "看结果：先看白话，再读原文",
  youGot: "你起到的是",
  gua: (n: string) => `「${n}」卦`,
  saying: "这一卦在说",
  focus: "这次的重点",
  alsoRead: "也可以看",
  orig: "原文",
  origOf: (l: string, x: string) => (l ? `原文（${l}）：${x}` : `原文：${x}`),
  becomes: (n: string, k: string) => `变成「${n}」卦：${k}`,
  think: "想一想",
  thinkQ: (k: string) => `「${k}」：放在你那件心事上，它指的是什么？你现在能做的一小步是什么？`,
  thinkNoQ: (k: string) => `「${k}」：最近哪件事和这句话最像？你现在能做的一小步是什么？`,
  howTitle: "怎么看这一卦",
  how1: "本卦：起出的卦，六爻从下往上排。",
  how2: "变爻：标 ○ 的是老阳，标 × 的是老阴，它们会变成相反的爻。",
  how3: "之卦：变爻都变过之后得到的卦，有变爻才有。",
  how4: "重点：按朱熹《易学启蒙》的规则，从卦辞、爻辞里选出这次要读的句子。",
  how5: "白话是帮你读懂的参考，原文放在下面。点「全文」可以读整卦。",
  coinsHint: "心里想着问题，掷六次，每次三枚，从下往上成卦。",
  tossAll: "一次掷完",
  toss: (n: number) => `掷铜钱（第 ${n}/6 次）`,
  tossStart: "掷铜钱",
  tossed: (n: number, v: number) => `第 ${n} 爻：${valueName(v, "zh_hans")}`,
  yarrowHint: "大衍之数五十，其用四十有九。程序代你分蓍、挂一、揲四、归奇，十八变成卦。",
  yarrowCast: "揲蓍起卦",
  manualHint: "用自己的铜钱掷六次，每次数一数有几个正面（记 3），其余是背面（记 2）。从最下面一爻填起。",
  manualCast: "排卦",
  lineN: (p: number) => ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"][p - 1]!,
  heads: (n: number) => `${n} 个正面`,
  ruleBy: "选句规则（朱熹）：",
  judgment: "卦辞",
  noChange: "六爻皆不变",
  changingLines: (ps: number[]) => "变爻：" + ps.map((p) => ZH_LINE[p - 1]).join("、"),
  number: (n: number) => `第 ${n} 卦`,
  upperLower: (u: string, l: string) => `上${u}下${l}`,
  full: (name: string) => `《${name}》全文`,
  tuan: "彖曰", image: "象曰",
  asked: "问：",
  save: "保存卦图", post: "发一篇笔记",
  again: "再起一卦",
  againNote: "古人说「初筮告，再三渎」：同一件事，通常只问一次。换一个问题再起卦吧。",
  noBridge: "在小红书里打开才能保存图片和发笔记。",
  saved: "已保存到相册", saveFail: "没有保存成功，请再试一次",
  postFail: "没能打开发笔记页面，请再试一次",
  audit: (m: string) => `${m}起卦 · 系统安全随机数 · 本机完成`,
  auditManual: "按你自己掷的结果排卦 · 本机完成",
  mCoins: "三钱法", mYarrow: "大衍筮法",
  noteTitle: (h: string) => `今日读《易》：${h}卦`,
  cardFoot: "《周易》原文 · 取辞据朱熹《易学启蒙》 · 问卦 Wengua",
  reflect: "《周易》是中国最古老的经典之一，群经之首。这里按古人的方法起卦，是为了读原文、亲近传统文化，也借卦象想一想自己的事。",
  sources: "经文据通行本《周易》，以《四部丛刊》本王弼《周易注》逐字校对；英文为理雅各（James Legge）1882 年译本。随机数来自系统的安全随机源。",
};

const ZH_HANT: Strings = {
  ...ZH_HANS,
  title: "問卦",
  subtitle: "三枚銅錢問一卦",
  question: "帶着一件心事來讀（可不填）",
  placeholder: "比如：關於換工作，我應當明白什麼？",
  privacy: "問題只留在你的手機上，不上傳，不保存。",
  coins: "擲銅錢", yarrow: "蓍草", manual: "自己擲",
  coinsSub: "最常用", yarrowSub: "古法，一步完成", manualSub: "用手裏的銅錢",
  choose: "選一種起卦方式",
  step1: "想一件心事，寫下來也行", step2: "選一種起卦方式，得到六爻", step3: "看結果：先看白話，再讀原文",
  youGot: "你起到的是",
  saying: "這一卦在說",
  focus: "這次的重點",
  alsoRead: "也可以看",
  orig: "原文",
  becomes: (n: string, k: string) => `變成「${n}」卦：${k}`,
  think: "想一想",
  thinkQ: (k: string) => `「${k}」：放在你那件心事上，它指的是什麼？你現在能做的一小步是什麼？`,
  thinkNoQ: (k: string) => `「${k}」：最近哪件事和這句話最像？你現在能做的一小步是什麼？`,
  howTitle: "怎麼看這一卦",
  how1: "本卦：起出的卦，六爻從下往上排。",
  how2: "變爻：標 ○ 的是老陽，標 × 的是老陰，它們會變成相反的爻。",
  how3: "之卦：變爻都變過之後得到的卦，有變爻才有。",
  how4: "重點：按朱熹《易學啓蒙》的規則，從卦辭、爻辭裏選出這次要讀的句子。",
  how5: "白話是幫你讀懂的參考，原文放在下面。點「全文」可以讀整卦。",
  coinsHint: "心裏想着問題，擲六次，每次三枚，從下往上成卦。",
  tossAll: "一次擲完",
  toss: (n: number) => `擲銅錢（第 ${n}/6 次）`,
  tossStart: "擲銅錢",
  tossed: (n: number, v: number) => `第 ${n} 爻：${valueName(v, "zh_hant")}`,
  yarrowHint: "大衍之數五十，其用四十有九。程序代你分蓍、掛一、揲四、歸奇，十八變成卦。",
  manualHint: "用自己的銅錢擲六次，每次數一數有幾個正面（記 3），其餘是背面（記 2）。從最下面一爻填起。",
  lineN: (p: number) => ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"][p - 1]!,
  heads: (n: number) => `${n} 個正面`,
  ruleBy: "選句規則（朱熹）：",
  judgment: "卦辭",
  noChange: "六爻皆不變",
  changingLines: (ps: number[]) => "變爻：" + ps.map((p) => ZH_LINE[p - 1]).join("、"),
  full: (name: string) => `《${name}》全文`,
  asked: "問：",
  save: "保存卦圖", post: "發一篇筆記",
  again: "再起一卦",
  againNote: "古人說「初筮告，再三瀆」：同一件事，通常只問一次。換一個問題再起卦吧。",
  noBridge: "在小紅書裏打開才能保存圖片和發筆記。",
  saved: "已保存到相冊", saveFail: "沒有保存成功，請再試一次",
  postFail: "沒能打開發筆記頁面，請再試一次",
  audit: (m: string) => `${m}起卦 · 系統安全隨機數 · 本機完成`,
  auditManual: "按你自己擲的結果排卦 · 本機完成",
  mCoins: "三錢法", mYarrow: "大衍筮法",
  noteTitle: (h: string) => `今日讀《易》：${h}卦`,
  cardFoot: "《周易》原文 · 取辭據朱熹《易學啓蒙》 · 問卦 Wengua",
  reflect: "《周易》是中國最古老的經典之一，群經之首。這裏按古人的方法起卦，是為了讀原文、親近傳統文化，也借卦象想一想自己的事。",
  sources: "經文據通行本《周易》，以《四部叢刊》本王弼《周易注》逐字校對；英文為理雅各（James Legge）1882 年譯本。隨機數來自系統的安全隨機源。",
};

const EN: Strings = {
  title: "Wengua 问卦",
  subtitle: "Three coins, one hexagram",
  question: "Something on your mind (optional)",
  placeholder: "What should I understand about…",
  privacy: "Your question stays on your phone. Nothing is sent or stored.",
  coins: "Coins", yarrow: "Yarrow", manual: "My coins",
  coinsSub: "most common", yarrowSub: "the old way, one tap", manualSub: "coins in your hand",
  choose: "Choose how to cast",
  step1: "Think of something on your mind; write it down if you like", step2: "Choose how to cast and get six lines", step3: "Read the result: plain words first, then the original",
  youGot: "You cast",
  gua: (n: string) => n,
  saying: "What this hexagram says",
  focus: "The line to focus on",
  alsoRead: "also read",
  orig: "Original",
  origOf: (l: string, x: string) => (l ? `Original (${l}): ${x}` : `Original: ${x}`),
  becomes: (n: string, k: string) => (k ? `Turns into ${n}: ${k}` : `Turns into ${n}`),
  think: "Think it over",
  thinkQ: (k: string) => `${k ? `"${k}": ` : ""}What does it point to in what is on your mind? What is one small step you can take now?`,
  thinkNoQ: (k: string) => `${k ? `"${k}": ` : ""}What in your life is most like this right now? What is one small step you can take?`,
  howTitle: "How to read this",
  how1: "Primary hexagram: what you cast, lines built from the bottom up.",
  how2: "Changing lines: ○ is old yang, × is old yin; each turns into its opposite.",
  how3: "Relating hexagram: what you get once the changing lines have changed. Only when some lines change.",
  how4: "The focus: chosen from the judgment and line texts by Zhu Xi's rule.",
  how5: "The plain words help you read; the original is right below. Open 'Full text' for the whole hexagram.",
  coinsHint: "Hold your question in mind. Six tosses of three coins build the hexagram from the bottom up.",
  tossAll: "Toss all six at once",
  toss: (n: number) => `Toss the coins (${n} of 6)`,
  tossStart: "Toss the coins",
  tossed: (n: number, v: number) => `Line ${n}: ${valueName(v, "en")}`,
  yarrowHint: "Forty-nine stalks, divided, counted off by fours, eighteen times: the app does the yarrow-stalk method for you.",
  yarrowCast: "Cast with yarrow",
  manualHint: "Toss your own three coins six times. Count the heads (3 each); the rest are tails (2 each). Start from the bottom line.",
  manualCast: "Show the hexagram",
  lineN: (p: number) => `Line ${p}${p === 1 ? " (bottom)" : p === 6 ? " (top)" : ""}`,
  heads: (n: number) => `${n} heads`,
  ruleBy: "Zhu Xi's rule: ",
  judgment: "Judgment",
  noChange: "No changing lines",
  changingLines: (ps: number[]) => "Changing lines: " + ps.join(", "),
  number: (n: number) => `Hexagram ${n}`,
  upperLower: (u: string, l: string) => `${u} over ${l}`,
  full: (name: string) => `Full text of ${name}`,
  tuan: "Tuan 彖", image: "Image 象",
  asked: "Question: ",
  save: "Save image", post: "Post a note",
  again: "Cast again",
  againNote: "Tradition says not to ask the same question twice (初筮告，再三瀆). Try a new question.",
  noBridge: "Open this in Xiaohongshu to save the image or post a note.",
  saved: "Saved to your photos", saveFail: "Couldn't save. Please try again.",
  postFail: "Couldn't open the note editor. Please try again.",
  audit: (m: string) => `Cast with ${m} · secure random numbers · on this device`,
  auditManual: "From your own cast · on this device",
  mCoins: "three coins", mYarrow: "yarrow stalks",
  noteTitle: (h: string) => `Reading the I Ching: ${h}`,
  cardFoot: "I Ching original text · Legge 1882 · Wengua 问卦",
  reflect: "The Zhouyi is one of the oldest Chinese classics. Casting a hexagram the traditional way is a way into the original text, Chinese culture, and your own thoughts.",
  sources: "The received text of the Zhouyi, checked character by character against the Sibu Congkan edition of Wang Bi's commentary. English: James Legge, 1882. Random numbers come from the system's secure generator.",
};

const ZH_LINE = ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"];

const STRINGS: Record<Script, Strings> = { zh_hans: ZH_HANS, zh_hant: ZH_HANT, en: EN };

function valueName(v: number, s: Script): string {
  const zh: Record<number, [string, string]> = {
    6: ["老阴 ⚋ 变", "老陰 ⚋ 變"], 7: ["少阳 ⚊", "少陽 ⚊"], 8: ["少阴 ⚋", "少陰 ⚋"], 9: ["老阳 ⚊ 变", "老陽 ⚊ 變"],
  };
  const en: Record<number, string> = { 6: "old yin, changing", 7: "young yang", 8: "young yin", 9: "old yang, changing" };
  if (s === "en") return en[v]!;
  return zh[v]![s === "zh_hant" ? 1 : 0];
}

// ---------------------------------------------------------------- state

const state = {
  script: "zh_hans" as Script,
  method: "coins" as Method,
  pending: null as null | { values: number[]; record: CoinLine[] },
  shown: 0,
  reading: null as Reading | null,
  readings: 0,
};

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const t = (key: string, ...a: any[]): string => {
  const v = STRINGS[state.script][key];
  return typeof v === "function" ? v(...a) : (v as string);
};
const zh = (): "zh_hans" | "zh_hant" => (state.script === "zh_hans" ? "zh_hans" : "zh_hant");

function el(tag: string, cls?: string, text?: string): HTMLElement {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function clear(e: HTMLElement) {
  while (e.firstChild) e.removeChild(e.firstChild);
}

// ---------------------------------------------------------------- bridge

interface MiniTool { [k: string]: any }
function api(name: string): ((o?: any) => Promise<any>) | null {
  const w = window as any;
  const m: MiniTool | undefined = w.xhs && w.xhs.miniTool;
  if (!m || typeof m[name] !== "function") return null;
  return (o?: any) =>
    new Promise((resolve, reject) => {
      try {
        const r = m[name]({ ...(o || {}), success: resolve, fail: reject });
        if (r && typeof r.then === "function") r.then(resolve, reject);
      } catch (e) {
        reject(e);
      }
    });
}

function vibrate() {
  const v = api("vibrateShort");
  if (v) v({ type: "light" }).catch(() => undefined);
}

function toast(msg: string) {
  const box = $("toast");
  box.textContent = msg;
  box.hidden = false;
  window.setTimeout(() => (box.hidden = true), 2200);
}

/** Keep content clear of the status bar and the container's buttons. */
function safeArea() {
  const info = api("getWindowInfo");
  if (!info) return;
  info()
    .then((r: any) => {
      let top = (r && r.safeArea && r.safeArea.top) || r.statusBarHeight || 0;
      const cap = r && r.menuButtons && r.menuButtons.capsule;
      if (cap && cap.bottom) top = Math.max(top, cap.bottom);
      else if (r && r.menuButtons) {
        for (const k of ["back", "me", "share"]) {
          const b = r.menuButtons[k];
          if (b && b.bottom) top = Math.max(top, b.bottom);
        }
      }
      // The container told us where content may start: use it instead of the CSS safe-area fallback.
      if (top > 0) $("app").style.paddingTop = top + 8 + "px";
    })
    .catch(() => undefined);
}

// ---------------------------------------------------------------- drawing

/** Six lines, drawn top to bottom. `values` run bottom to top; missing lines are left empty. */
function drawHex(box: HTMLElement, bits: string, values?: number[], filled = 6) {
  clear(box);
  for (let i = 5; i >= 0; i--) {
    const row = el("div", "line");
    if (i >= filled) row.className += " empty";
    else {
      const yang = bits[i] === "1";
      row.className += yang ? " yang" : " yin";
      row.appendChild(el("span", "bar"));
      if (!yang) row.appendChild(el("span", "bar"));
      const v = values ? values[i] : 0;
      if (v === 6 || v === 9) {
        row.className += " moving";
        row.appendChild(el("span", "mk", v === 9 ? "○" : "×"));
      }
    }
    box.appendChild(row);
  }
}

const bitsOf = (values: number[]) => values.map((v) => (v === 7 || v === 9 ? "1" : "0")).join("");

function hexName(h: HexagramSummary): string {
  return state.script === "en" ? `${h.name.zh_hant} ${h.name.en}` : h.name[zh()];
}

function caption(box: HTMLElement, h: HexagramSummary) {
  clear(box);
  const u = trigram(h.trigrams.upper), l = trigram(h.trigrams.lower);
  box.appendChild(el("span", "num", t("number", h.number)));
  box.appendChild(el("strong", "name", state.script === "en" ? h.name.zh_hant : h.name[zh()]));
  const sub = state.script === "en"
    ? `${h.name.pinyin} · ${h.name.en}`
    : t("upperLower", u.name[zh()], l.name[zh()]);
  box.appendChild(el("span", "sub", sub));
}

function textBlock(text: Text, cls = "zh"): HTMLElement {
  const wrap = el("div", "tx");
  wrap.appendChild(el("p", cls, state.script === "en" ? text.zh_hant : text[zh()]));
  if (state.script === "en" && text.en_legge) {
    wrap.appendChild(el("p", "en", text.en_legge));
    wrap.appendChild(el("p", "credit", "James Legge, 1882"));
  }
  return wrap;
}

function selectedLabel(s: SelectedText): string {
  const h = hexagram(s.hexagram);
  const name = state.script === "en" ? h.name.zh_hant : h.name[zh()];
  if (s.kind === "judgment") return `${name} · ${t("judgment")}`;
  return `${name} · ${s.label ? (state.script === "en" ? s.label.zh_hant : s.label[zh()]) : ""}`;
}

function fullText(box: HTMLDetailsElement, h: Hexagram) {
  (box.querySelector("summary") as HTMLElement).textContent = t("full", state.script === "en" ? h.name.zh_hant : h.name[zh()]);
  const body = box.querySelector("div") as HTMLElement;
  clear(body);
  const add = (label: string, text: Text) => {
    body.appendChild(el("h3", "", label));
    body.appendChild(textBlock(text));
  };
  add(t("judgment"), h.judgment);
  add(t("tuan"), h.tuan);
  add(t("image"), h.image);
  for (const ln of h.lines) add(state.script === "en" ? ln.label.zh_hant : ln.label[zh()], ln.text);
  if (h.use_line) add(state.script === "en" ? h.use_line.label.zh_hant : h.use_line.label[zh()], h.use_line.text);
}

// ---------------------------------------------------------------- render

function renderStatic() {
  document.documentElement.lang = state.script === "zh_hans" ? "zh-Hans" : state.script === "zh_hant" ? "zh-Hant" : "en";
  document.querySelectorAll<HTMLElement>("[data-t]").forEach((e) => (e.textContent = t(e.dataset.t!)));
  ($("question") as HTMLTextAreaElement).placeholder = t("placeholder");
  document.querySelectorAll<HTMLElement>("[data-script]").forEach((b) => b.classList.toggle("on", b.dataset.script === state.script));
  renderManual();
  renderCoins();
  if (state.reading) renderReading();
}

function renderCoins() {
  const n = state.pending ? state.shown : 0;
  $("toss").textContent = n === 0 ? t("tossStart") : t("toss", n + 1);
  $("tossAll").hidden = false;
  const values = state.pending ? state.pending.values : [];
  drawHex($("building"), bitsOf(values.concat([8, 8, 8, 8, 8, 8]).slice(0, 6)), values, n);
  $("tossInfo").textContent = n > 0 && state.pending ? t("tossed", n, state.pending.values[n - 1]) : "";
}

function renderManual() {
  const box = $("manualRows");
  const keep: string[] = [];
  box.querySelectorAll("select").forEach((s) => keep.push((s as HTMLSelectElement).value));
  clear(box);
  // Top row first, so the form looks like the hexagram.
  for (let p = 6; p >= 1; p--) {
    const row = el("label", "mrow");
    row.appendChild(el("span", "mlabel", t("lineN", p)));
    const sel = document.createElement("select");
    sel.dataset.pos = String(p);
    for (const heads of [3, 2, 1, 0]) {
      const v = heads * 3 + (3 - heads) * 2;
      const o = document.createElement("option");
      o.value = String(v);
      o.textContent = `${t("heads", heads)} · ${valueName(v, state.script)}`;
      sel.appendChild(o);
    }
    sel.value = keep[6 - p] || "8";
    row.appendChild(sel);
    box.appendChild(row);
  }
}

/** Plain words for a hexagram: [key phrase, short note]. */
function plainHex(n: number): [string, string] {
  const p = plainOf(n);
  if (state.script === "en") {
    // Skip a key phrase that only repeats the English name.
    const same = p.en[0].toLowerCase() === hexagram(n).name.en.toLowerCase();
    return [same ? "" : p.en[0], p.en[1]];
  }
  const i = state.script === "zh_hant" ? 1 : 0;
  return [p.key[i], p.plain[i]];
}

/** Plain words for a selected line: our own note in Chinese, Legge in English. */
function plainLine(s: SelectedText): string {
  if (state.script === "en") return s.text.en_legge || "";
  const p = plainOf(s.hexagram);
  const ln = s.kind === "use" ? p.lines[6] : p.lines[(s.position || 1) - 1];
  return ln ? ln[state.script === "zh_hant" ? 1 : 0] : "";
}

const zhText = (x: Text) => (state.script === "en" ? x.zh_hant : x[zh()]);

/** Line texts first, the leading one before the rest. */
function focusTexts(r: Reading): SelectedText[] {
  const lead = (x: SelectedText) => Number(x.role === "principal" || x.role === "zhen");
  return r.selection.texts.filter((x) => x.kind !== "judgment").sort((a, b) => lead(b) - lead(a));
}

function renderReading() {
  const r = state.reading!;
  $("result").hidden = false;
  $("steps").hidden = true;
  const q = r.question;
  $("asked").hidden = !q;
  $("asked").textContent = q ? t("asked") + q : "";

  const [key, plain] = plainHex(r.primary.number);
  $("guaName").textContent = t("gua", hexName(r.primary));
  $("guaKey").textContent = key;
  $("guaKey").hidden = !key;

  drawHex($("primaryHex"), r.primary.binary, r.values);
  caption($("primaryName"), r.primary);
  const rel = r.relating;
  $("relatingFig").hidden = !rel;
  $("arrow").hidden = !rel;
  if (rel) {
    drawHex($("relatingHex"), rel.binary);
    caption($("relatingName"), rel);
  }
  $("changing").textContent = r.changing_lines.length ? t("changingLines", r.changing_lines) : t("noChange");

  $("guaPlain").textContent = plain;
  $("guaOrig").textContent = t("origOf", "", zhText(hexagram(r.primary.number).judgment));

  const focus = focusTexts(r);
  $("focusBlock").hidden = focus.length === 0;
  const texts = $("texts");
  clear(texts);
  focus.forEach((s, i) => {
    const item = el("article", "sel" + (i === 0 ? " principal" : ""));
    if (i > 0) item.appendChild(el("p", "also", t("alsoRead")));
    item.appendChild(el("p", "plain" + (i === 0 ? " big" : ""), plainLine(s)));
    item.appendChild(el("p", "orig", t("origOf", selectedLabel(s), zhText(s.text))));
    texts.appendChild(item);
  });

  $("relBlock").hidden = !rel;
  if (rel) {
    const [rk, rp] = plainHex(rel.number);
    $("relTitle").textContent = t("becomes", hexName(rel), rk);
    $("relPlain").textContent = rp;
    $("relOrig").textContent = t("origOf", "", zhText(hexagram(rel.number).judgment));
  }

  $("thinkText").textContent = q ? t("thinkQ", key) : t("thinkNoQ", key);
  $("result").classList.toggle("latin", state.script === "en");

  const ex = r.selection.explanation;
  $("rule").textContent = t("ruleBy") + (state.script === "en" ? ex.en : ex[zh()]);

  fullText($("fullPrimary") as HTMLDetailsElement, hexagram(r.primary.number));
  $("fullRelating").hidden = !rel;
  if (rel) fullText($("fullRelating") as HTMLDetailsElement, hexagram(rel.number));

  const hasBridge = !!api("saveImageToPhotosAlbum") || !!api("postNote");
  $("saveImg").hidden = !api("saveImageToPhotosAlbum");
  $("postNote").hidden = !api("postNote");
  $("bridgeNote").hidden = hasBridge;
  $("bridgeNote").textContent = t("noBridge");

  $("audit").textContent = r.method === "manual" ? t("auditManual")
    : t("audit", r.method === "yarrow" ? t("mYarrow") : t("mCoins"));
}

// ---------------------------------------------------------------- casting

function question(): string | null {
  const q = ($("question") as HTMLTextAreaElement).value.trim();
  return q || null;
}

function finish(values: number[], method: Reading["method"], record: any[], rng: "secure" | "none") {
  state.reading = buildReading(values, {
    method, record, rng, question: question(),
    locale: state.script === "en" ? "en" : state.script === "zh_hant" ? "zh-Hant" : "zh-Hans",
  });
  state.readings++;
  state.pending = null;
  state.shown = 0;
  $("ask").hidden = true;
  $("againNote").hidden = true;
  renderReading();
  window.scrollTo(0, 0);
}

function startCoins() {
  const { values, record } = castCoins(new SecureRng());
  state.pending = { values, record: record as CoinLine[] };
  state.shown = 0;
}

function showCoins(line: CoinLine) {
  const coins = document.querySelectorAll<HTMLElement>(".coin");
  coins.forEach((c, i) => {
    c.classList.remove("heads", "tails", "flip");
    void c.offsetWidth; // restart the animation
    c.classList.add("flip", line.coins[i] === 3 ? "heads" : "tails");
  });
}

function toss() {
  if (!state.pending) startCoins();
  const p = state.pending!;
  showCoins(p.record[state.shown]!);
  state.shown++;
  vibrate();
  renderCoins();
  if (state.shown === 6) {
    const values = p.values.slice(), record = p.record.slice();
    $("toss").setAttribute("disabled", "");
    window.setTimeout(() => {
      $("toss").removeAttribute("disabled");
      finish(values, "coins", record, "secure");
    }, 700);
  }
}

function tossAll() {
  if (!state.pending) startCoins();
  const p = state.pending!;
  showCoins(p.record[5]!);
  vibrate();
  finish(p.values.slice(), "coins", p.record.slice(), "secure");
}

function yarrow() {
  const { values, record } = castYarrow(new SecureRng());
  vibrate();
  finish(values, "yarrow", record, "secure");
}

function manual() {
  const lines: number[] = [];
  for (let p = 1; p <= 6; p++) {
    const s = document.querySelector<HTMLSelectElement>(`select[data-pos="${p}"]`)!;
    lines.push(Number(s.value));
  }
  const { values, record } = parseManual(lines);
  finish(values, "manual", record, "none");
}

function again() {
  $("result").hidden = true;
  $("ask").hidden = false;
  $("steps").hidden = false;
  state.reading = null;
  ($("question") as HTMLTextAreaElement).value = "";
  renderCoins();
  if (state.readings >= 1) {
    $("againNote").hidden = false;
    $("againNote").textContent = t("againNote");
  }
  window.scrollTo(0, 0);
}

function setMethod(m: Method) {
  state.method = m;
  document.querySelectorAll<HTMLElement>("[data-method]").forEach((b) => b.classList.toggle("on", b.dataset.method === m));
  document.querySelectorAll<HTMLElement>("[data-pane]").forEach((p) => (p.hidden = p.dataset.pane !== m));
}

// ---------------------------------------------------------------- image and note

const SERIF = '"Songti SC","STSong","Noto Serif CJK SC","Source Han Serif SC","Noto Serif SC",serif';
const SANS = '-apple-system,"PingFang SC","Noto Sans CJK SC","Microsoft YaHei",sans-serif';

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const out: string[] = [];
  const latin = state.script === "en";
  const tokens = latin ? text.split(/(\s+)/) : Array.from(text);
  let line = "";
  for (const tok of tokens) {
    const next = line + tok;
    if (ctx.measureText(next).width > width && line) {
      out.push(line.trim());
      line = tok.trim() ? tok : "";
    } else line = next;
  }
  if (line.trim()) out.push(line.trim());
  return out;
}

function card(): string {
  const r = state.reading!;
  const c = $("canvas") as HTMLCanvasElement;
  const ctx = c.getContext("2d")!;
  const W = c.width, H = c.height;
  const ink = "#2b2118", red = "#b8432f", paper = "#f7f0e3";
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = red;
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  ctx.fillStyle = red;
  ctx.font = `600 40px ${SANS}`;
  ctx.textAlign = "center";
  ctx.fillText(state.script === "en" ? "Wengua 问卦" : t("title"), W / 2, 140);

  // Hexagrams.
  const drawBig = (x: number, y: number, w: number, bits: string, values?: number[]) => {
    const h = 34, gap = 30;
    for (let i = 5; i >= 0; i--) {
      const yy = y + (5 - i) * (h + gap);
      ctx.fillStyle = ink;
      if (bits[i] === "1") ctx.fillRect(x, yy, w, h);
      else {
        ctx.fillRect(x, yy, w * 0.42, h);
        ctx.fillRect(x + w * 0.58, yy, w * 0.42, h);
      }
      const v = values ? values[i] : 0;
      if (v === 6 || v === 9) {
        ctx.fillStyle = red;
        ctx.font = `600 40px ${SANS}`;
        ctx.textAlign = "left";
        ctx.fillText(v === 9 ? "○" : "×", x + w + 18, yy + h - 2);
      }
    }
  };
  const rel = r.relating;
  const top = 200;
  if (rel) {
    drawBig(170, top, 260, r.primary.binary, r.values);
    ctx.fillStyle = red;
    ctx.font = `48px ${SANS}`;
    ctx.textAlign = "center";
    ctx.fillText("→", W / 2, top + 190);
    drawBig(W - 170 - 260, top, 260, rel.binary);
  } else {
    drawBig(W / 2 - 170, top, 340, r.primary.binary, r.values);
  }

  // Names.
  ctx.textAlign = "center";
  ctx.fillStyle = ink;
  const nameY = top + 6 * 64 + 90;
  const nm = (h: HexagramSummary) => (state.script === "en" ? h.name.zh_hant : h.name[zh()]);
  if (rel) {
    ctx.font = `600 64px ${SERIF}`;
    ctx.fillText(nm(r.primary), 300, nameY);
    ctx.fillText(nm(rel), W - 300, nameY);
    ctx.font = `30px ${SANS}`;
    ctx.fillStyle = "#7a6a58";
    ctx.fillText(t("number", r.primary.number), 300, nameY + 50);
    ctx.fillText(t("number", rel.number), W - 300, nameY + 50);
  } else {
    ctx.font = `600 80px ${SERIF}`;
    ctx.fillText(nm(r.primary), W / 2, nameY);
    ctx.font = `30px ${SANS}`;
    ctx.fillStyle = "#7a6a58";
    ctx.fillText(t("number", r.primary.number), W / 2, nameY + 50);
  }

  // The key phrase, then the focus line (or the judgment) with its plain words.
  let y = nameY + 150;
  ctx.fillStyle = red;
  ctx.font = `600 44px ${state.script === "en" ? SANS : SERIF}`;
  for (const ln of wrap(ctx, plainHex(r.primary.number)[0] || r.primary.name.en, W - 220).slice(0, 2)) {
    ctx.fillText(ln, W / 2, y);
    y += 60;
  }
  y += 40;
  const focus = focusTexts(r)[0];
  const label = focus ? selectedLabel(focus) : `${nm(r.primary)} · ${t("judgment")}`;
  const orig = focus ? zhText(focus.text) : zhText(hexagram(r.primary.number).judgment);
  const gloss = focus ? plainLine(focus) : plainHex(r.primary.number)[1];
  ctx.fillStyle = "#7a6a58";
  ctx.font = `30px ${SANS}`;
  ctx.fillText(label, W / 2, y);
  y += 64;
  ctx.fillStyle = ink;
  ctx.font = `44px ${SERIF}`;
  for (const ln of wrap(ctx, orig, W - 260).slice(0, 3)) {
    ctx.fillText(ln, W / 2, y);
    y += 62;
  }
  y += 14;
  ctx.fillStyle = "#5a4a3a";
  ctx.font = state.script === "en" ? `italic 30px Georgia,serif` : `32px ${SANS}`;
  for (const ln of wrap(ctx, gloss, W - 260)) {
    if (y > H - 150) break;
    ctx.fillText(ln, W / 2, y);
    y += 48;
  }

  ctx.fillStyle = "#9a8a78";
  ctx.font = `26px ${SANS}`;
  ctx.fillText(t("cardFoot"), W / 2, H - 90);
  return c.toDataURL("image/png");
}

function noteBody(): string {
  const r = state.reading!;
  const s = state.script;
  const lines: string[] = [];
  const name = (h: HexagramSummary) => `${t("number", h.number)} ${s === "en" ? `${h.name.zh_hant} ${h.name.en}` : h.name[zh()]}`;
  const [key, plain] = plainHex(r.primary.number);
  lines.push(name(r.primary) + (r.relating ? ` → ${name(r.relating)}` : ""));
  if (key) lines.push(key);
  lines.push(r.changing_lines.length ? t("changingLines", r.changing_lines) : t("noChange"));
  lines.push("");
  lines.push(plain);
  lines.push(t("origOf", "", zhText(hexagram(r.primary.number).judgment)));
  for (const x of focusTexts(r)) {
    lines.push("");
    lines.push(`【${selectedLabel(x)}】${zhText(x.text)}`);
    if (s === "en") lines.push(`${x.text.en_legge || ""} (Legge)`);
    else lines.push(plainLine(x));
  }
  lines.push("");
  lines.push(s === "en" ? "#IChing #周易 #易经 #中国传统文化" : "#周易 #易经 #传统文化 #国学经典");
  return lines.join("\n").slice(0, 1000);
}

/** The card as a temp file when the container offers one (recommended for large images), else a data URI. */
function cardFile(): Promise<string> {
  const data = card();
  const write = api("writeTempFile");
  if (!write) return Promise.resolve(data);
  return write({ data }).then((r: any) => (r && r.filePath) || data, () => data);
}

function saveImage() {
  const save = api("saveImageToPhotosAlbum");
  if (!save) return toast(t("noBridge"));
  cardFile()
    .then((filePath) => save({ filePath }))
    .then(() => toast(t("saved")), () => toast(t("saveFail")));
}

function postNote() {
  const post = api("postNote");
  if (!post) return toast(t("noBridge"));
  const r = state.reading!;
  const title = t("noteTitle", hexName(r.primary)).slice(0, 20);
  cardFile()
    .then((url) => post({
      title,
      content: noteBody(),
      pageType: "photo_publish",
      mediaInfo: { image_resources: [{ url }] },
    }))
    .catch(() => toast(t("postFail")));
}

// ---------------------------------------------------------------- start

function init() {
  drawHex($("mark"), "001000"); // 謙, the Wengua icon
  document.querySelectorAll<HTMLElement>("[data-script]").forEach((b) =>
    b.addEventListener("click", () => {
      state.script = b.dataset.script as Script;
      renderStatic();
    }));
  document.querySelectorAll<HTMLElement>("[data-method]").forEach((b) =>
    b.addEventListener("click", () => setMethod(b.dataset.method as Method)));
  $("toss").addEventListener("click", toss);
  $("tossAll").addEventListener("click", tossAll);
  $("yarrowCast").addEventListener("click", yarrow);
  $("manualCast").addEventListener("click", manual);
  $("again").addEventListener("click", again);
  $("saveImg").addEventListener("click", saveImage);
  $("postNote").addEventListener("click", postNote);
  safeArea();
  renderStatic();
  // Ready: open the actions that need JS.
  ["toss", "tossAll", "yarrowCast", "manualCast"].forEach((id) => $(id).removeAttribute("disabled"));
  $("startup").hidden = true;
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
