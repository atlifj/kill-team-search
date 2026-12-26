// A side during the game: head, counters, search and tabs.
import { $, button, el, plainButton, pressed, where } from "../../ui/dom.js";
import { scoreBar } from "./score-bar.js";
import { teamResults } from "./team-search.js";
import { TABS, chosenEquipment, tabContent } from "./team-tabs.js";
import { goTo, redraw, save, view } from "./view.js";

const capitals = text => text.toLowerCase().replace(/(^|[ ,])\p{L}/gu, m => m.toUpperCase());

const teamTitle = ({ data, doc }) => el("div", { className: "team-title" },
  el("div", {}, el("h2", { textContent: doc.name }),
    doc.roster?.archetypes && where(`Objectives / secret missions: ${capitals(doc.roster.archetypes)}`, "small")),
  plainButton("Edit team", () => goTo(data, "operatives")));

function search(e) {
  const at = e.target.selectionStart;
  view.teamQuery = e.target.value;
  redraw();
  $("teamSearch").focus();
  $("teamSearch").setSelectionRange(at, at);
}
const searchInput = name => el("input", {
  id: "teamSearch", type: "search", placeholder: `Search ${name}`, ariaLabel: `Search ${name}`, value: view.teamQuery,
  oninput: search,
});

function tabButtons(c, query) {
  const amount = { equipment: chosenEquipment(c).length, ploys: c.data.ploys.length };
  const open = id => { c.data.tab = id; view.teamQuery = ""; save(); };
  const tab = ([id, name]) =>
    button(amount[id] ? `${name} ${amount[id]}` : name, () => open(id), pressed(!query && c.data.tab === id));
  return el("div", { className: "tabs", role: "group", ariaLabel: "Team rules" }, Object.entries(TABS).map(tab));
}

export function play(c) {
  const query = view.teamQuery.trim();
  return [
    el("div", { className: "team-head" }, teamTitle(c),
      el("div", { className: "team-tools" }, scoreBar(c.side, c.data), searchInput(c.doc.name)), tabButtons(c, query)),
    el("div", { className: "team-body" }, query ? teamResults(c, query) : tabContent[c.data.tab](c)),
  ];
}
