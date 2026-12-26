// Questions that several forms ask.
import { choices } from "../../ui/choices.js";
import { button, el } from "../../ui/dom.js";
import { stepper } from "../../ui/stepper.js";
import { change, draft } from "./draft.js";

const isOut = unit => unit.wounds?.state === "out";
const woundNote = ({ wounds }) => wounds && (isOut({ wounds }) ? "Out" : `${wounds.left}/${wounds.max}`);

// field: "by" or "target". Operatives that are out cannot be chosen.
// none: the text of a button for nobody in particular.
export const unitChoice = (field, label, units, more = {}, none = "") => choices({
  id: field, label, value: draft[field], change: id => change({ [field]: id, ...more }),
  options: [...(none ? [{ value: "", text: none }] : []),
    ...units.map(u => ({ value: u.id, text: u.name, note: woundNote(u), disabled: isOut(u) }))],
});

export const number = (field, label, max) => el("label", { className: "number" }, label, stepper({
  id: field, label, value: draft[field], max, change: value => change({ [field]: value }),
}));
export const numbers = (...fields) => el("div", { className: "numbers" }, fields);

export const saveButton = (text, onclick, ready = true) =>
  button(text, onclick, { className: "primary", disabled: !ready, id: "saveEvent" });
