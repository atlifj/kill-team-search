// What each tab of a team shows during the game.
import { PLOYS } from "../../core/books/categories.js";
import { isChosenPloy, isPicked, ofTeam, universalEquipment } from "../../data/teams.js";
import { unitsOf } from "../../data/units.js";
import { button, el, plainButton, where } from "../../ui/dom.js";
import { pageButton } from "../../ui/page-viewer.js";
import { recordBody, ruleRow, seePage } from "../../ui/record.js";
import { withCard } from "./card-window.js";
import { unitList, unitRow } from "./unit-rows.js";
import { goTo, view } from "./view.js";

export const TABS = {
  operatives: "Operatives", rules: "Faction rules", ploys: "Ploys", equipment: "Equipment", tokens: "Tokens",
  updates: "Updates",
};

const rows = (records, none = "Nothing here.") =>
  (records.length ? records.map(r => ruleRow(r, { note: r.of })) : where(none));

export const chosenEquipment = ({ data, doc }) =>
  [...ofTeam(doc.id, "Faction equipment"), ...universalEquipment()].filter(r => data.equipment.includes(r.title));

function operatives(c) {
  const units = unitsOf(c), shown = units.find(u => u.key === view.openCard[c.side]), picked = isPicked(c);
  const choose = plainButton("Choose who is playing", () => goTo(c.data, "operatives"));
  return withCard(c, shown, [
    !picked && el("p", { className: "notice" }, "Showing every operative. ", choose),
    unitList(units.map(u => unitRow(c, u, shown)), picked ? 0 : 1),
  ]);
}

function ploys({ data, doc }) {
  const section = name => [
    el("h3", { textContent: name }), rows(ofTeam(doc.id, name).filter(r => isChosenPloy(data, r)), "None chosen."),
  ];
  return [
    !data.ploys.length && where("Showing every ploy, because none are chosen."), PLOYS.map(section),
    button(data.ploys.length ? "Change ploys" : "Choose ploys", () => goTo(data, "ploys")),
  ];
}

function tokens({ doc }) {
  const guides = ofTeam(doc.id, "Markers and tokens");
  if (!guides.length) return where("This team has no token guide in its PDF.");
  return guides.map(r => [recordBody(r) || seePage(r), pageButton(r)]);
}

export const tabContent = {
  operatives,
  rules: ({ doc }) => rows(ofTeam(doc.id, "Faction rules")),
  ploys,
  equipment: c => [
    rows(chosenEquipment(c), "No equipment chosen."), button("Change equipment", () => goTo(c.data, "equipment")),
  ],
  tokens,
  updates: ({ doc }) => rows(ofTeam(doc.id, "Updates and errata"), "No updates."),
};
