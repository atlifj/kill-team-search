// Rule text and operative cards as text.
import { readOperative } from "../core/game/operative-text.js";
import { el } from "./dom.js";
import { highlight, linked, weaponRule } from "./terms.js";

const ACTION_NAME = /^[^a-z]{3,50} \d+AP$/;
const LEAD = /^(\*?[\p{L}¹²³][^:.]{1,42}:) (.+)$/u; // "Bold Move: ..."

function paragraph(line, query) {
  if (ACTION_NAME.test(line)) return el("h4", {}, highlight(line, query));
  const bullet = line.match(/^ *([•○])/)?.[1], body = line.replace(/^ *[•○] ?/, "");
  const lead = !bullet && body.match(LEAD);
  return el("p", { className: { "•": "bullet", "○": "bullet inner" }[bullet] || "" },
    lead ? [el("strong", {}, highlight(lead[1], query)), " ", linked(lead[2], query)] : linked(body, query));
}
export const ruleText = (text, query) =>
  el("div", { className: "text" }, text.split("\n").filter(Boolean).map(line => paragraph(line, query)));

export const statLine = stats => el("dl", { className: "stats" }, stats.map(([name, value]) =>
  el("div", {}, el("dt", { textContent: name }), el("dd", { textContent: value }))));

function weaponRow(weapon, query) {
  const rules = weapon.rules.map((rule, i) => [i ? ", " : "", weaponRule(rule, query)]);
  return el("tr", {},
    el("th", { scope: "row" }, highlight(weapon.name, query),
      rules.length > 0 && el("div", { className: "wr" }, rules)),
    [weapon.atk, weapon.hit, weapon.dmg].map(value => el("td", { textContent: value })));
}
const HEAD = ["Weapon", "Atk", "Hit", "Dmg"];
const weaponTable = (weapons, query) => el("table", { className: "weapons" },
  el("thead", {}, el("tr", {}, HEAD.map(text => el("th", { textContent: text, scope: "col" })))),
  el("tbody", {}, weapons.map(w => weaponRow(w, query))));

// off: weapons the operative does not carry.
export function operativeBody(text, { off = [], query } = {}) {
  const card = readOperative(text), weapons = card.weapons.filter(w => !off.includes(w.base));
  return [
    weapons.length > 0 && weaponTable(weapons, query),
    card.rules.length > 0 && ruleText(card.rules.join("\n"), query),
    card.keywords && el("p", { className: "keywords" }, highlight(card.keywords, query)),
  ];
}
