// Shared building blocks: DOM helper, look, rule text, page viewer.
import { splitMatches } from "./data.js";
import { getFile } from "./store.js";
import { openPdf } from "./pdf.js";

export const $ = id => document.getElementById(id);
export const THEME = { name: "Kill Team Search", bg: "#15171a", panel: "#212529", text: "#dcd5c3", accent: "#e0a326" };
export const look = { theme: THEME };

// Text is always set as text, never as HTML.
export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.flat(9).filter(c => c !== null && c !== undefined && c !== false));
  return node;
}
export function applyTheme(theme) {
  look.theme = { ...THEME, ...theme };
  for (const key of ["bg", "panel", "text", "accent"]) document.documentElement.style.setProperty(`--${key}`, look.theme[key]);
  document.querySelector("meta[name=theme-color]").content = look.theme.bg;
  $("siteName").textContent = document.title = look.theme.name;
}
export const highlight = (text, query) => splitMatches(text, query || "").map((part, i) => i % 2 ? el("mark", { textContent: part }) : part);

// --- Rule text with links to the core rules ---
let terms = new Map(), termPattern = null, openTerm = () => {};
export function setTerms(records, onOpen) {
  openTerm = onOpen; terms = new Map();
  const actions = ["Reposition", "Dash", "Fall Back", "Charge", "Shoot", "Fight"], phrases = ["Counteract", "Control Range", "Valid Target"];
  for (const r of records) {
    if (r.category === "Weapon rules" || actions.includes(r.title) && r.category === "Core rules") terms.set(r.title, r);
    if (phrases.includes(r.title) && r.category === "Core rules") terms.set(r.title.toLowerCase(), r);
  }
  const names = [...terms.keys()].sort((a, b) => b.length - a.length);
  // Not when the word is part of a name, such as "Heavy Gunner" or "Seek & Destroy".
  termPattern = names.length ? new RegExp(`(?<![\\p{L}-])(${names.join("|")})(?![\\p{L}-]| [\\p{Lu}&]| bolter| weapon with)`, "gu") : null;
}
const termButton = (label, record) => el("button", { type: "button", className: "term", textContent: label, title: `Show ${record.title} in the rules`, onclick: e => { e.preventDefault(); openTerm(record); } });
export function linked(text, query) {
  if (!termPattern || query) return highlight(text, query);
  return text.split(termPattern).map((part, i) => i % 2 ? termButton(part, terms.get(part)) : part);
}
// "Lethal 5+" or "Piercing Crits 1" in a weapon table.
function weaponRule(text, query) {
  const record = terms.get(text.match(/^[A-Z][a-z]+/)?.[0]);
  return record ? termButton(text, record) : highlight(text, query);
}
export function ruleText(text, query) {
  return el("div", { className: "text" }, text.split("\n").filter(Boolean).map(line => {
    if (/^[^a-z]{3,50} \d+AP$/.test(line)) return el("h4", {}, highlight(line, query));
    const bullet = /^ *[•○]/.test(line), body = line.replace(/^ *[•○] ?/, ""), lead = !bullet && body.match(/^(\*?[\p{L}¹²³][^:.]{1,42}:) (.+)$/u);
    return el("p", { className: bullet ? (/^ *○/.test(line) ? "bullet inner" : "bullet") : "" }, lead ? [el("strong", {}, highlight(lead[1], query)), " ", linked(lead[2], query)] : linked(body, query));
  }));
}

// --- Operative cards ---
const WEAPON = /^(.+): Atk (\d+), Hit ([^,]*), Dmg ([^,]*)(?:, (.*))?$/;
export function readOperative(text = "") {
  const out = { stats: [], weapons: [], rules: [], keywords: "" };
  for (const line of text.split("\n")) {
    const w = line.match(WEAPON);
    if (/^APL \d/.test(line) && !out.stats.length) out.stats = line.split(" · ").map(s => { const i = s.lastIndexOf(" "); return [s.slice(0, i), s.slice(i + 1)]; });
    else if (w) out.weapons.push({ name: w[1], base: w[1].replace(/\s*\([^)]*\)$/, ""), atk: w[2], hit: w[3], dmg: w[4], rules: w[5] ? w[5].split(/, (?=[A-Z])/) : [] });
    else if (line.startsWith("Keywords: ")) out.keywords = line.slice(10).replace(/ ,/g, ",");
    else if (line) out.rules.push(line);
  }
  return out;
}
export const statLine = stats => el("dl", { className: "stats" }, stats.map(([name, value]) => el("div", {}, el("dt", { textContent: name }), el("dd", { textContent: value }))));
export function operativeBody(text, { off = [], query } = {}) {
  const card = readOperative(text), weapons = card.weapons.filter(w => !off.includes(w.base));
  return [
    weapons.length > 0 && el("table", { className: "weapons" }, el("thead", {}, el("tr", {}, ["Weapon", "Atk", "Hit", "Dmg"].map(t => el("th", { textContent: t, scope: "col" })))),
      el("tbody", {}, weapons.map(w => el("tr", {}, el("th", { scope: "row" }, highlight(w.name, query), w.rules.length > 0 && el("div", { className: "wr" }, w.rules.map((r, i) => [i ? ", " : "", weaponRule(r, query)]))),
        [w.atk, w.hit, w.dmg].map(v => el("td", { textContent: v })))))),
    card.rules.length > 0 && ruleText(card.rules.join("\n"), query),
    card.keywords && el("p", { className: "keywords" }, highlight(card.keywords, query)),
  ];
}

