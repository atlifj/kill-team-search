// "Objective", "Ploy" and "Activation".
import { PLOYS } from "../../core/books/categories.js";
import { otherSide } from "../../core/game/side.js";
import { ACTIONS, ORDERS, WHAT } from "../../core/nerd/events.js";
import { choices, optionsOf } from "../../ui/choices.js";
import { el, where } from "../../ui/dom.js";
import { ofTeam } from "../game/context.js";
import { change, commandPoints, draft, store } from "./draft.js";
import { number, numbers, saveButton, unitChoice } from "./form-parts.js";

const MOST_VP = 6;

export function objectiveForm(own) {
  const save = () => store({ by: draft.by, what: draft.what, label: draft.label.trim(), vp: draft.vp });
  return [
    choices({
      id: "what", label: "What was scored?", value: draft.what, options: optionsOf(WHAT),
      change: what => change({ what }),
    }),
    unitChoice("by", "Who did it?", own.units),
    el("label", {}, "Name (optional)", el("input", {
      id: "label", maxLength: 60, value: draft.label, placeholder: "For example: middle objective",
      oninput: e => { draft.label = e.target.value; },
    })),
    numbers(number("vp", "Victory points", MOST_VP)),
    saveButton("Save objective", save, Boolean(draft.by)),
  ];
}

// The chosen ploys come alone, or all of them when none were chosen.
export function ployForm(own) {
  const all = PLOYS.flatMap(kind => ofTeam(own.doc, kind)).map(r => r.title);
  const names = [...new Set([...(own.ploys.length ? own.ploys : all), "Command Re-roll"])];
  const cp = Math.min(draft.cp, commandPoints());
  draft.cp = cp;
  return [
    choices({
      id: "ploy", label: "Which ploy was used?", value: draft.ploy, change: ploy => change({ ploy }),
      options: names.map(name => ({ value: name, text: name })),
    }),
    numbers(number("cp", "Command points", commandPoints())),
    !commandPoints() && where("There are no command points left. Change them on the Game page if that is wrong."),
    saveButton("Save ploy", () => store({ name: draft.ploy, cp }), Boolean(draft.ploy)),
  ];
}

export function activationForm(own) {
  const toggle = name => change({
    actions: draft.actions.includes(name) ? draft.actions.filter(a => a !== name) : [...draft.actions, name],
  });
  const { by, order, actions } = draft;
  const save = () => store({ by, order, actions }, { side: otherSide(draft.side) }); // the other player is next
  return [
    unitChoice("by", "Whose turn is it?", own.units),
    choices({
      id: "order", label: "Order", value: order, options: optionsOf(ORDERS), change: value => change({ order: value }),
    }),
    choices({
      id: "actions", label: "Actions", value: draft.actions, change: toggle,
      options: ACTIONS.map(name => ({ value: name, text: name })),
    }),
    saveButton("Save activation", save, Boolean(draft.by)),
  ];
}
