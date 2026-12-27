// The rules on the right side as a list: what a search found, or everything in one place to look.
import { byOrder } from "../../core/books/categories.js";
import { search } from "../../core/search/search.js";
import { withoutRepeats } from "../../core/search/updates.js";
import { updatesOf } from "../../data/updates.js";
import { button, el, resultCount } from "../../ui/dom.js";
import { ruleRow } from "../../ui/record.js";
import { recordsIn } from "./rule-scopes.js";

const MOST = 60, FIRST = ["Core rules", "Weapon rules"];

// Which document or team a rule is from, when that is not clear.
function noteOf(r, scope) {
  if (r.category === "Markers and tokens" || scope === "all") return r.docName;
  return r.of || (r.category === "Updates and errata" ? r.docName : "");
}

// everywhere: searches all teams instead.
export function results(scope, query, everywhere) {
  const records = recordsIn(scope);
  const hits = withoutRepeats(search(records, { query }), updatesOf);
  const more = hits.length > MOST ? `, showing ${MOST}` : "";
  const row = (r, i) => ruleRow(r, {
    query, startOpen: i < 2 && !r.areas, note: [r.category, noteOf(r, scope)].filter(Boolean).join(" · "),
  });
  return [
    el("p", { className: "count", textContent: hits.length ? resultCount(hits.length) + more : "Nothing found here." }),
    !hits.length && scope !== "all" && button("Search all teams", everywhere),
    hits.slice(0, MOST).map(row),
  ];
}

export function everything(scope) {
  const groups = Map.groupBy(recordsIn(scope).filter(r => !r.whole), r => r.category);
  const names = [...groups.keys()].sort((a, b) => FIRST.includes(b) - FIRST.includes(a) || byOrder(a, b));
  return names.map(name =>
    [el("h3", { textContent: name }), groups.get(name).map(r => ruleRow(r, { note: noteOf(r, scope) }))]);
}
