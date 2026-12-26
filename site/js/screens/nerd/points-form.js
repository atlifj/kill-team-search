// "Points": which op or objective gave points, and how many.
import { CRIT_OPS, MARKERS, OPS, SCORES, TAC_OPS, killGrade, primaryBonus, scoredIn } from "../../core/nerd/scoring.js";
import { game } from "../../data/game-store.js";
import { choices } from "../../ui/choices.js";
import { el, where } from "../../ui/dom.js";
import { change, draft, store } from "./draft.js";
import { number, numbers, saveButton, unitChoice } from "./form-parts.js";

const NAMES = { capture: MARKERS, objective: CRIT_OPS, secret: TAC_OPS };
const QUESTIONS = { capture: "Which objective?", objective: "Which crit op?", secret: "Which tac op?" };
const BY_ONE = ["capture", "objective", "secret"]; // the others are scored by the whole team
const PRIMARY = ["crit", "tac", "kill"];
const TIPS = {
  capture: "Use 0 points when the crit op gives its points at the end of the turning point.",
  objective: "Points for the crit op, like holding more objectives than the opponent.",
};
const scored = op => scoredIn(game.log.events, draft.side, op);

// Both players keep the same crit op, and each keeps their tac op, so the last name is remembered.
const lastName = what => game.log.events.findLast(e =>
  e.what === what && e.label && what !== "capture" && (e.side === draft.side || what === "objective"))?.label || "";

function killTip(other) {
  const counted = other.units.filter(u => u.counts), left = other.units.filter(u => !u.counts).map(u => u.name);
  const out = counted.filter(u => u.wounds?.state === "out").length, started = counted.length;
  const grade = killGrade(started, out);
  const seen = `${left.length ? `Not counted by the rules: ${left.join(", ")}. ` : ""}`
    + `${out} of ${started} opponents are out`;
  return { left: grade === null ? 1 : Math.max(0, grade - scored("kill")),
    text: grade === null ? `${seen}.` : `${seen}: that is ${grade} VP, and ${scored("kill")} are written down. `
      + "At the end of the battle the higher kill grade gives 1 more." };
}

function choose(what, other) {
  const label = lastName(what);
  change({ what, label, by: BY_ONE.includes(what) ? draft.by : "", vp: what === "kill" ? killTip(other).left : 1 });
}

function nameChoice() {
  const names = NAMES[draft.what];
  return [
    choices({
      id: "opName", label: QUESTIONS[draft.what], value: draft.label, change: label => change({ label }),
      options: names.map(name => ({ value: name, text: name })),
    }),
    el("label", {}, "Or another name", el("input", {
      id: "label", maxLength: 60, value: names.includes(draft.label) ? "" : draft.label,
      oninput: e => { draft.label = e.target.value; },
    })),
  ];
}

const primaryChoice = () => choices({
  id: "primary", label: "Which op was your primary op?", value: draft.label,
  change: label => change({ label, vp: primaryBonus(scored(PRIMARY.find(op => OPS[op].name === label))) }),
  options: PRIMARY.map(op => ({ value: OPS[op].name, text: OPS[op].name, note: `${scored(op)} VP written down` })),
});

function limitNote() {
  const { name, max } = OPS[SCORES[draft.what].op], sum = scored(SCORES[draft.what].op) + draft.vp;
  return sum > max ? el("p", { className: "notice" }, `${name} gives ${max} VP at most, this makes ${sum}.`)
    : where(`${name}: ${sum} of ${max} VP with this.`);
}

export function pointsForm(own, other) {
  const { what, by, vp } = draft, byOne = BY_ONE.includes(what);
  const save = () => {
    const label = draft.label.trim(), isKept = ["objective", "secret"].includes(what);
    store({ by, what, label, vp }, { what, label: isKept ? label : "", vp: byOne ? 1 : 0 });
  };
  const ready = what !== "primary" || Boolean(draft.label);
  const tip = what === "kill" ? killTip(other).text : what === "primary"
    ? "At the end of the battle the primary op gives half of its points again, rounded up." : TIPS[what];
  return [
    choices({
      id: "what", label: "What gave points?", value: what, change: value => choose(value, other),
      options: Object.entries(SCORES).map(([value, { name }]) => ({ value, text: name })),
    }),
    tip && where(tip),
    what === "primary" ? primaryChoice() : byOne && nameChoice(),
    byOne && unitChoice("by", "Who did it?", own.units, {}, "The whole team"),
    numbers(number("vp", "Victory points", OPS[SCORES[what].op].max)),
    limitNote(), saveButton("Save points", save, ready),
  ];
}
