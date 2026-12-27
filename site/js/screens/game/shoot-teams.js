// What "Can I shoot?" needs to know about the two teams in the game.
import { weaponsOf } from "../../core/shoot/weapons.js";
import { library } from "../../data/library.js";
import { context, isChosenPloy, isPicked } from "../../data/teams.js";
import { unitsOf } from "../../data/units.js";

const ALWAYS = ["Abilities", "Actions", "Faction rules"], PLOYS = ["Strategy ploys", "Firefight ploys"];

// Rules the team can use in this game: not of operatives, ploys or equipment that stayed at home.
function inPlay(c, units) {
  const playing = new Set(units.map(u => u.op)), others = c.operatives.map(o => o.title).filter(op => !playing.has(op));
  return r => r.docId === c.doc.id && !(isPicked(c) && others.includes(r.of)) && (ALWAYS.includes(r.category)
    || PLOYS.includes(r.category) && isChosenPloy(c.data, r)
    || r.category === "Faction equipment" && (!c.data.equipment.length || c.data.equipment.includes(r.title)));
}

export function shootTeams() {
  return ["mine", "theirs"].map(context).filter(c => c.doc).map(c => {
    const units = unitsOf(c), able = units.filter(u => u.wounds?.state !== "out");
    return {
      name: c.doc.name, records: library.records.filter(inPlay(c, units)),
      weapons: weaponsOf(able.map(u => ({ op: u.op, text: u.r?.text, off: u.off }))),
    };
  });
}
