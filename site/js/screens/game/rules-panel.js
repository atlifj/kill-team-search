// The right side: the rules both players share.
import { byOrder } from "../../core/books/categories.js";
import { search } from "../../core/search/search.js";
import { withoutRepeats } from "../../core/search/updates.js";
import { updatesOf } from "../../data/updates.js";
import { $, button, el, fill, keepFocus, plainButton, pressed, resultCount, where } from "../../ui/dom.js";
import { recordBody, ruleRow, updatesUnder, whereText } from "../../ui/record.js";
import { shootPanel } from "../shoot/shoot-panel.js";
import { SCOPES, recordsIn } from "./rule-scopes.js";
import { shootTeams } from "./shoot-teams.js";
import { showPressed } from "./team-panel.js";
import { view } from "./view.js";

const MOST = 60, FIRST = ["Core rules", "Weapon rules"];
let scope = "game";

function setScope(id) {
  scope = id;
  view.pinned = null;
  view.shoot = false;
  renderRules();
  $("rules").scrollTop = 0;
}

// Which document or team a rule is from, when that is not clear.
function noteOf(r) {
  if (r.category === "Markers and tokens" || scope === "all") return r.docName;
  return r.of || (r.category === "Updates and errata" ? r.docName : "");
}

function results(records, query) {
  const hits = withoutRepeats(search(records, { query }), updatesOf);
  const more = hits.length > MOST ? `, showing ${MOST}` : "";
  const row = (r, i) => ruleRow(r, {
    query, startOpen: i < 2 && !r.areas, note: [r.category, noteOf(r)].filter(Boolean).join(" · "),
  });
  return [
    el("p", { className: "count", textContent: hits.length ? resultCount(hits.length) + more : "Nothing found here." }),
    !hits.length && scope !== "all" && button("Search all teams", () => { scope = "all"; renderRules(); }),
    hits.slice(0, MOST).map(row),
  ];
}

function everything(records) {
  const groups = Map.groupBy(records.filter(r => !r.whole), r => r.category);
  const names = [...groups.keys()].sort((a, b) => FIRST.includes(b) - FIRST.includes(a) || byOrder(a, b));
  return names.map(name =>
    [el("h3", { textContent: name }), groups.get(name).map(r => ruleRow(r, { note: noteOf(r) }))]);
}

const pinnedRule = r => el("section", { className: "pinned", tabIndex: -1 },
  el("div", { className: "group-head" },
    el("h3", { textContent: r.title }), plainButton("Close", () => { view.pinned = null; renderRules(); })),
  where(whereText(r)), recordBody(r) || el("p", { textContent: `See page ${r.page} in the rulebook.` }),
  updatesUnder(r));

function content(query) {
  if (query) return results(recordsIn(scope), query);
  if (view.shoot) {
    const change = situation => { view.situation = situation; keepFocus(renderRules); };
    return shootPanel({ id: "shoot", situation: view.situation, teams: shootTeams(), change });
  }
  if (scope === "all") return where("Type to search every team and document.");
  return everything(recordsIn(scope));
}

function toggleShoot() {
  view.shoot = !view.shoot;
  view.pinned = null;
  $("ruleSearch").value = "";
  keepFocus(renderRules);
}

export function renderRules() {
  const query = $("ruleSearch").value.trim(), isShooting = view.shoot && !query;
  const shootButton = button("Can I shoot?", toggleShoot,
    { id: "canIShoot", className: "shoot-button", ...pressed(isShooting) });
  fill($("ruleScopes"), shootButton, Object.entries(SCOPES).map(([id, { name }]) =>
    button(name, () => setScope(id), pressed(id === scope && !isShooting))));
  showPressed($("ruleScopes"));
  fill($("ruleResults"), view.pinned && pinnedRule(view.pinned), content(query));
}

$("ruleSearch").oninput = () => {
  view.pinned = null;
  renderRules();
  $("rules").scrollTop = 0;
};
