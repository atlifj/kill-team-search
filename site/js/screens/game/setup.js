// Setting up a side in four steps.
import { maxEquipment } from "../../core/game/equipment.js";
import { game } from "../../data/game-store.js";
import { button, el } from "../../ui/dom.js";
import { operativeStep } from "./operative-step.js";
import { equipmentStep, ployStep } from "./option-steps.js";
import { teamStep } from "./team-step.js";
import { goTo, switchSide } from "./view.js";

const STEPS = [
  { id: "team", name: "Team", content: teamStep },
  { id: "operatives", name: "Operatives", content: operativeStep, next: "Next: equipment" },
  { id: "equipment", name: "Equipment", content: equipmentStep, next: "Next: ploys" },
  { id: "ploys", name: "Ploys", content: ployStep },
];
const needsOpponent = side => side === "mine" && !game.theirs.doc;

const stepList = data => el("ol", { className: "steps" }, STEPS.map(({ id, name }, i) =>
  el("li", {}, button(`${i + 1}. ${name}`, () => goTo(data, id), {
    ariaCurrent: id === data.step ? "step" : null, disabled: i > 0 && !data.doc,
  }))));

function warningsOf({ data, check, chosen, card }) {
  if (data.step === "operatives") return check.warnings;
  const tooMany = data.step === "equipment" && data.equipment.length > maxEquipment(chosen, card);
  return tooMany ? ["Too many equipment options are chosen."] : [];
}

function finish({ side, data }) {
  data.step = "play";
  switchSide(needsOpponent(side) ? "theirs" : side);
}

function setupBar(c) {
  const { side, data, check, roster } = c, at = STEPS.findIndex(s => s.id === data.step), onOperatives = at === 1;
  const nothing = onOperatives && !data.picks.some(p => !p.fixed) && roster.groups.some(g => !g.fixed);
  const counted = check.groups.filter((g, i) => g.count && !roster.groups[i].fixed);
  const sum = `${counted.map(g => `${g.used} of ${g.count}`).join(" + ")} chosen`;
  const done = needsOpponent(side) ? "Done. Choose opponent" : "Done";
  const next = () => (STEPS[at + 1] ? goTo(data, STEPS[at + 1].id) : finish(c));
  return el("div", { className: "setup-bar" },
    onOperatives && !nothing && check.groups.some(g => g.count) && el("p", { className: "sum", textContent: sum }),
    warningsOf(c).map(text => el("p", { className: "warning", role: "status", textContent: text })),
    button(nothing ? "Skip, show all operatives" : STEPS[at].next || done, next, { className: "primary" }));
}

export function setup(c) {
  const step = STEPS.find(s => s.id === c.data.step);
  return [stepList(c.data), step.content(c), step.id !== "team" && setupBar(c)];
}
