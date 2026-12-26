// "Can I shoot?": boxes about the situation on the table, a short answer and the rules behind it.
import { withoutRepeats } from "../../core/search/updates.js";
import { canShoot } from "../../core/shoot/answer.js";
import { BOXES, emptySituation, isEmpty } from "../../core/shoot/boxes.js";
import { rulesBehind, teamRules } from "../../core/shoot/related.js";
import { GRENADES, KIND_WEAPONS } from "../../core/shoot/weapons.js";
import { library } from "../../data/library.js";
import { updatesOf } from "../../data/updates.js";
import { el, plainButton, where } from "../../ui/dom.js";
import { ruleRow } from "../../ui/record.js";

const MOST = 8;
const ANSWERS = { yes: "Yes, you can shoot", no: "No, you cannot shoot", depends: "It depends" };
const option = (value, textContent, chosen) => el("option", { value, textContent, selected: value === chosen });

function box(id, label, value, options, change) {
  return el("label", {}, label, el("select", { id, onchange: e => change(e.target.value) },
    option("", "Not chosen", value), options));
}

const weaponGroups = teams => [
  ...teams.map(t => [`Weapons of ${t.name}`, t.weapons]), ["Grenades", GRENADES], ["Any weapon with", KIND_WEAPONS],
].filter(([, weapons]) => weapons.length);

function answerBox(situation, weapon) {
  const { answer, lines } = canShoot(situation, weapon);
  return [lines, el("section", { className: `answer ${answer}`, role: "status" },
    el("h3", { textContent: ANSWERS[answer] }),
    el("ul", {}, lines.map(l => el("li", { className: l.kind, textContent: l.text }))),
    weapon?.rules.length > 0 && where(`${weapon.name}: ${weapon.rules.join(", ")}`))];
}

const list = (title, records, id) => records.length > 0 && [
  el("h3", { textContent: title }),
  withoutRepeats(records, updatesOf).slice(0, MOST * 2).map(r => ruleRow(r, { note: r.of || r.category, id })),
];

// teams: [{ name, weapons, records }]. change: called with the new situation.
export function shootPanel({ id, situation, teams, change }) {
  const groups = weaponGroups(teams), weapon = groups.flatMap(g => g[1]).find(w => w.id === situation.weapon);
  const set = key => value => change({ ...situation, [key]: value });
  const weaponOptions = groups.map(([label, weapons]) =>
    el("optgroup", { label }, weapons.map(w => option(w.id, w.name, situation.weapon))));
  const boxes = Object.entries(BOXES).map(([key, { label, options }]) => box(`${id}|${key}`, label, situation[key],
    Object.entries(options).map(([value, text]) => option(value, text, situation[key])), set(key)));
  boxes.splice(1, 0, box(`${id}|weapon`, "Weapon", situation.weapon, weaponOptions, set("weapon")));
  const head = el("div", { className: "group-head" }, el("h3", { textContent: "Can I shoot?" }),
    !isEmpty(situation) && plainButton("Clear", () => change({ ...emptySituation(), map: situation.map })));
  const form = el("section", { className: "shoot" }, head, el("div", { className: "shoot-boxes" }, boxes));
  if (isEmpty(situation)) return [form, where("Fill in all the boxes, or just the ones you wonder about.")];
  const [lines, answer] = answerBox(situation, weapon);
  return [
    form, answer, where("Short answers in our own words. The rules below decide.", "p"),
    list("Read the rules", rulesBehind(library.records, lines)),
    teams.map(t => list(`${t.name} can change this`, teamRules(t.records, situation).slice(0, MOST))),
  ];
}
