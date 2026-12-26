// "Search all": every team and document at once.
import { docLabel, isTeam } from "../../core/books/book-info.js";
import { byOrder } from "../../core/books/categories.js";
import { search } from "../../core/search/search.js";
import { withoutRepeats } from "../../core/search/updates.js";
import { library } from "../../data/library.js";
import { updatesOf } from "../../data/updates.js";
import { $, el, fill, onPress, pressed, resultCount } from "../../ui/dom.js";
import { drawAsk, isAsking, toggleAsk } from "./ask-box.js";
import { resultCard } from "./result-card.js";
import { drawShoot, isShooting, toggleShoot } from "./shoot-box.js";

const PAGE_SIZE = 40;
const IDLE = "Type a rule, an operative or a ploy. Or choose a team.";
const NOTHING = "Nothing found. Try fewer words, or clear the filters.";
let category = "", shown = PAGE_SIZE;

function restart(change) { change?.(); shown = PAGE_SIZE; render(); }

function categoryButtons(records) {
  const counts = new Map();
  for (const r of records) counts.set(r.category, (counts.get(r.category) || 0) + 1);
  if (category && counts.size && !counts.has(category)) category = "";
  const toggle = name => restart(() => { category = name === category ? "" : name; });
  fill($("categories"), [...counts.keys()].sort(byOrder).map(name => el("button", {
    type: "button", ...pressed(name === category), onclick: () => toggle(name),
  }, name, " ", el("span", { textContent: counts.get(name) }))));
}

function render() {
  const query = $("q").value.trim(), doc = $("doc").value, inScope = search(library.records, { query, doc });
  categoryButtons(query || doc ? inScope : library.records.filter(r => !r.whole));
  drawShoot(doc);
  drawAsk();
  const idle = !query && !category && (!doc || isShooting() || isAsking());
  let hits = category ? search(library.records, { query, doc, category }) : inScope;
  if (doc && !query) hits = [...hits].sort((a, b) => byOrder(a.category, b.category) || a.page - b.page);
  hits = idle ? [] : withoutRepeats(hits, updatesOf);
  const visible = hits.slice(0, shown), left = hits.length - visible.length;
  $("count").textContent = idle ? IDLE : hits.length ? resultCount(hits.length) : NOTHING;
  $("hint").hidden = idle || !visible.some(r => r.docId && !r.local);
  const more = () => { shown += PAGE_SIZE; render(); };
  fill($("results"), visible.map(r => resultCard(r, query)),
    left > 0 && el("button", { className: "more", textContent: `Show more (${left} left)`, onclick: more }));
}

function docOptions(label, docs) {
  const sorted = docs.sort((a, b) => docLabel(a).localeCompare(docLabel(b)));
  return el("optgroup", { label }, sorted.map(d => el("option", { value: d.id, textContent: docLabel(d) })));
}
export function refreshSearch() {
  const all = [...library.docs.values()], current = $("doc").value;
  fill($("doc"), el("option", { value: "", textContent: "All teams and documents" }),
    docOptions("Teams", all.filter(isTeam)), docOptions("Core documents", all.filter(d => !isTeam(d))));
  $("doc").value = library.docs.has(current) ? current : "";
  render();
}

$("allShoot").onclick = () => { toggleShoot(); toggleAsk(false); restart(); };
$("allAsk").onclick = () => { toggleAsk(); toggleShoot(false); restart(); };
$("search").onsubmit = e => { e.preventDefault(); $("q").blur(); };
$("q").oninput = $("doc").onchange = () => restart();

// The window that teaches how to search. Every example can be pressed.
onPress("[data-help]", () => $("searchHelp").showModal());
onPress("#searchHelp [data-try]", ({ textContent }) => {
  $("searchHelp").close();
  $("q").value = textContent;
  $("doc").value = category = "";
  location.hash = "all";
  restart();
});
