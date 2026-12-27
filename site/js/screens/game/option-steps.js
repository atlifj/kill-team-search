// Steps 3 and 4: equipment and ploys.
import { PLOYS } from "../../core/books/categories.js";
import { hasExtraEquipment, maxEquipment } from "../../core/game/equipment.js";
import { ofTeam, universalEquipment } from "../../data/teams.js";
import { el } from "../../ui/dom.js";
import { counter } from "../../ui/stepper.js";
import { optionRow } from "./option-row.js";

const section = (title, rows) => el("section", { className: "group" }, el("h3", { textContent: title }), rows);
const head = (text, side) => el("div", { className: "group-head" }, el("p", { textContent: text }), side);

export function equipmentStep({ data, doc, chosen, card }) {
  const max = maxEquipment(chosen, card), row = r => optionRow(data, "equipment", r);
  const extra = hasExtraEquipment(chosen, card) ? " One extra from an operative in your team." : "";
  return [
    el("h2", { textContent: "Which equipment?" }),
    head(`Choose up to ${max}, each once.${extra}`, counter(data.equipment.length, max)),
    section(`${doc.name} equipment`, ofTeam(doc.id, "Faction equipment").map(row)),
    section("Universal equipment", universalEquipment().map(row)),
  ];
}

export function ployStep({ data, doc }) {
  const chosen = el("span", { className: "counter", textContent: `${data.ploys.length} chosen` });
  return [
    el("h2", { textContent: "Which ploys?" }),
    head("Pick the ones you want at hand in this game. There is no limit.", chosen),
    PLOYS.map(name => section(name, ofTeam(doc.id, name).map(r => optionRow(data, "ploys", r)))),
  ];
}
