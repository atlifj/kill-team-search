// One result on the page "Search all".
import { snippet } from "../../core/search/excerpt.js";
import { inName } from "../../core/search/search.js";
import { el } from "../../ui/dom.js";
import { pageButton } from "../../ui/page-viewer.js";
import { recordBody, updatesUnder, whereText } from "../../ui/record.js";
import { ruleText } from "../../ui/rule-text.js";
import { highlight } from "../../ui/terms.js";

const LONG = 420;

// A long text is shortened to the part that matched. When the name matches, it is shown from the start.
function shortText(r, query) {
  const short = ruleText(snippet(r.text, inName(r, query) ? "" : query, LONG), query);
  const showAll = () => { short.replaceWith(recordBody(r, query)); more.remove(); };
  const more = el("button", { className: "plain", textContent: "Show all", onclick: showAll });
  return [short, more];
}

export function resultCard(r, query) {
  const isShort = r.category === "Operatives" || r.areas || r.text?.length <= LONG;
  return el("article", {},
    el("p", { className: "tag", textContent: r.category }), el("h3", {}, highlight(r.title, query)),
    el("p", { className: "where", textContent: whereText(r) }),
    r.text && (isShort ? recordBody(r, query) : shortText(r, query)), updatesUnder(r, query), pageButton(r));
}