// --- Pages and card pictures ---
const viewer = { pdf: null, page: 1, task: null };
async function drawPage(n) {
  viewer.task?.cancel();
  const page = await viewer.pdf.getPage(n), canvas = $("page"), viewport = page.getViewport({ scale: 2 });
  canvas.width = viewport.width; canvas.height = viewport.height; viewer.page = n;
  $("pageNumber").textContent = `Page ${n} of ${viewer.pdf.numPages}`;
  $("prev").disabled = n <= 1; $("next").disabled = n >= viewer.pdf.numPages;
  viewer.task = page.render({ canvasContext: canvas.getContext("2d"), viewport });
  try { await viewer.task.promise; } catch (error) { if (error.name !== "RenderingCancelledException") throw error; }
}
export async function showPage(id, n) {
  try { viewer.pdf = await openPdf(await getFile(id)); $("viewer").showModal(); await drawPage(n); }
  catch (error) { console.warn(error); $("viewer").close(); alert("The page could not be opened. Add the rulebook again."); }
}
$("viewer").onclose = () => { viewer.pdf?.destroy(); viewer.pdf = null; };
$("closeViewer").onclick = () => $("viewer").close();
$("prev").onclick = () => drawPage(viewer.page - 1);
$("next").onclick = () => drawPage(viewer.page + 1);

export const pageButton = r => r.local && el("button", { type: "button", className: "plain", textContent: `Open page ${r.page}`, onclick: () => showPage(r.docId, r.page) });

// Draws the card itself from the PDF on this device. Press it to see it larger.
function enlarge(canvas) {
  const big = el("canvas", { width: canvas.width, height: canvas.height, role: "img", ariaLabel: canvas.ariaLabel }); big.getContext("2d").drawImage(canvas, 0, 0);
  const box = el("dialog", { className: "zoom", ariaLabel: canvas.ariaLabel, onclick: () => box.close(), onclose: () => box.remove() }, el("button", { type: "button", textContent: "Close" }), big);
  document.body.append(box); box.showModal();
}
export function cardPictures(record) {
  const box = el("div", { className: "pictures" });
  (async () => {
    const pdf = await openPdf(await getFile(record.docId));
    try {
      for (const { page: n, box: [x0, y0, x1, y1] } of record.areas) {
        const page = await pdf.getPage(n), scale = 3, viewport = page.getViewport({ scale }), height = page.view[3];
        const canvas = el("canvas", { width: (x1 - x0) * scale, height: (y1 - y0) * scale, role: "img", ariaLabel: `${record.docName}: ${record.title}` });
        await page.render({ canvasContext: canvas.getContext("2d"), viewport, transform: [1, 0, 0, 1, -x0 * scale, -(height - y1) * scale] }).promise;
        box.append(el("button", { type: "button", className: "picture", title: "Show larger", onclick: () => enlarge(canvas) }, canvas));
      }
    } finally { await pdf.destroy(); }
  })().catch(error => { console.warn(error); box.replaceChildren(ruleText(record.text || "")); });
  return box;
}
// The same picture is kept while the card is open, so it is not drawn again on every change.
const drawn = new WeakMap();
export function keptPictures(record) {
  if (!drawn.has(record.areas)) drawn.set(record.areas, cardPictures(record));
  return drawn.get(record.areas);
}
export const recordBody = (r, query) => r.category === "Operatives" && r.text ? [statLine(readOperative(r.text).stats), operativeBody(r.text, { query })]
  : r.areas && r.local ? cardPictures(r) : r.text ? ruleText(r.text, query) : null;
