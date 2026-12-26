// Counts everything in one report. A report is { id, name, date, mine, theirs, events },
// where a side is { doc, name, vp, units: [{ id, op, name, wounds, left }] }.
import { SIDES, otherSide } from "../game/side.js";
import { TURNS } from "./events.js";
import { OPS, SCORES } from "./scoring.js";

const newCounts = () => ({
  attacks: 0, shots: 0, shotDamage: 0, fights: 0, fightDamage: 0, damage: 0, taken: 0, kills: 0, lost: 0,
  dice: 0, hits: 0, crits: 0, vp: 0,
  captures: 0, objectives: 0, objectiveVp: 0, secrets: 0, secretVp: 0, killVp: 0, primaryVp: 0,
  ploys: 0, cp: 0, activations: 0, engage: 0, conceal: 0,
});

function newSide({ units }) {
  const empty = u => ({ ...u, ...newCounts(), actions: {}, hurt: {} });
  return {
    total: newCounts(), turns: Object.fromEntries(TURNS.map(t => [t, newCounts()])),
    actions: {}, weapons: {}, ploys: {}, missions: {},
    units: new Map(units.map(u => [u.id, empty(u)])),
    // An operative that was taken out of the team after it was written down still counts.
    unit(id) {
      const name = String(id).split("|")[0];
      if (!this.units.has(id)) this.units.set(id, empty({ id, op: name, name }));
      return this.units.get(id);
    },
  };
}

function add(side, event, id, counts) {
  for (const target of [side.total, side.turns[event.turn], id && side.unit(id)]) {
    if (target) for (const [key, n] of Object.entries(counts)) target[key] += n;
  }
}
const addTo = (list, name, n = 1) => { list[name] = (list[name] || 0) + n; };

function countWeapon(side, { weapon, damage, kill }) {
  const name = weapon || "Not written down", w = side.weapons[name] ||= { name, attacks: 0, damage: 0, kills: 0 };
  w.attacks++;
  w.damage += damage;
  if (kill) w.kills++;
}

const count = {
  attack(own, other, e) {
    const how = e.how === "fight" ? { fights: 1, fightDamage: e.damage } : { shots: 1, shotDamage: e.damage };
    const isRolled = Number.isFinite(e.hits) && e.dice > 0;
    const rolled = isRolled ? { dice: Math.max(e.dice, e.hits), hits: e.hits, crits: e.crits } : {};
    add(own, e, e.by, { attacks: 1, damage: e.damage, kills: Number(e.kill), ...how, ...rolled });
    add(other, e, e.target, { taken: e.damage, lost: Number(e.kill) });
    addTo(own.unit(e.by).hurt, e.target, e.damage);
    countWeapon(own, e);
    if (!e.back) return;
    add(other, e, e.target, { damage: e.back, kills: Number(e.backKill) });
    add(own, e, e.by, { taken: e.back, lost: Number(e.backKill) });
    addTo(other.unit(e.target).hurt, e.by, e.back);
  },
  objective(own, _, e) {
    const { name, op, count: counted } = SCORES[e.what];
    add(own, e, e.by, { vp: e.vp, [OPS[op].key]: e.vp, ...(counted && { [counted]: 1 }) });
    const id = `${e.what}|${e.label}`, { what, label } = e;
    const mission = own.missions[id] ||= { kind: name, what, label, times: 0, vp: 0 };
    mission.times++;
    mission.vp += e.vp;
  },
  ploy(own, _, e) {
    add(own, e, null, { ploys: 1, cp: e.cp });
    addTo(own.ploys, e.name);
  },
  activation(own, _, e) {
    add(own, e, e.by, { activations: 1, [e.order]: 1 });
    for (const name of e.actions) { addTo(own.actions, name); addTo(own.unit(e.by).actions, name); }
  },
};

export function statsOf(report) {
  const sides = { mine: newSide(report.mine), theirs: newSide(report.theirs) };
  for (const e of report.events) count[e.type]?.(sides[e.side], sides[otherSide(e.side)], e);
  return Object.fromEntries(SIDES.map(key => {
    const { units, weapons, total, turns, actions, ploys, missions } = sides[key], { doc, name, vp } = report[key];
    const byDamage = (a, b) => b.damage - a.damage || b.kills - a.kills;
    return [key, {
      doc, name, score: vp, total, turns, actions, ploys, missions: Object.values(missions),
      units: [...units.values()], weapons: Object.values(weapons).sort(byDamage),
    }];
  }));
}

export const resultOf = ({ mine, theirs }) =>
  (mine.score > theirs.score ? "Won" : mine.score < theirs.score ? "Lost" : "Draw");
export const perAttack = (damage, attacks) => (attacks ? damage / attacks : 0);
export const round = n => Math.round(n * 10) / 10;
export const percent = (part, all) => (all ? `${Math.round(part / all * 100)}%` : "–");
