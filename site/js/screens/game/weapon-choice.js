// Which weapons each operative carries. Optional: hidden weapons make the cards shorter.
import { weaponsLeftOut, weaponsOf } from "../../core/game/operative-text.js";
import { operativeOf } from "../../core/roster/check-roster.js";
import { button, el, pressed, where } from "../../ui/dom.js";
import { foldOut } from "../../ui/fold-out.js";
import { save } from "./view.js";

const chips = (weapons, off, change) => el("div", { className: "chips" }, weapons.map(w => {
  const next = () => change(off.includes(w) ? off.filter(x => x !== w) : [...off, w]);
  return button(w, next, pressed(!off.includes(w)));
}));

function weaponRow({ side, label, text, off, change }) {
  const weapons = weaponsOf(text);
  if (weapons.length < 2) return null;
  return foldOut({
    id: `w|${side}|${label}`, className: "small",
    summary: [
      el("span", { className: "name", textContent: label }),
      el("span", { className: "note", textContent: `${weapons.length - off.length} of ${weapons.length} weapons` }),
    ],
    body: () => [where("Turn off the weapons this operative does not carry."), chips(weapons, off, change)],
  });
}

function fixedRow({ side, data, card }, g, group) {
  const text = card(g.op)?.text, isThis = p => p.group === group && p.fixed;
  return weaponRow({
    side, text, label: g.fixed > 1 ? `${g.op} (all ${g.fixed})` : g.op,
    off: data.picks.find(isThis)?.off || weaponsLeftOut(text, g.variant),
    change: off => {
      data.picks = [...data.picks.filter(p => !isThis(p)), { group, key: "", fixed: true, off }];
      save();
    },
  });
}

export function weaponRows(c) {
  const seen = {};
  const fixed = c.roster.groups.map((g, i) => g.fixed && fixedRow(c, g, i));
  const picked = c.data.picks.filter(p => !p.fixed).map(p => {
    const op = operativeOf(p.key), n = seen[op] = (seen[op] || 0) + 1;
    return weaponRow({
      side: c.side, label: n > 1 ? `${op} ${n}` : op, text: c.card(op)?.text, off: p.off || [],
      change: off => { p.off = off; save(); },
    });
  });
  return [...fixed, ...picked].filter(Boolean);
}
