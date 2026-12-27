// The right side: the rules both players share.
import { context } from "../../data/teams.js";
import { $, button, el, fill, keepFocus, plainButton, pressed, where } from "../../ui/dom.js";
import { recordBody, updatesUnder, whereText } from "../../ui/record.js";
import { askPanel } from "../../panels/ask-panel.js";
import { shootPanel } from "../../panels/shoot-panel.js";
import { everything, results } from "./rule-lists.js";
import { SCOPES } from "./rule-scopes.js";
import { shootTeams } from "./shoot-teams.js";
import { showPressed } from "./team-panel.js";
import { view } from "./view.js";

let scope = "game";

function setScope(id) {
  scope = id;
  view.pinned = null;
  view.tool = "";
  renderRules();
  $("rules").scrollTop = 0;
}

const pinnedRule = r => el("section", { className: "pinned", tabIndex: -1 },
  el("div", { className: "group-head" },
    el("h3", { textContent: r.title }), plainButton("Close", () => { view.pinned = null; renderRules(); })),
  where(whereText(r)), recordBody(r) || el("p", { textContent: `See page ${r.page} in the rulebook.` }),
  updatesUnder(r));

const WHO = { mine: "My team", theirs: "The opponent" };
const teamsPlaying = () => ["mine", "theirs"].map(context).filter(c => c.doc)
  .map(({ side, doc }) => ({ id: doc.id, name: doc.name, who: WHO[side] }));

function content(query) {
  if (query) return results(scope, query, () => { scope = "all"; renderRules(); });
  if (view.tool === "ask") {
    return askPanel({ id: "ask", state: view.ask, docs: teamsPlaying(), draw: () => keepFocus(renderRules) });
  }
  if (view.tool === "shoot") {
    const change = situation => { view.situation = situation; keepFocus(renderRules); };
    return shootPanel({ id: "shoot", situation: view.situation, teams: shootTeams(), change });
  }
  if (scope === "all") return where("Type to search every team and document.");
  return everything(scope);
}

function toggleTool(name) {
  view.tool = view.tool === name ? "" : name;
  view.pinned = null;
  $("ruleSearch").value = "";
  keepFocus(renderRules);
}

export function renderRules() {
  const query = $("ruleSearch").value.trim(), tool = query ? "" : view.tool;
  const toolButton = (name, text, id) => button(text, () => toggleTool(name),
    { id, className: "shoot-button", ...pressed(tool === name) });
  fill($("ruleScopes"), toolButton("shoot", "Can I shoot?", "canIShoot"),
    toolButton("ask", "Ask the rules", "askRules"), Object.entries(SCOPES).map(([id, { name }]) =>
    button(name, () => setScope(id), pressed(id === scope && !tool))));
  showPressed($("ruleScopes"));
  fill($("ruleResults"), view.pinned && pinnedRule(view.pinned), content(query));
}

$("ruleSearch").oninput = () => {
  view.pinned = null;
  renderRules();
  $("rules").scrollTop = 0;
};
