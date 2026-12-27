// Step 2: who is playing.
import { weaponsLeftOut } from "../../core/game/operative-text.js";
import { choiceKey } from "../../core/roster/check-roster.js";
import { ofTeam } from "../../data/teams.js";
import { button, el, where } from "../../ui/dom.js";
import { foldOut } from "../../ui/fold-out.js";
import { pageButton } from "../../ui/page-viewer.js";
import { recordBody } from "../../ui/record.js";
import { counter } from "../../ui/stepper.js";
import { save } from "./view.js";
import { weaponRows } from "./weapon-choice.js";

const NO_CARD = "The selection card is missing from this team's PDF, so the app cannot check the numbers."
  + " Choose freely.";
const LIMITS = "The app checks numbers and repeats. Special limits, for example on certain weapons, are in the full"
  + " selection rules.";
const WEAPONS = "Optional. Hide weapons you did not bring, so the cards are shorter.";

const isPick = (group, key) => p => p.group === group && p.key === key;

function add({ data, card }, group, choice) {
  data.picks.push({ group, key: choiceKey(choice), off: weaponsLeftOut(card(choice.op)?.text, choice.variant) });
  save();
}
function remove({ data }, group, choice) {
  const i = data.picks.findLastIndex(isPick(group, choiceKey(choice)));
  if (i >= 0) data.picks.splice(i, 1);
  save();
}

function details({ variant, weight, max }) {
  const counts = weight && weight !== 1 && `counts as ${weight === 0.5 ? "half" : weight}`;
  return [variant && `with ${variant}`, counts, max > 1 && `up to ${max}`].filter(Boolean).join(", ");
}

// An operative that can be taken once is ticked, others are counted.
function choiceRow(c, group, choice, { single, isFull }) {
  const n = c.data.picks.filter(isPick(group, choiceKey(choice))).length, note = details(choice);
  const text = el("span", {}, choice.op, note && el("small", { textContent: note }));
  if (choice.max === 1) {
    const change = e => {
      if (single) c.data.picks = c.data.picks.filter(p => p.group !== group);
      (e.target.checked ? add : remove)(c, group, choice);
    };
    const type = single ? "radio" : "checkbox";
    return el("label", { className: "pick" },
      el("input", { type, name: `${c.side}-${group}`, checked: n > 0, onchange: change }), text);
  }
  return el("div", { className: `pick ${n ? "on" : ""}` }, text, el("div", { className: "stepper" },
    button("−", () => remove(c, group, choice), { ariaLabel: `Remove one ${choice.op}`, disabled: !n }),
    el("output", { textContent: n }),
    button("+", () => add(c, group, choice), { ariaLabel: `Add one ${choice.op}`, disabled: single && isFull })));
}

function groupTitle(g, unknownRules) {
  if (g.needs) return `With ${g.needs}`;
  if (g.other) return unknownRules ? "Choose operatives" : "Can join by special rules";
  return g.count === 1 ? "Choose 1 leader" : `Choose ${g.count}`;
}

function groupSection(c, g, i) {
  const { used, count, active } = c.check.groups[i];
  if (g.fixed || g.needs && !active) return null;
  const about = { single: g.count === 1, isFull: count !== null && used >= count };
  return el("section", { className: "group" },
    el("div", { className: "group-head" },
      el("h3", { textContent: groupTitle(g, c.roster.unknownRules) }), count !== null && counter(used, count)),
    g.choices.map(choice => choiceRow(c, i, choice, about)));
}

function fixedSection(roster) {
  const note = g => (g.noCard ? "card missing from the PDF" : g.variant && `with ${g.variant}`);
  const row = g => el("li", {},
    `${g.fixed > 1 ? `${g.fixed} × ` : ""}${g.op}`, note(g) && el("small", { textContent: note(g) }));
  const fixed = roster.groups.filter(g => g.fixed);
  return fixed.length > 0 && el("section", { className: "group" },
    el("h3", { textContent: "Always in the team" }), el("ul", { className: "always" }, fixed.map(row)));
}

function weaponSection(c) {
  const rows = weaponRows(c);
  return rows.length > 0 && el("section", { className: "group" },
    el("h3", { textContent: "Weapons" }), where(WEAPONS), rows);
}

const fullRules = (doc, selection) => selection?.text && foldOut({
  id: `sel|${doc.id}`, summary: [el("span", { className: "name", textContent: "Full selection rules" })],
  body: () => [recordBody(selection), pageButton(selection)],
});

export function operativeStep(c) {
  const { doc, roster } = c, selection = ofTeam(doc.id, "Team selection")[0];
  return [
    el("h2", { textContent: `Who is playing? ${doc.name}` }),
    roster.unknownRules && el("p", { className: "notice", textContent: NO_CARD }),
    fixedSection(roster), roster.groups.map((g, i) => groupSection(c, g, i)), weaponSection(c),
    fullRules(doc, selection), selection && where(LIMITS),
  ];
}
