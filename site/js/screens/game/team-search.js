// Search inside one team. Only what is in the game is found.
import { PLOYS } from "../../core/books/categories.js";
import { search } from "../../core/search/search.js";
import { library } from "../../data/library.js";
import { isChosenPloy } from "../../data/teams.js";
import { unitsOf } from "../../data/units.js";
import { el, resultCount } from "../../ui/dom.js";
import { ruleRow } from "../../ui/record.js";
import { withCard } from "./card-window.js";
import { chosenEquipment } from "./team-tabs.js";
import { unitRow } from "./unit-rows.js";
import { view } from "./view.js";

const LEFT_OUT = ["Abilities", "Actions", "Team selection"]; // these are part of the operative cards

export function teamResults(c, query) {
  const { doc, data } = c, units = unitsOf(c), shown = units.find(u => u.key === view.openCard[c.side]);
  const equipment = chosenEquipment(c).map(r => r.title), names = units.map(u => u.op);
  const inGame = r => {
    if (r.whole || LEFT_OUT.includes(r.category)) return false;
    if (r.category === "Faction equipment") return equipment.includes(r.title);
    if (r.category === "Operatives") return names.includes(r.title);
    return !PLOYS.includes(r.category) || isChosenPloy(data, r);
  };
  const hits = search(library.records, { query, doc: doc.id }).filter(inGame);
  const row = r => (r.category === "Operatives"
    ? units.filter(u => u.op === r.title).map(u => unitRow(c, u, shown, query))
    : ruleRow(r, { query, startOpen: hits.length < 4, note: r.category }));
  const count = hits.length ? `${resultCount(hits.length)} in ${doc.name}` : `Nothing found in ${doc.name}.`;
  return withCard(c, shown, [el("p", { className: "count", textContent: count }), hits.map(row)], query);
}
