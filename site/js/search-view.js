// "Search all": every team and document at once.
import { inName, search, snippet } from "./data.js";
import { docLabel, library } from "./library.js";
import { $, el, highlight, pageButton, recordBody, ruleText } from "./ui.js";

export const ORDER = ["Team selection", "Operatives", "Abilities", "Actions", "Faction rules", "Strategy ploys", "Firefight ploys", "Faction equipment",
  "Universal equipment", "Markers and tokens", "Core rules", "Weapon rules", "Tournament", "Updates and errata"];
export const byOrder = (a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99);
const PAGE_SIZE = 40;
let category = "", shown = PAGE_SIZE;

export const whereText = r => [r.of, r.docName && r.docName !== r.of ? r.docName : null, r.docType && r.docType !== "Team rules" ? r.docType : null, r.page && `p. ${r.page}`].filter(Boolean).join(" · ");

export function resultCard(r, query) {
  const card = el("article", {}, el("p", { className: "tag", textContent: r.category }), el("h3", {}, highlight(r.title, query)), el("p", { className: "where", textContent: whereText(r) }));
  const full = () => recordBody(r, query);
  if (r.text && (r.category === "Operatives" || r.areas || r.text.length <= 420)) card.append(...[full()].flat().filter(Boolean));
  else if (r.text) {
    // When the name itself matches, the text is shown from the start.
    const byName = inName(r, query);
    const short = ruleText(snippet(r.text, byName ? "" : query), query);
    card.append(short, el("button", { className: "plain", textContent: "Show all", onclick: e => { short.replaceWith(...[full()].flat().filter(Boolean)); e.target.remove(); } }));
  }
  const open = pageButton(r); if (open) card.append(open);
  return card;
}

export function render() {
  const query = $("q").value.trim(), doc = $("doc").value, inScope = search(library.records, { query, doc }), counts = new Map();
  for (const r of query || doc ? inScope : library.records) if (query || doc || !r.whole) counts.set(r.category, (counts.get(r.category) || 0) + 1);
  if (category && counts.size && !counts.has(category)) category = "";
  $("categories").replaceChildren(...[...counts.keys()].sort(byOrder).map(name => el("button", { type: "button", ariaPressed: String(name === category), onclick: () => { category = name === category ? "" : name; shown = PAGE_SIZE; render(); } }, name, " ", el("span", { textContent: counts.get(name) }))));
  let hits = category ? search(library.records, { query, doc, category }) : inScope;
  const idle = !query && !doc && !category;
  if (doc && !query) hits = [...hits].sort((a, b) => byOrder(a.category, b.category) || a.page - b.page);
  $("count").textContent = idle ? "Type a rule, an operative or a ploy. Or choose a team." : hits.length ? `${hits.length} ${hits.length === 1 ? "result" : "results"}` : "Nothing found. Try fewer words, or clear the filters.";
  $("hint").hidden = idle || !hits.slice(0, shown).some(r => r.docId && !r.local);
  $("results").replaceChildren(...hits.slice(0, shown).map(r => resultCard(r, query)),
    ...(hits.length > shown ? [el("button", { className: "more", textContent: `Show more (${hits.length - shown} left)`, onclick: () => { shown += PAGE_SIZE; render(); } })] : []));
}
export function refreshSearch() {
  const all = [...library.docs.values()], current = $("doc").value;
  const group = (name, list) => el("optgroup", { label: name }, list.sort((a, b) => docLabel(a).localeCompare(docLabel(b))).map(d => el("option", { value: d.id, textContent: docLabel(d) })));
  $("doc").replaceChildren(el("option", { value: "", textContent: "All teams and documents" }), group("Teams", all.filter(d => d.type === "Team rules")), group("Core documents", all.filter(d => d.type !== "Team rules")));
  $("doc").value = library.docs.has(current) ? current : "";
  render();
}
$("search").onsubmit = e => { e.preventDefault(); $("q").blur(); };
$("q").oninput = $("doc").onchange = () => { shown = PAGE_SIZE; render(); };

// The page that teaches how to search. Every example can be pressed.
for (const button of document.querySelectorAll("[data-help]")) button.onclick = () => $("searchHelp").showModal();
for (const button of document.querySelectorAll("#searchHelp [data-try]")) button.onclick = () => {
  $("searchHelp").close(); $("q").value = button.textContent; $("doc").value = ""; category = ""; shown = PAGE_SIZE; location.hash = "all"; render();
};
