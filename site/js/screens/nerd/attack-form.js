// "Attack": who hurt whom, with what, and how the dice fell.
import { readOperative } from "../../core/game/operative-text.js";
import { HOW, landDamage } from "../../core/nerd/events.js";
import { choices, optionsOf } from "../../ui/choices.js";
import { el } from "../../ui/dom.js";
import { change, draft, store } from "./draft.js";
import { number, numbers, saveButton, unitChoice } from "./form-parts.js";

const MOST_DICE = 20;
const weaponsOf = unit => readOperative(unit.r?.text).weapons.filter(w => !unit.off.includes(w.base));
const leftOf = unit => unit.wounds?.left ?? null;

function weaponChoice(unit) {
  const weapons = weaponsOf(unit);
  return weapons.length > 0 && choices({
    id: "weapon", label: "With what?", value: draft.weapon, change: weapon => change({ weapon }),
    options: weapons.map(w => ({ value: w.name, text: w.name, note: `${w.atk} dice, ${w.hit}, damage ${w.dmg}` })),
  });
}

const tick = (field, label) => el("label", { className: "pick" },
  el("input", {
    type: "checkbox", checked: draft[field], id: field, onchange: e => change({ [field]: e.target.checked }),
  }),
  el("span", { textContent: label }));

const diceQuestions = () => [
  tick("dice", "Write down the dice"),
  draft.dice && numbers(
    number("hits", "All hits", MOST_DICE), number("crits", "Critical hits", draft.hits),
    number("saved", "Saved", draft.hits)),
];

function save(by, target) {
  const { how, weapon, dice, hits, crits, saved } = draft, fight = how === "fight";
  const hit = landDamage(draft.damage, leftOf(target), draft.out);
  const back = landDamage(fight ? draft.back : 0, leftOf(by));
  const rolled = dice ? { hits, crits: Math.min(crits, hits), saved: Math.min(saved, hits) } : { hits: null };
  store({
    by: by.id, target: target.id, how, weapon, ...rolled, damage: hit.damage, kill: hit.out,
    dice: Number(weaponsOf(by).find(w => w.name === weapon)?.atk) || 0, back: back.damage, backKill: back.out,
  }, { by: back.out ? "" : by.id });
}

export function attackForm(own, other) {
  const by = own.units.find(u => u.id === draft.by), target = other.units.find(u => u.id === draft.target);
  return [
    unitChoice("by", "Who attacks?", own.units, { weapon: "" }),
    by && choices({
      id: "how", label: "How?", value: draft.how, options: optionsOf(HOW), change: how => change({ how, back: 0 }),
    }),
    by && weaponChoice(by),
    by && unitChoice("target", "Who is attacked?", other.units, { damage: 0, out: false }),
    by && target && [
      el("h4", { textContent: "What happened?" }),
      numbers(number("damage", "Damage done", leftOf(target) ?? undefined),
        draft.how === "fight" && number("back", "Damage back", leftOf(by) ?? undefined)),
      leftOf(target) === null && tick("out", "Was taken out"),
      diceQuestions(), saveButton("Save attack", () => save(by, target)),
    ],
  ];
}
