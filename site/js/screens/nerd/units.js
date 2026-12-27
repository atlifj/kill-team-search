// The operatives of both teams, as the log and the reports need them.
import { countKills, countsForKillOp } from "../../core/nerd/kill-op.js";
import { otherSide } from "../../core/game/side.js";
import { game } from "../../data/game-store.js";
import { context, isPicked, ofTeam } from "../game/context.js";
import { unitsOf } from "../game/units.js";

const nameOf = ({ op, nr, variant }) => `${op}${nr ? ` ${nr}` : ""}${variant ? ` (${variant})` : ""}`;

// Ready when the player has said who is playing.
export function team(side) {
  const c = context(side);
  if (!c.doc) return { side, ready: false, units: [], ploys: [] };
  const units = unitsOf(c).map(u => ({ ...u, name: nameOf(u) }));
  const rules = ofTeam(c.doc.id, "Faction rules");
  const pages = new Map(ofTeam(c.doc.id, "Full page").map(r => [r.page, r.text]));
  for (const u of units) u.counts = countsForKillOp(u.r?.text, rules, pages.get(u.r?.page));
  return { side, name: c.doc.name, doc: c.doc.id, ready: isPicked(c) && units.length > 0, units, ploys: c.data.ploys };
}

// How many opponents this side has taken out. Read from the opponent's wounds, so there is nothing to keep in step.
export const killsOf = side => countKills(team(otherSide(side)).units);

// A log can hold an operative that has since been taken out of the team.
export const nameIn = units => id => units.find(u => u.id === id)?.name || String(id).split("|")[0];

export function currentNames() {
  const names = { mine: nameIn(team("mine").units), theirs: nameIn(team("theirs").units) };
  return (side, id) => names[side](id);
}

// The report of the game that is open now.
export function currentReport(name) {
  const side = key => {
    const { doc, name: teamName = "No team", units } = team(key);
    const unit = u => ({
      id: u.id, op: u.op, name: u.name, wounds: u.wounds?.max || 0, left: u.wounds?.left ?? null,
    });
    return { doc, name: teamName, vp: game[key].vp, units: units.map(unit) };
  };
  const { id, events } = structuredClone(game.log);
  return { id, name, date: new Date().toISOString(), mine: side("mine"), theirs: side("theirs"), events };
}
