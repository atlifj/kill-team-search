// The operatives of both teams in the open game: their cards, their wounds and who is out.
import { weaponsLeftOut, woundState, woundsOf } from "../core/game/operative-text.js";
import { otherSide } from "../core/game/side.js";
import { countKills, countsForKillOp } from "../core/nerd/kill-op.js";
import { eachOperative } from "../core/roster/chosen.js";
import { context, isPicked, ofTeam } from "./teams.js";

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
