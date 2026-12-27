// Everything there is to know about one side: its team, its cards and what was chosen.
import { checkRoster } from "../core/roster/check-roster.js";
import { chosenOperatives, rosterOf } from "../core/roster/chosen.js";
import { game } from "./game-store.js";
import { library } from "./library.js";

export const ofTeam = (doc, category) => library.records.filter(r => r.docId === doc && r.category === category);
export const universalEquipment = () => library.records.filter(r => r.category === "Universal equipment");

export function context(side) {
  const data = game[side], doc = library.docs.get(data.doc);
  if (!doc) return { side, data };
  const operatives = ofTeam(doc.id, "Operatives"), roster = rosterOf(doc, operatives);
  return {
    side, data, doc, operatives, roster,
    chosen: chosenOperatives(roster, data.picks, data.equipment),
    check: checkRoster(roster, data.picks, data.equipment),
    card: op => operatives.find(o => o.title === op),
  };
}

// True when the player has said who is playing, or the team has no choices.
export const isPicked = ({ data, roster }) => data.picks.some(p => !p.fixed) || roster.groups.every(g => g.fixed);
export const isChosenPloy = (data, r) => !data.ploys.length || data.ploys.includes(r.title);
