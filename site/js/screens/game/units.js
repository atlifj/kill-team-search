// The operatives in the game: a row for each, with its wounds.
import { readOperative, weaponsLeftOut, woundState, woundsOf } from "../../core/game/operative-text.js";
import { eachOperative } from "../../core/roster/chosen.js";
import { $, el } from "../../ui/dom.js";
import { statLine } from "../../ui/rule-text.js";
import { stepper } from "../../ui/stepper.js";
import { highlight } from "../../ui/terms.js";
import { isPicked } from "./context.js";
import { redraw, save, view } from "./view.js";

const SMALL = "(max-width: 52rem)";
const STATE_NAMES = { out: "Out", injured: "Injured" };

// One operative on the table: its card (r), the weapons it left at home (off) and its wounds.
function makeUnit(c, o, counted) {
  const r = c.card(o.op), off = o.off.length ? o.off : weaponsLeftOut(r?.text, o.variant);
  const max = counted && woundsOf(r?.text);
  const left = Math.max(0, max - (c.data.damage[o.id] || 0));
  return {
    ...o, r, off, key: `${c.side}|${o.op}|${o.variant || ""}|${off}|${o.nr || ""}`,
    wounds: max ? { max, left, state: woundState(left, max) } : null,
  };
}

// Wounds are only counted when the player has said who is playing.
export function unitsOf(c) {
  const picked = isPicked(c);
  const list = picked ? eachOperative(c.chosen) : c.operatives.map(o => ({ op: o.title, off: [], count: 1 }));
  return list.map(o => makeUnit(c, o, picked));
}

export const unitName = (unit, query) => el("span", { className: "name" },
  highlight(unit.op, query), unit.nr > 0 && ` ${unit.nr}`,
  unit.variant && el("small", { textContent: `with ${unit.variant}` }));

export function woundSteps({ side, data }, unit) {
  if (!unit.wounds) return null;
  const { max, left, state } = unit.wounds;
  const change = value => {
    if (value === max) delete data.damage[unit.id]; else data.damage[unit.id] = max - value;
    save();
  };
  const steps = stepper({
    id: `w|${side}|${unit.id}`, label: `Wounds of ${unit.op}${unit.nr ? ` ${unit.nr}` : ""}`, value: left, max,
    shown: `${left}/${max}`, change,
  });
  return el("span", { className: `wounds ${state}` },
    el("small", { textContent: STATE_NAMES[state] || "Wounds" }), steps);
}

export function toggleCard(side, key) {
  view.openCard[side] = view.openCard[side] === key ? null : key;
  redraw();
  const row = $(key), team = $("team");
  row?.focus({ preventScroll: true });
  // On a phone the card covers the lower half, so the name is moved to the top.
  if (view.openCard[side] && matchMedia(SMALL).matches) {
    team.scrollTop += row.getBoundingClientRect().top - team.getBoundingClientRect().top - 8;
  }
}

// shown: the unit whose card is open. The rows are then shorter.
export function unitRow(c, unit, shown, query) {
  const { wounds, r, key } = unit;
  const stats = () => statLine(readOperative(r.text).stats.filter(s => !wounds || s[0] !== "Wounds"));
  const left = wounds && el("span", { className: "left", textContent: `${wounds.left}/${wounds.max}` });
  return el("div", { className: `unit ${wounds?.state || ""}` },
    el("button", {
      type: "button", id: key, className: "operative", ariaExpanded: String(unit === shown),
      onclick: () => toggleCard(c.side, key),
    }, unitName(unit, query), shown ? left : r?.text && stats()),
    !shown && woundSteps(c, unit));
}

// The rows share the height of the panel, so the whole team can be seen at once.
export function unitList(rows, others = 0) {
  const box = el("div", { className: "units" }, rows);
  box.style.setProperty("--rows", rows.length + others);
  return box;
}
